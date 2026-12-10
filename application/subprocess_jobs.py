"""Server jobs run in worker processes: analysis runs, explorations, publication figures and population analyses.

The HTTP server only starts a job and reads its status.json; the computation runs in a worker process
(job_worker.py), so the server keeps answering while it runs, and the memory of the job is returned to the system
when the worker exits. Jobs run one at a time, as the single thread of the old pool did; the next one starts when the
slot is free. A cancel request ends the job within about two seconds (the worker's own watchdog normally stops it
sooner) and removes the unfinished outputs. Each job's inputs are pickled in job.pkl by this process; the pickle is
written and read by the same application, never received from outside.
"""
from __future__ import annotations

import json
import os
import pickle
import re
import shutil
import subprocess
import sys
import threading
import time
import traceback
from datetime import datetime, timezone
from pathlib import Path

from oryvia_core.runs import _alive, _terminate
from platform_runtime import check_output_bounded, start_windows_job

CANCEL_GRACE_SECONDS = 0.5      # the worker stops itself within WATCH_SECONDS once its watchdog runs
WATCH_SECONDS = 0.25
ACTIVE_STATES = ('queued', 'running')
KINDS = ('run', 'exploration', 'publication', 'population')
IDENT = re.compile(r'[A-Za-z0-9_]{1,120}')
# Files that stay after a cancel: the inputs, the status and the process records. Everything else in the job
# folder is output of the unfinished run and is removed.
KEPT = frozenset(['status.json', 'job.pkl', 'request.json', 'requested_options.json', 'config.json',
                  'dataset.json.gz', 'worker.log', 'worker.pid', 'cancel.request', 'error.log'])

_SLOT = threading.Semaphore(1)     # one job at a time
_LOCK = threading.Lock()
_PENDING = set()                   # folders with a job queued or running
_RUNNING = {}                      # folder -> (Popen, threading.Event set when the worker has exited)


def _key(folder):
    return str(Path(folder).resolve())


def _now():
    return datetime.now(timezone.utc).isoformat()


def replace_file(temporary, path, attempts=100):
    """os.replace with retries: on Windows a reader that has the destination open makes the replace fail for a moment."""
    for attempt in range(attempts):
        try:
            os.replace(temporary, path)
            return
        except PermissionError:
            if attempt == attempts - 1:
                raise
            time.sleep(0.02)


def read_json_file(path, attempts=100):
    """Read a file that another process replaces: retries while the replace holds it (Windows)."""
    for attempt in range(attempts):
        try:
            return json.loads(Path(path).read_text(encoding='utf-8'))
        except PermissionError:
            if attempt == attempts - 1:
                raise
            time.sleep(0.02)


def read_status(folder):
    try:
        return read_json_file(Path(folder) / 'status.json')
    except (OSError, ValueError):
        return {}


def _write_status(folder, state):
    path = Path(folder) / 'status.json'
    temporary = path.with_suffix('.tmp')
    temporary.write_text(json.dumps(state, ensure_ascii=False, allow_nan=False, default=str), encoding='utf-8')
    replace_file(temporary, path)


def _worker_pid(folder):
    try:
        return int((Path(folder) / 'worker.pid').read_text(encoding='utf-8').strip())
    except (OSError, ValueError):
        return None


def is_active(folder):
    with _LOCK:
        return _key(folder) in _PENDING


def submit(kind, folder, spec, root, python=None, on_exit=None):
    """Queue one job. The caller has written the folder's status.json; this returns at once."""
    if kind not in KINDS:
        raise ValueError(f'Unknown job kind: {kind}')
    folder = Path(folder)
    with _LOCK:
        if _key(folder) in _PENDING:
            return
        _PENDING.add(_key(folder))
    threading.Thread(target=_run, args=(kind, folder, spec, Path(root), python or sys.executable, on_exit),
                     name='oryvia-job', daemon=True).start()


def _run(kind, folder, spec, root, python, on_exit):
    try:
        _SLOT.acquire()
        try:
            exited = threading.Event()
            # The cancel check and the registration are one step under the lock, and cancel() writes its request under the
            # same lock. So either the job sees the cancel and never starts, or cancel() sees the job and waits for it to exit.
            # Before this, a cancel landing between the check and the registration deleted the folder while the worker was
            # starting, and the worker's log stayed open (the population test failed on Windows at tear-down).
            with _LOCK:
                if (folder / 'cancel.request').exists():
                    return                                   # cancelled while queued; cancel() wrote the status
                _RUNNING[_key(folder)] = (None, exited)
            proc = None
            try:
                (folder / 'job.pkl').write_bytes(pickle.dumps(spec, protocol=pickle.HIGHEST_PROTOCOL))
                argv = [python, '-I', '-X', 'utf8', str(root / 'job_worker.py'), kind,
                        str(folder), str(root), str(os.getpid())]
                env = dict(os.environ, PYTHONUTF8='1')
                with open(folder / 'worker.log', 'ab') as log:
                    try:
                        if os.name == 'nt':
                            proc = start_windows_job(argv, cwd=folder, log=log, env=env)
                        else:
                            proc = subprocess.Popen(argv, cwd=folder, stdin=subprocess.DEVNULL, stdout=log,
                                                    stderr=subprocess.STDOUT, env=env, start_new_session=True)
                    except OSError as error:
                        state = read_status(folder)
                        state.update(status='failed', finished_at=_now(), error=str(error))
                        _write_status(folder, state)
                        return
                (folder / 'worker.pid').write_text(str(proc.pid), encoding='utf-8')
                with _LOCK:
                    _RUNNING[_key(folder)] = (proc, exited)
                code = proc.wait()
                if os.name == 'nt':
                    with _LOCK:
                        proc.end_tree()
                _wait_gone(folder)
                with _LOCK:
                    state = read_status(folder)
                    if (folder / 'cancel.request').exists():
                        _finish_cancel(folder, state)
                    elif not state or state.get('status') in ACTIVE_STATES:
                        state.setdefault('id', folder.name)
                        state.update(status='failed', finished_at=_now(), worker_exit_code=code,
                                     error=f'The worker exited with code {code} before writing a final result. See worker.log.')
                        _write_status(folder, state)
            finally:
                with _LOCK:
                    _RUNNING.pop(_key(folder), None)
                    if os.name == 'nt' and proc is not None:
                        proc.close()
                (folder / 'job.pkl').unlink(missing_ok=True)      # the copy of the inputs is not kept
                exited.set()
        finally:
            _SLOT.release()
    except Exception:  # the job thread must not fail silently
        (folder / 'error.log').write_text(traceback.format_exc(), encoding='utf-8')
        state = read_status(folder)
        if state.get('status') in ACTIVE_STATES:
            state.update(status='failed', finished_at=_now(), error='The job could not be started.')
            _write_status(folder, state)
    finally:
        with _LOCK:
            _PENDING.discard(_key(folder))
        if on_exit is not None:
            on_exit()


def _process_pid(folder, name):
    try:
        return int((Path(folder) / name).read_text(encoding='utf-8').strip())
    except (OSError, ValueError):
        return None


def _wait_gone(folder, limit=2.0):
    """Wait until the worker's processes have ended. A process that has been ended can still hold its files for a
    moment, and the job folder is removed or read after this."""
    pids = {_worker_pid(folder), _process_pid(folder, 'process.pid')} - {None, 0}
    end = time.monotonic() + limit
    while time.monotonic() < end and any(_alive(pid) for pid in pids):
        time.sleep(0.02)


def cancel(folder):
    """Stop a queued or running job. Returns its status; the status is 'cancelled' when the job was active."""
    folder = Path(folder)
    with _LOCK:      # the request and the look-up are atomic with the job thread's check (see _run)
        state = read_status(folder)
        if state.get('status') not in ACTIVE_STATES:
            return state
        (folder / 'cancel.request').write_text(_now(), encoding='utf-8')
        running = _RUNNING.get(_key(folder))
        if running is None:
            return _finish_cancel(folder, state)
    _, exited = running
    if not exited.wait(CANCEL_GRACE_SECONDS):
        end = time.monotonic() + 1.5
        while not exited.is_set() and time.monotonic() < end:
            with _LOCK:
                proc, event = _RUNNING.get(_key(folder), (None, None))
                if event is exited and proc is not None and proc.poll() is None:
                    if os.name == "nt":
                        proc.end_tree()
                    else:
                        _end_posix_tree(proc.pid)
            exited.wait(0.05)
    # A slow worker still owns its files. The waiting job thread finalises its state on exit.
    return read_status(folder)


def _finish_cancel(folder, state):
    """Called under _LOCK after the worker exits, or before it starts."""
    if state.get('status') in ACTIVE_STATES:
        state.update(status='cancelled', finished_at=_now(), message='Cancelled. The unfinished results were removed.')
        _write_status(folder, state)
    if state.get('status') == 'cancelled':
        discard_unfinished(folder)
    else:
        # Completion can win the race with a stop request. Preserve its tables and receipt.
        (folder / 'cancel.request').unlink(missing_ok=True)
    return state


def discard_unfinished(folder):
    folder = Path(folder)
    for entry in folder.iterdir():
        if entry.name in KEPT:
            continue
        if entry.is_dir() and not entry.is_symlink():
            shutil.rmtree(entry, ignore_errors=True)
        else:
            entry.unlink(missing_ok=True)


def cancel_job(kind, ident, folders):
    """Route handler for POST /api/job-cancel/<kind>/<id>; folders maps each kind to its folder root."""
    if kind not in folders or not IDENT.fullmatch(ident or ''):
        raise ValueError('Unknown job.')
    folder = folders[kind] / ident
    if not (folder / 'status.json').is_file():
        raise FileNotFoundError(ident)
    return cancel(folder)


# ------------------------------------------------------------------ worker side
def load_spec(folder):
    return pickle.loads((Path(folder) / 'job.pkl').read_bytes())


def _end_posix_tree(leader):
    """Stop our private group and any nested tool that opened another process group/session."""
    import signal
    try:
        # The worker is launched with start_new_session; never signal a caller's foreground group.
        if os.getpgid(leader) != leader:
            return
    except ProcessLookupError:
        return
    try:
        children = {}
        if sys.platform.startswith("linux") and Path("/proc/self/stat").is_file():
            for entry in os.scandir("/proc"):
                if not entry.name.isdigit():
                    continue
                try:
                    fields = (Path(entry.path) / "stat").read_bytes().rsplit(b") ", 1)[1].split()
                    ppid, group = int(fields[1]), int(fields[2])
                except (OSError, ValueError, IndexError):
                    continue  # another task may leave the process table during the snapshot
                children.setdefault(ppid, []).append((int(entry.name), group))
        else:
            snapshot = check_output_bounded(["ps", "-ax", "-o", "pid=", "-o", "ppid=", "-o", "pgid="],
                                            stderr=subprocess.DEVNULL, timeout=1)
            for row in snapshot.splitlines():
                pid, ppid, group = map(int, row.split())
                children.setdefault(ppid, []).append((pid, group))
        stack, groups = [leader], []
        while stack:
            for pid, group in children.get(stack.pop(), ()):
                stack.append(pid)
                if pid == group:
                    groups.append(group)
        for group in reversed(groups):
            try:
                os.killpg(group, signal.SIGKILL)
            except ProcessLookupError:
                pass
    except (OSError, ValueError, subprocess.SubprocessError):
        pass
    _terminate(leader)


def watch(folder, owner_pid=None):
    """Start the worker's watchdog: a cancel request ends the scan processes, marks the job cancelled and exits."""
    folder = Path(folder)
    (folder / 'process.pid').write_text(str(os.getpid()), encoding='utf-8')   # read by _wait_gone

    def loop():
        while True:
            time.sleep(WATCH_SECONDS)
            # POSIX reparents workers whose controller exits. The Windows job object enforces ownership in the kernel.
            if owner_pid is not None and os.name != 'nt' and os.getppid() != owner_pid:
                try:
                    state = read_status(folder)
                    if state.get('status') in ACTIVE_STATES:
                        state.update(status='interrupted', finished_at=_now(), error='The workstation closed during this job.')
                        _write_status(folder, state)
                finally:
                    _end_posix_tree(os.getpid())
                    os._exit(1)
            if (folder / 'cancel.request').exists():
                try:
                    state = read_status(folder)
                    if state.get('status') in ACTIVE_STATES:
                        state.update(status='cancelled', finished_at=_now())
                        _write_status(folder, state)
                finally:
                    if os.name != "nt":
                        _end_posix_tree(os.getpid())
                    os._exit(0)

    threading.Thread(target=loop, name='oryvia-job-watchdog', daemon=True).start()
