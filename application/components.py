"""Optional components of the workstation (ADR-013): installed from a file, or downloaded through the network gate.

A component is one zip archive. components.json, shipped with the app, lists the archive (name, bytes, SHA-256),
every member file (path, bytes, SHA-256), the folders it installs into, and the download hosts it may use.
Installation from a file checks the archive, then every member, then moves the folders into place; a file that does
not match the manifest is never installed. A download goes through network_gate (ADR-011): only a host on
COMPONENT_HOSTS is used, the request is logged, offline mode refuses it, and a mirror's file is trusted only after
its SHA-256 matches the manifest.

Currently published components: r-native (R runtime and native-method packages). assistant-semantic is not packaged.
"""
from __future__ import annotations

import hashlib
import json
import shutil
import time
import urllib.request
import zipfile
from pathlib import Path, PurePosixPath
from urllib.parse import urlsplit

import network_gate

MANIFEST_NAME = 'components.json'
STATE_NAME = 'components_state.json'
STAGING_DIR = '.components'
SCHEMA = 'oryvia.components.v1'
ALLOWED_PREFIXES = ('runtime/R/', 'r_library/')
# Download hosts for components. Empty until the repository is published (ADR-013, item 8): every download is then
# refused before any connection with NETWORK_HOST_NOT_ALLOWED, and installation from a file is unaffected.
COMPONENT_HOSTS: dict[str, str] = {}
CHUNK = 1 << 20


class ComponentError(ValueError):
    """A refusal or a verification failure. str(exc) starts with the code."""

    def __init__(self, code: str, message: str):
        self.code, self.message = code, message
        super().__init__(f'{code}: {message}')


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open('rb') as handle:
        for block in iter(lambda: handle.read(CHUNK), b''):
            digest.update(block)
    return digest.hexdigest()


def load_manifest(app: Path) -> dict:
    path = Path(app) / MANIFEST_NAME
    try:
        manifest = json.loads(path.read_text(encoding='utf8'))
    except (OSError, ValueError) as exc:
        raise ComponentError('MANIFEST_UNREADABLE', f'{MANIFEST_NAME} is missing or invalid: {exc}') from exc
    if not isinstance(manifest, dict) or manifest.get('schema') != SCHEMA or not isinstance(manifest.get('components'), list):
        raise ComponentError('MANIFEST_INVALID', f'{MANIFEST_NAME} does not declare {SCHEMA} with a components list.')
    return manifest


def component(manifest: dict, component_id: str) -> dict:
    for item in manifest['components']:
        if item.get('id') == component_id:
            return item
    raise ComponentError('UNKNOWN_COMPONENT', f'{component_id} is not listed in {MANIFEST_NAME}.')


def member_is_safe(name: str) -> bool:
    """A member name must be a plain relative path under an allowed folder (no absolute, parent or drive parts)."""
    if not name or '\\' in name or ':' in name or name.startswith('/'):
        return False
    parts = PurePosixPath(name).parts
    if not parts or any(part in ('', '.', '..') for part in parts):
        return False
    return name.startswith(ALLOWED_PREFIXES)


def _targets(paths) -> list[str]:
    """The folders a component installs into: runtime/R, and r_library."""
    targets = set()
    for path in paths:
        targets.add('runtime/R' if path.startswith('runtime/R/') else 'r_library')
    return sorted(targets)


def install_from_file(app: Path, archive: Path, component_id: str, *, manifest: dict | None = None) -> dict:
    """Install a component from a local archive. Nothing is moved into the app unless every check passes."""
    app = Path(app)
    manifest = manifest or load_manifest(app)
    item = component(manifest, component_id)
    archive = Path(archive)
    declared = item['archive']
    if not archive.is_file() or archive.stat().st_size != declared['bytes'] or sha256_file(archive) != declared['sha256']:
        raise ComponentError('ARCHIVE_MISMATCH', f'The archive does not match {MANIFEST_NAME}; nothing was installed.')
    expected = {entry['path']: entry for entry in item['files']}
    staging = app / STAGING_DIR / component_id
    shutil.rmtree(staging, ignore_errors=True)
    staging.mkdir(parents=True)
    try:
        with zipfile.ZipFile(archive) as zf:
            names = [info.filename for info in zf.infolist() if not info.filename.endswith('/')]
            for name in names:
                if not member_is_safe(name):
                    raise ComponentError('UNSAFE_MEMBER', f'{name!r} is outside the allowed folders; nothing was installed.')
            if sorted(names) != sorted(expected):
                raise ComponentError('MEMBERS_DIFFER', 'The archive members differ from the manifest; nothing was installed.')
            for name in names:
                destination = staging / name
                destination.parent.mkdir(parents=True, exist_ok=True)
                with zf.open(name) as source, destination.open('wb') as target:
                    shutil.copyfileobj(source, target, CHUNK)
        for path, meta in expected.items():
            file = staging / path
            if file.stat().st_size != meta['bytes'] or sha256_file(file) != meta['sha256']:
                raise ComponentError('FILE_MISMATCH', f'{path} does not match the manifest; nothing was installed.')
        moved_aside = []
        for target in _targets(expected):
            live = app / target
            if live.exists():
                backup = app / STAGING_DIR / f'{component_id}-previous-{target.replace("/", "_")}'
                shutil.rmtree(backup, ignore_errors=True)
                live.rename(backup)
                moved_aside.append(backup)
            live.parent.mkdir(parents=True, exist_ok=True)
            (staging / target).rename(live)
        for backup in moved_aside:
            shutil.rmtree(backup, ignore_errors=True)
    finally:
        shutil.rmtree(staging, ignore_errors=True)
    _record_state(app, component_id, item)
    return {'component': component_id, 'version': item['version'], 'files': len(expected),
            'installed_into': _targets(expected)}


def _record_state(app: Path, component_id: str, item: dict):
    path = app / STATE_NAME
    state = {}
    if path.is_file():
        try:
            state = json.loads(path.read_text(encoding='utf8'))
        except ValueError:
            state = {}
    state[component_id] = {'version': item['version'], 'archive_sha256': item['archive']['sha256'],
                           'installed_at': time.strftime('%Y-%m-%dT%H:%M:%S')}
    path.write_text(json.dumps(state, ensure_ascii=False, indent=1), encoding='utf8')


def installed(app: Path) -> dict:
    path = Path(app) / STATE_NAME
    return json.loads(path.read_text(encoding='utf8')) if path.is_file() else {}


def _fetch(url: str, target: Path, item: dict, opener, timeout: float):
    """Download to target, resuming a partial file with a Range request. Raises ComponentError when interrupted."""
    have = target.stat().st_size if target.is_file() else 0
    headers = {'Range': f'bytes={have}-'} if have else {}
    request = urllib.request.Request(url, headers=headers)
    response = network_gate.open(opener, request, purpose=f'component {item["id"]} download', timeout=timeout,
                                 allowed=COMPONENT_HOSTS)
    with response:
        status = getattr(response, 'status', 200) or 200
        mode = 'ab' if (have and status == 206) else 'wb'
        with target.open(mode) as handle:
            while True:
                block = response.read(CHUNK)
                if not block:
                    break
                handle.write(block)
    if target.stat().st_size < item['archive']['bytes']:
        raise ComponentError('INTERRUPTED', 'The download stopped early; the partial file is kept and can resume.')


def download(app: Path, component_id: str, *, opener=None, timeout: float = 60, manifest: dict | None = None) -> dict:
    """Download a component from its listed hosts, in order, then install it. A mirror's file that fails the
    manifest is deleted, and the next mirror is tried."""
    app = Path(app)
    manifest = manifest or load_manifest(app)
    item = component(manifest, component_id)
    urls = list(item.get('urls') or [])
    if not urls:
        raise ComponentError('NO_DOWNLOAD_HOST', 'No download host is published for this component yet; '
                             'install it from a file.')
    partial = app / STAGING_DIR / (item['archive']['name'] + '.part')
    partial.parent.mkdir(parents=True, exist_ok=True)
    last = None
    for url in urls:
        host = urlsplit(url).hostname or ''
        if host not in COMPONENT_HOSTS and host not in ('127.0.0.1', 'localhost'):
            last = ComponentError('NETWORK_HOST_NOT_ALLOWED', f'{host} is not on the component host list.')
            continue
        try:
            _fetch(url, partial, item, opener, timeout)
            result = install_from_file(app, partial, component_id, manifest=manifest)
            partial.unlink(missing_ok=True)
            return result
        except ComponentError as exc:
            last = exc
            if exc.code == 'ARCHIVE_MISMATCH':
                partial.unlink(missing_ok=True)
        except network_gate.NetworkRefused as exc:
            last = ComponentError(exc.code, exc.message)
    raise last
