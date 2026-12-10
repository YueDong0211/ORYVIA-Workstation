"""The one door for outgoing requests (ADR-011, network policy).

Every request the workstation's Python makes goes through this module:

* open(opener, request, purpose=...)  a urllib request to a named host;
* connection(url, purpose=...)        a raw HTTP connection (the app's own loopback server);
* guard(call, host=..., purpose=...)  a call that downloads by itself (for example a pip install subprocess);
* build_opener(*handlers)             an opener factory; it makes no request by itself.

Rules, enforced here and nowhere else:

* Loopback (127.0.0.1, localhost) is the app's own server. It never leaves the machine, is never refused by offline
  mode and is not logged.
* Any other host must be on the allow-list the caller passes: PRODUCT_HOSTS for the product's own requests (the
  NCBI endpoints the reference library uses), SETUP_HOSTS for the developer setup script. A host not on the list is
  refused before any connection (NETWORK_HOST_NOT_ALLOWED).
* With offline mode on, every external request is refused before any connection (NETWORK_OFFLINE).
* Each external attempt, allowed or refused, appends one line to logs/network_calls.jsonl: time, host, purpose and
  outcome. The request content (path, query, body, headers) is never logged. If the log cannot be written, the request
  is refused (NETWORK_LOG_UNAVAILABLE) rather than made unlogged.

Importing this module makes no request. Its only persistent state is network_settings.json (the offline setting) and
logs/network_calls.jsonl; both are the workstation's local state, are listed as machine state and never go into a
package.
"""
import http.client
import json
import os
import threading
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent
LOCAL_HOSTS = frozenset({'127.0.0.1', 'localhost'})
PRODUCT_HOSTS = {
    'api.ncbi.nlm.nih.gov': 'NCBI Datasets API (reference genome catalogue and download links)',
    'ftp.ncbi.nlm.nih.gov': 'NCBI FTP (reference genome files)',
}
SETUP_HOSTS = {
    'pypi.org': 'Python packages (developer setup script)',
    'cran.r-project.org': 'R packages (developer setup script)',
    'cloud.r-project.org': 'R packages (developer setup script)',
    'codeload.github.com': 'optional CAUSE source archive (developer setup script)',
}
SETTINGS_NAME = 'network_settings.json'
LOG_NAME = 'logs/network_calls.jsonl'
LOG_LIMIT_BYTES = 1_000_000
LOG_KEEP_LINES = 500
_STATE = {'root': ROOT}
_LOCK = threading.RLock()


class NetworkRefused(ValueError):
    """A request the gate did not make. str(exc) starts with the code, which the page can match."""

    def __init__(self, code, message, host, purpose):
        self.code, self.message, self.host, self.purpose = code, message, host, purpose
        super().__init__(code + ': ' + message)

    def as_dict(self):
        return {'code': self.code, 'message': self.message, 'host': self.host, 'purpose': self.purpose}


def configure(root):
    """Point the gate's state at another folder. Used by tests and by tools that keep state elsewhere."""
    _STATE['root'] = Path(root)


def _settings_path():
    return _STATE['root'] / SETTINGS_NAME


def _log_path():
    return _STATE['root'] / LOG_NAME


def is_offline():
    """Off when no setting is stored. An unreadable or malformed setting counts as on (fails closed)."""
    path = _settings_path()
    if not path.exists():
        return False
    try:
        value = json.loads(path.read_text(encoding='utf-8')).get('offline')
    except (OSError, ValueError, AttributeError):
        return True
    return value is True


def set_offline(value):
    if not isinstance(value, bool):
        raise ValueError('offline must be true or false')
    path = _settings_path()
    with _LOCK:
        path.parent.mkdir(parents=True, exist_ok=True)
        temporary = path.with_name(path.name + '.tmp')
        temporary.write_text(json.dumps({'offline': value}), encoding='utf-8')
        os.replace(temporary, path)
    return value


def _record(host, purpose, outcome):
    """Best effort after the fact: the outcome is known, and a failed write must not break the product."""
    line = json.dumps({'t': datetime.now(timezone.utc).isoformat(timespec='seconds'), 'host': host,
                       'purpose': purpose, 'outcome': outcome}, ensure_ascii=False)
    path = _log_path()
    try:
        with _LOCK:
            path.parent.mkdir(parents=True, exist_ok=True)
            with path.open('a', encoding='utf-8') as handle:
                handle.write(line + '\n')
            if path.stat().st_size > LOG_LIMIT_BYTES:
                kept = path.read_text(encoding='utf-8').splitlines()[-LOG_KEEP_LINES:]
                path.write_text('\n'.join(kept) + '\n', encoding='utf-8')
    except OSError:
        pass


def _ensure_log(host, purpose):
    """Before an allowed request: the log must be writable, or the request is not made."""
    path = _log_path()
    try:
        with _LOCK:
            path.parent.mkdir(parents=True, exist_ok=True)
            with path.open('a', encoding='utf-8'):
                pass
    except OSError as exc:
        raise NetworkRefused('NETWORK_LOG_UNAVAILABLE', 'The network log cannot be written, so no request is made. '
                             + str(exc)[:120], host, purpose) from exc


def _check(host, purpose, allowed):
    if host in LOCAL_HOSTS:
        return
    if host not in allowed:
        _record(host, purpose, 'refused_host')
        raise NetworkRefused('NETWORK_HOST_NOT_ALLOWED', host + ' is not on the allow-list for this request.', host, purpose)
    if is_offline():
        _record(host, purpose, 'refused_offline')
        raise NetworkRefused('NETWORK_OFFLINE', 'Offline mode is on, so the workstation makes no network request. '
                             'Turn offline mode off in Settings to allow this one.', host, purpose)
    _ensure_log(host, purpose)


class _CheckedRedirect(urllib.request.HTTPRedirectHandler):
    """A redirect may leave the allow-list only as a new request, so it is checked like one."""

    def __init__(self, allowed):
        self.allowed = allowed

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        host = urllib.parse.urlsplit(newurl).hostname or ''
        purpose = getattr(req, 'gate_purpose', 'redirect')
        _check(host, purpose, self.allowed)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def build_opener(*handlers):
    """An opener with the given handlers. It makes no request."""
    return urllib.request.build_opener(*handlers)


def open(opener, request, *, purpose, timeout=30, allowed=PRODUCT_HOSTS):
    """Open a URL (string or urllib Request) after the gate's checks. Returns the response, as urlopen does.

    opener=None uses an opener whose redirects are checked against `allowed`. Errors from the server or the network
    are re-raised unchanged after the outcome is logged.
    """
    url = request if isinstance(request, str) else request.full_url
    host = urllib.parse.urlsplit(url).hostname or ''
    active = opener if opener is not None else build_opener(_CheckedRedirect(allowed))
    if host in LOCAL_HOSTS:
        return active.open(request, timeout=timeout)
    _check(host, purpose, allowed)
    try:
        response = active.open(request, timeout=timeout)
    except urllib.error.HTTPError as exc:
        _record(host, purpose, 'http_%d' % exc.code)
        raise
    except TimeoutError:
        _record(host, purpose, 'timeout')
        raise
    except (urllib.error.URLError, OSError):
        _record(host, purpose, 'error')
        raise
    _record(host, purpose, 'ok')
    return response


def connection(url, *, purpose, timeout=30, allowed=PRODUCT_HOSTS):
    """A raw HTTP connection to the host in `url`, after the gate's checks. The caller connects and sends."""
    target = urllib.parse.urlsplit(url) if isinstance(url, str) else url
    host = target.hostname or ''
    if host not in LOCAL_HOSTS:
        _check(host, purpose, allowed)
        _record(host, purpose, 'connection_opened')
    return http.client.HTTPConnection(host, target.port, timeout=timeout)


def guard(call, *, host, purpose, allowed=SETUP_HOSTS):
    """Run a call that downloads by itself (for example a subprocess that installs packages) after the gate's checks."""
    _check(host, purpose, allowed)
    try:
        result = call()
    except Exception:
        _record(host, purpose, 'error')
        raise
    code = result if isinstance(result, int) else getattr(result, 'returncode', 0)
    _record(host, purpose, 'exit_%d' % code if code else 'ok')
    return result


# ------------------------------------------------------------------ endpoints (local only; never logged)

def read_log(limit=200):
    path = _log_path()
    if not path.exists():
        return []
    entries = []
    for line in path.read_text(encoding='utf-8', errors='replace').splitlines()[-max(1, min(int(limit), 1000)):]:
        try:
            entries.append(json.loads(line))
        except ValueError:
            continue
    return entries


def clear_log():
    path = _log_path()
    with _LOCK:
        if path.exists():
            path.unlink()


def handle_get(handler, path):
    """GET /api/network/settings and GET /api/network/log. Returns True when the path is one of these."""
    if path == '/api/network/settings':
        handler.send({'offline': is_offline(), 'hosts': sorted(PRODUCT_HOSTS)})
        return True
    if path == '/api/network/log':
        handler.send({'entries': read_log()})
        return True
    return False


def handle_post(handler, path, payload):
    """POST /api/network/settings and POST /api/network/log/clear. Returns True when the path is one of these."""
    if path == '/api/network/settings':
        value = payload.get('offline') if isinstance(payload, dict) else None
        if not isinstance(value, bool):
            handler.send({'error': {'code': 'BAD_REQUEST', 'message': 'Send {"offline": true} or {"offline": false}.'}}, 400)
            return True
        handler.send({'offline': set_offline(value)})
        return True
    if path == '/api/network/log/clear':
        clear_log()
        handler.send({'cleared': True})
        return True
    return False
