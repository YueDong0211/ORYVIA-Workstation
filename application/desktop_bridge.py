"""Serve the workstation's HTTP handler over a Windows named pipe.

The desktop shell forwards every request for the virtual host
https://workstation.oryvia.example/ here as one HTTP/1.1 message, and reads
the HTTP response from the same pipe. Routes, static delivery (bundled index,
gzip, Range/206 for media) stay in server.py; this module supplies the
transport, the trust checks, and the timeouts. server.py is not modified.

Trust model
- The pipe's DACL grants access to the current user's SID only. The first
  instance is created with FILE_FLAG_FIRST_PIPE_INSTANCE, and
  PIPE_REJECT_REMOTE_CLIENTS blocks network clients.
- Every request must carry X-Oryvia-Bridge-Token, a random value the shell
  generates per launch and passes on stdin (never on the command line). The
  comparison is constant-time. Requests without it get 403.
- A request is accepted only when its Host header is the virtual host. That
  replaces the loopback test (server.Handler.safe_local) for pipe requests
  only; the HTTP path keeps its own check.
- The shell's POSTs carry Origin https://<virtual host>. MOBILE.valid_origin
  compares Origin with 'http://' + Host, so PipeHandler rewrites exactly that
  origin, on requests whose Host is the virtual host. (Change to make
  mobile_access.valid_origin accept the virtual origin, then delete this.)

Timeouts
- Pipe I/O is overlapped. A read that waits longer than read_timeout seconds,
  or a write the client does not drain within write_timeout seconds, is
  cancelled, and that connection is dropped. The pipe instance returns to the
  pool, so a stalled client cannot hold it for ever.
- Closing a connection does not flush or disconnect. Data already written
  stays readable by the client (checked by the unit tests).
"""
from __future__ import annotations

import argparse
import ctypes
import hashlib
import hmac
import io
import json
import os
import re
import subprocess
import sys
import threading
import time
import traceback
from ctypes import wintypes
from pathlib import Path
from urllib.parse import parse_qs, urlparse

HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    # `python -I` drops the script directory from sys.path; the product launches
    # this module through isolated_entry.py, which also adds it.
    sys.path.insert(0, str(HERE))

from server import Handler as WorkstationHandler  # noqa: E402  (server.py must not change)

VIRTUAL_HOST = 'workstation.oryvia.example'
TOKEN_HEADER = 'X-Oryvia-Bridge-Token'
PIPE_PREFIX = '\\\\.\\pipe\\'
PROBE_BYTES_PATH = '/__probe/bytes'
PROBE_STREAM_PATH = '/__probe/stream'
PROBE_BYTES_TOTAL = 250 * 1024 * 1024
PROBE_BLOCK = 1 << 20
PROBE_SEED = b'ORYVIA WP-40 bridge probe v1'
STREAM_CHUNKS = 20
STREAM_INTERVAL_S = 0.2
DEFAULT_INSTANCES = 16
SLOW_REQUEST_MS = 500
# A request still open after STALL_DUMP_MS gets every engine thread's stack, and the CPU load, written to the bridge log once.
STALL_DUMP_MS = 3000
STALL_SCAN_S = 1.0
STALL_STACK_LINES = 30
DEFAULT_READ_TIMEOUT = 30.0
DEFAULT_WRITE_TIMEOUT = 60.0
_PIPE_NAME = re.compile(r'[A-Za-z0-9._-]{8,128}')
_TOKEN = re.compile(r'[A-Za-z0-9_-]{32,128}')

if os.name == 'nt':
    import msvcrt  # noqa: F401  (kept for callers that inspect descriptors)

    PIPE_ACCESS_DUPLEX = 0x00000003
    FILE_FLAG_OVERLAPPED = 0x40000000
    FILE_FLAG_FIRST_PIPE_INSTANCE = 0x00080000
    PIPE_TYPE_BYTE = 0x00000000
    PIPE_READMODE_BYTE = 0x00000000
    PIPE_WAIT = 0x00000000
    PIPE_REJECT_REMOTE_CLIENTS = 0x00000008
    PIPE_BUFFER = 1 << 20
    ERROR_IO_PENDING = 997
    ERROR_PIPE_CONNECTED = 535
    ERROR_BROKEN_PIPE = 109
    ERROR_NO_DATA = 232
    ERROR_OPERATION_ABORTED = 995
    WAIT_OBJECT_0 = 0
    WAIT_TIMEOUT = 258
    TOKEN_QUERY = 0x0008
    TOKEN_USER_CLASS = 1
    SDDL_REVISION_1 = 1
    DACL_SECURITY_INFORMATION = 0x00000004
    INVALID_HANDLE = ctypes.c_void_p(-1).value

    _kernel32 = ctypes.WinDLL('kernel32', use_last_error=True)
    _advapi32 = ctypes.WinDLL('advapi32', use_last_error=True)

    class _OVERLAPPED(ctypes.Structure):
        _fields_ = [('Internal', ctypes.c_size_t),
                    ('InternalHigh', ctypes.c_size_t),
                    ('Offset', wintypes.DWORD),
                    ('OffsetHigh', wintypes.DWORD),
                    ('hEvent', ctypes.c_void_p)]

    class _SECURITY_ATTRIBUTES(ctypes.Structure):
        _fields_ = [('nLength', wintypes.DWORD),
                    ('lpSecurityDescriptor', ctypes.c_void_p),
                    ('bInheritHandle', wintypes.BOOL)]

    class _SID_AND_ATTRIBUTES(ctypes.Structure):
        _fields_ = [('Sid', ctypes.c_void_p), ('Attributes', wintypes.DWORD)]

    class _TOKEN_USER(ctypes.Structure):
        _fields_ = [('User', _SID_AND_ATTRIBUTES)]

    _kernel32.CreateNamedPipeW.argtypes = [wintypes.LPCWSTR, wintypes.DWORD, wintypes.DWORD, wintypes.DWORD,
                                           wintypes.DWORD, wintypes.DWORD, wintypes.DWORD, ctypes.c_void_p]
    _kernel32.CreateNamedPipeW.restype = ctypes.c_void_p
    _kernel32.ConnectNamedPipe.argtypes = [ctypes.c_void_p, ctypes.POINTER(_OVERLAPPED)]
    _kernel32.ConnectNamedPipe.restype = wintypes.BOOL
    _kernel32.ReadFile.argtypes = [ctypes.c_void_p, ctypes.c_void_p, wintypes.DWORD,
                                   ctypes.POINTER(wintypes.DWORD), ctypes.POINTER(_OVERLAPPED)]
    _kernel32.ReadFile.restype = wintypes.BOOL
    _kernel32.WriteFile.argtypes = [ctypes.c_void_p, ctypes.c_void_p, wintypes.DWORD,
                                    ctypes.POINTER(wintypes.DWORD), ctypes.POINTER(_OVERLAPPED)]
    _kernel32.WriteFile.restype = wintypes.BOOL
    _kernel32.GetOverlappedResult.argtypes = [ctypes.c_void_p, ctypes.POINTER(_OVERLAPPED),
                                              ctypes.POINTER(wintypes.DWORD), wintypes.BOOL]
    _kernel32.GetOverlappedResult.restype = wintypes.BOOL
    _kernel32.CancelIoEx.argtypes = [ctypes.c_void_p, ctypes.POINTER(_OVERLAPPED)]
    _kernel32.CancelIoEx.restype = wintypes.BOOL
    _kernel32.CreateEventW.argtypes = [ctypes.c_void_p, wintypes.BOOL, wintypes.BOOL, wintypes.LPCWSTR]
    _kernel32.CreateEventW.restype = ctypes.c_void_p
    _kernel32.ResetEvent.argtypes = [ctypes.c_void_p]
    _kernel32.ResetEvent.restype = wintypes.BOOL
    _kernel32.WaitForSingleObject.argtypes = [ctypes.c_void_p, wintypes.DWORD]
    _kernel32.WaitForSingleObject.restype = wintypes.DWORD
    _kernel32.CloseHandle.argtypes = [ctypes.c_void_p]
    _kernel32.CloseHandle.restype = wintypes.BOOL
    _kernel32.GetCurrentProcess.restype = ctypes.c_void_p
    _kernel32.LocalFree.argtypes = [ctypes.c_void_p]
    _kernel32.LocalFree.restype = ctypes.c_void_p
    _advapi32.OpenProcessToken.argtypes = [ctypes.c_void_p, wintypes.DWORD, ctypes.POINTER(ctypes.c_void_p)]
    _advapi32.OpenProcessToken.restype = wintypes.BOOL
    _advapi32.GetTokenInformation.argtypes = [ctypes.c_void_p, ctypes.c_int, ctypes.c_void_p, wintypes.DWORD,
                                              ctypes.POINTER(wintypes.DWORD)]
    _advapi32.GetTokenInformation.restype = wintypes.BOOL
    _advapi32.ConvertSidToStringSidW.argtypes = [ctypes.c_void_p, ctypes.POINTER(ctypes.c_void_p)]
    _advapi32.ConvertSidToStringSidW.restype = wintypes.BOOL
    _advapi32.ConvertStringSecurityDescriptorToSecurityDescriptorW.argtypes = [
        wintypes.LPCWSTR, wintypes.DWORD, ctypes.POINTER(ctypes.c_void_p), ctypes.POINTER(wintypes.DWORD)]
    _advapi32.ConvertStringSecurityDescriptorToSecurityDescriptorW.restype = wintypes.BOOL


# ---------------------------------------------------------------- probe data

def probe_block(index, size=PROBE_BLOCK):
    """Deterministic bytes for block `index` (SHAKE-256 is prefix-consistent)."""
    return hashlib.shake_256(PROBE_SEED + index.to_bytes(8, 'big')).digest(size)


def probe_blocks(total):
    if total < 0:
        raise ValueError('total must not be negative')
    index = 0
    left = total
    while left > 0:
        size = min(PROBE_BLOCK, left)
        yield probe_block(index, size)
        index += 1
        left -= size


_probe_hashes = {}
_probe_hash_lock = threading.Lock()


def probe_sha256(total):
    with _probe_hash_lock:
        if total not in _probe_hashes:
            digest = hashlib.sha256()
            for block in probe_blocks(total):
                digest.update(block)
            _probe_hashes[total] = digest.hexdigest()
        return _probe_hashes[total]


# ---------------------------------------------------------------- pipe security

def _current_user_sid_text():
    token = ctypes.c_void_p()
    if not _advapi32.OpenProcessToken(_kernel32.GetCurrentProcess(), TOKEN_QUERY, ctypes.byref(token)):
        raise ctypes.WinError(ctypes.get_last_error())
    try:
        needed = wintypes.DWORD(0)
        _advapi32.GetTokenInformation(token, TOKEN_USER_CLASS, None, 0, ctypes.byref(needed))
        buffer = ctypes.create_string_buffer(needed.value)
        if not _advapi32.GetTokenInformation(token, TOKEN_USER_CLASS, ctypes.cast(buffer, ctypes.c_void_p),
                                             needed, ctypes.byref(needed)):
            raise ctypes.WinError(ctypes.get_last_error())
        sid = ctypes.cast(buffer, ctypes.POINTER(_TOKEN_USER)).contents.User.Sid
        text = ctypes.c_void_p()
        if not _advapi32.ConvertSidToStringSidW(sid, ctypes.byref(text)):
            raise ctypes.WinError(ctypes.get_last_error())
        try:
            return ctypes.wstring_at(text.value)
        finally:
            _kernel32.LocalFree(text)
    finally:
        _kernel32.CloseHandle(token)


def _pipe_security_descriptor():
    """DACL with one allow entry: the current user, full control. Nothing else."""
    sddl = 'D:P(A;;GA;;;' + _current_user_sid_text() + ')'
    descriptor = ctypes.c_void_p()
    size = wintypes.DWORD(0)
    if not _advapi32.ConvertStringSecurityDescriptorToSecurityDescriptorW(
            sddl, SDDL_REVISION_1, ctypes.byref(descriptor), ctypes.byref(size)):
        raise ctypes.WinError(ctypes.get_last_error())
    return descriptor, sddl


def _create_instance(path, max_instances, descriptor, first):
    attributes = _SECURITY_ATTRIBUTES(ctypes.sizeof(_SECURITY_ATTRIBUTES), descriptor.value, False)
    mode = PIPE_ACCESS_DUPLEX | FILE_FLAG_OVERLAPPED | (FILE_FLAG_FIRST_PIPE_INSTANCE if first else 0)
    pipe_mode = PIPE_TYPE_BYTE | PIPE_READMODE_BYTE | PIPE_WAIT | PIPE_REJECT_REMOTE_CLIENTS
    handle = _kernel32.CreateNamedPipeW(path, mode, pipe_mode, max_instances, PIPE_BUFFER, PIPE_BUFFER, 0,
                                        ctypes.addressof(attributes))
    if handle is None or handle == INVALID_HANDLE:
        raise ctypes.WinError(ctypes.get_last_error())
    return handle


# ---------------------------------------------------------------- pipe transfers

class _PipeChannel:
    """One pipe instance with its own event. Every transfer has a timeout."""

    def __init__(self, handle, read_timeout, write_timeout):
        self.handle = handle
        self.read_timeout = read_timeout
        self.write_timeout = write_timeout
        self.event = _kernel32.CreateEventW(None, True, False, None)
        if not self.event:
            _kernel32.CloseHandle(handle)
            raise ctypes.WinError(ctypes.get_last_error())

    def _failed(self, error, reading):
        if error in (ERROR_BROKEN_PIPE, ERROR_NO_DATA) and reading:
            return 0  # the client closed its end: end of input
        if error in (ERROR_BROKEN_PIPE, ERROR_NO_DATA):
            raise BrokenPipeError('The pipe client has disconnected.')
        if error == ERROR_OPERATION_ABORTED:
            raise TimeoutError('The pipe client did not respond in time.')
        raise OSError(0, ctypes.FormatError(error), None, error)

    def _transfer(self, operation, address, size, timeout, reading):
        overlapped = _OVERLAPPED()
        overlapped.hEvent = self.event
        done = wintypes.DWORD(0)
        _kernel32.ResetEvent(self.event)
        if operation(self.handle, address, size, ctypes.byref(done), ctypes.byref(overlapped)):
            return done.value
        error = ctypes.get_last_error()
        if error != ERROR_IO_PENDING:
            return self._failed(error, reading)
        if _kernel32.WaitForSingleObject(self.event, int(timeout * 1000)) == WAIT_TIMEOUT:
            _kernel32.CancelIoEx(self.handle, ctypes.byref(overlapped))
            if _kernel32.GetOverlappedResult(self.handle, ctypes.byref(overlapped), ctypes.byref(done), True):
                return done.value  # finished just before the cancel
            raise TimeoutError('The pipe client did not respond in time.')
        if _kernel32.GetOverlappedResult(self.handle, ctypes.byref(overlapped), ctypes.byref(done), False):
            return done.value
        return self._failed(ctypes.get_last_error(), reading)

    def read(self, address, size, timeout=None):
        return self._transfer(_kernel32.ReadFile, address, size,
                              self.read_timeout if timeout is None else timeout, True)

    def write(self, address, size):
        return self._transfer(_kernel32.WriteFile, address, size, self.write_timeout, False)

    def connect(self, stopping):
        """Wait for a client. False means: stop requested, or the client came and went."""
        overlapped = _OVERLAPPED()
        overlapped.hEvent = self.event
        _kernel32.ResetEvent(self.event)
        if _kernel32.ConnectNamedPipe(self.handle, ctypes.byref(overlapped)):
            return True
        error = ctypes.get_last_error()
        if error == ERROR_PIPE_CONNECTED:
            return True
        if error != ERROR_IO_PENDING:
            return False
        while _kernel32.WaitForSingleObject(self.event, 500) == WAIT_TIMEOUT:
            if stopping.is_set():
                _kernel32.CancelIoEx(self.handle, ctypes.byref(overlapped))
                _kernel32.GetOverlappedResult(self.handle, ctypes.byref(overlapped),
                                              ctypes.byref(wintypes.DWORD(0)), True)
                return False
        done = wintypes.DWORD(0)
        return bool(_kernel32.GetOverlappedResult(self.handle, ctypes.byref(overlapped), ctypes.byref(done), False))

    def close(self):
        # No FlushFileBuffers or DisconnectNamedPipe: buffered data stays readable (see the tests).
        if self.handle is not None:
            _kernel32.CloseHandle(self.handle)
            self.handle = None
        if self.event:
            _kernel32.CloseHandle(self.event)
            self.event = None


class _PipeRaw(io.RawIOBase):
    """Read side of one pipe connection, as the raw layer under a BufferedReader."""

    def __init__(self, connection):
        self._connection = connection

    def readable(self):
        return True

    def readinto(self, buffer):
        view = memoryview(buffer).cast('B')
        size = min(len(view), 1 << 20)
        window = (ctypes.c_char * size).from_buffer(view[:size])
        return self._connection.read_into(ctypes.addressof(window), size)


class PipeConnection:
    """The subset of a socket that socketserver/BaseHTTPRequestHandler use."""

    def __init__(self, channel):
        self._channel = channel
        self._timeout = None  # set by settimeout(); None means the channel's read timeout

    def makefile(self, mode='rb', buffering=None, **kwargs):
        if mode != 'rb':
            raise ValueError('only reading is supported through makefile')
        return io.BufferedReader(_PipeRaw(self), 65536)

    def read_into(self, address, size):
        timeout = self._timeout if self._timeout is not None else None
        return self._channel.read(address, size, timeout)

    def sendall(self, data):
        view = memoryview(data).cast('B')
        offset = 0
        while offset < len(view):
            chunk = bytes(view[offset:offset + (1 << 18)])
            buffer = ctypes.create_string_buffer(chunk, len(chunk))
            offset += self._channel.write(ctypes.addressof(buffer), len(chunk))

    def settimeout(self, value):
        self._timeout = value

    def gettimeout(self):
        return self._timeout

    def close(self):
        self._channel.close()


class BridgeContext:
    """The attributes of the server object that server.Handler reads, plus the bridge settings."""
    is_mobile = False
    server_port = 0

    def __init__(self, *, bridge_token, probe_routes=False, probe_bytes_total=PROBE_BYTES_TOTAL,
                 stream_chunks=STREAM_CHUNKS, stream_interval=STREAM_INTERVAL_S,
                 read_timeout=DEFAULT_READ_TIMEOUT, write_timeout=DEFAULT_WRITE_TIMEOUT):
        self.bridge_token = bridge_token
        self.probe_routes = probe_routes
        self.probe_bytes_total = probe_bytes_total
        self.stream_chunks = stream_chunks
        self.stream_interval = stream_interval
        self.read_timeout = read_timeout
        self.write_timeout = write_timeout
        self.timed_out_connections = 0


def _token_matches(presented, expected):
    return hmac.compare_digest(presented.encode('utf8', 'replace'), expected.encode('ascii'))


class _FILETIME(ctypes.Structure):
    _fields_ = [('low', wintypes.DWORD), ('high', wintypes.DWORD)]


def _as_100ns(value):
    return (value.high << 32) | value.low


class CpuSample:
    """Busy share of the machine and of this process since the previous read, in percent (Windows)."""

    def __init__(self):
        self._dll = ctypes.WinDLL('kernel32', use_last_error=True)
        self._dll.GetCurrentProcess.restype = ctypes.c_void_p
        self._last = None
        self.machine_percent = None
        self.process_percent = None

    def read(self):
        idle, kernel, user = _FILETIME(), _FILETIME(), _FILETIME()
        created, exited, process_kernel, process_user = _FILETIME(), _FILETIME(), _FILETIME(), _FILETIME()
        if not self._dll.GetSystemTimes(ctypes.byref(idle), ctypes.byref(kernel), ctypes.byref(user)):
            return
        process = ctypes.c_void_p(self._dll.GetCurrentProcess())
        if not self._dll.GetProcessTimes(process, ctypes.byref(created), ctypes.byref(exited),
                                         ctypes.byref(process_kernel), ctypes.byref(process_user)):
            return
        now = time.monotonic()
        machine_total = _as_100ns(kernel) + _as_100ns(user)  # the kernel figure includes idle time
        machine_idle = _as_100ns(idle)
        process_total = _as_100ns(process_kernel) + _as_100ns(process_user)
        if self._last is not None:
            last_now, last_machine, last_idle, last_process = self._last
            delta_total = machine_total - last_machine
            if delta_total > 0:
                self.machine_percent = 100.0 * (delta_total - (machine_idle - last_idle)) / delta_total
            wall = (now - last_now) * 1e7
            if wall > 0:
                self.process_percent = 100.0 * (process_total - last_process) / (wall * (os.cpu_count() or 1))
        self._last = (now, machine_total, machine_idle, process_total)


# Requests in flight on the pipe, keyed by the instance thread serving them. The stall watchdog reads this table.
_IN_FLIGHT = {}
_IN_FLIGHT_LOCK = threading.Lock()


class StallWatch(threading.Thread):
    """Writes every engine thread's stack, and the CPU load, once for each request still open after STALL_DUMP_MS."""

    def __init__(self, instances):
        super().__init__(name='oryvia-stall-watch', daemon=True)
        self.instances = instances
        self.cpu = CpuSample()
        self.dumps = 0
        self._halt = threading.Event()

    def halt(self):
        self._halt.set()

    def run(self):
        while not self._halt.wait(STALL_SCAN_S):
            try:
                self.scan(time.monotonic())
            except Exception:
                traceback.print_exc()

    def scan(self, now, out=None):
        self.cpu.read()
        with _IN_FLIGHT_LOCK:
            busy = len(_IN_FLIGHT)
            due = []
            for ident, record in _IN_FLIGHT.items():
                if not record['dumped'] and (now - record['started']) * 1000 > STALL_DUMP_MS:
                    record['dumped'] = True
                    due.append((ident, dict(record)))
        if due:
            self._write(now, due, busy, out or sys.stderr)
            self.dumps += 1
        # The start-up check gets the same treatment: its stack shows what it waits behind.
        with RUNTIME_LOCK:
            started = RUNTIME_RUN['started']
            runtime_due = []
            if started is not None and not RUNTIME_RUN['dumped'] and (now - started) * 1000 > STALL_DUMP_MS:
                RUNTIME_RUN['dumped'] = True
                runtime_due = [(RUNTIME_RUN['thread'], {'started': started, 'handler': None, 'label': 'runtime check'})]
        if runtime_due:
            self._write(now, runtime_due, busy, out or sys.stderr)
            self.dumps += 1
        return len(due) + len(runtime_due)

    def _write(self, now, due, busy, out):
        names = {thread.ident: thread.name for thread in threading.enumerate()}

        def percent(value):
            return 'n/a' if value is None else '%.0f%%' % value

        lines = ['stall: %d request(s) open past %d ms; %d of %d pipe instances busy; cpu machine %s, engine process %s'
                 % (len(due), STALL_DUMP_MS, busy, self.instances,
                    percent(self.cpu.machine_percent), percent(self.cpu.process_percent))]
        for ident, record in due:
            handler = record.get('handler')
            label = record.get('label') or ('%s %s' % (getattr(handler, 'command', '?'), getattr(handler, 'path', '?')))
            lines.append('  open %.0f ms: %s on thread %s' % ((now - record['started']) * 1000, label, names.get(ident, ident)))
        for ident, frame in sys._current_frames().items():
            lines.append('  thread %s (%s):' % (names.get(ident, '?'), ident))
            stack = ''.join(traceback.format_stack(frame, limit=STALL_STACK_LINES)).rstrip().splitlines()
            lines.extend('    ' + line for line in stack)
        print('\n'.join(lines), file=out, flush=True)


# The launcher's start-up probes (the bundled Python's dependencies, then the R report written to runtime_environment.json),
# run here in the background after the pipe is ready, so the window is not held up. The shell reads RUNTIME over the pipe.
# States: pending (not started), running, ok (completed, nothing missing), error (completed, and something is missing: the
# message says what), not_checked (the probe did not finish, e.g. its timeout: not a verdict on the runtime).
# The shell reads RUNTIME over the pipe; ?retry=1 starts one more check when the last one did not finish.
RUNTIME = {'state': 'pending', 'message': '', 'attempts': 0}
RUNTIME_RUN = {'started': None, 'thread': None, 'dumped': False}
RUNTIME_LOCK = threading.Lock()
RUNTIME_ROUTE = '/__desktop/runtime'
RUNTIME_MAX_ATTEMPTS = 2


def runtime_snapshot():
    with RUNTIME_LOCK:
        return dict(RUNTIME)


def start_runtime_check():
    with RUNTIME_LOCK:
        if RUNTIME_RUN['started'] is not None:
            return False
        RUNTIME.update(state='running', message='')
        RUNTIME['attempts'] += 1
        RUNTIME_RUN.update(started=time.monotonic(), thread=None, dumped=False)
    threading.Thread(target=runtime_check, name='oryvia-runtime-check', daemon=True).start()
    return True


def request_runtime_retry():
    with RUNTIME_LOCK:
        again = RUNTIME['state'] == 'not_checked' and RUNTIME['attempts'] < RUNTIME_MAX_ATTEMPTS
    if again:
        start_runtime_check()


# Compare closed stdin with a private, open pipe. The diagnostic child never consumes the desktop transport.
DIAG_DUMP_S = 3
ROOT_DIR = Path(__file__).resolve().parent


def diagnose_probe_child(python=None):
    from bootstrap import PYTHON_PROBE_CODE
    from platform_runtime import run_bounded
    python = python or str(ROOT_DIR / 'runtime' / 'python' / 'python.exe')
    results = []
    for label in ('stdin_closed', 'stdin_open_pipe'):
        dump = ROOT_DIR / 'logs' / ('probe_child_%s.txt' % label)
        dump.parent.mkdir(exist_ok=True)
        code = ("import faulthandler,sys; _dump=open(sys.argv[2],'w'); "
                "faulthandler.dump_traceback_later(%d, exit=False, file=_dump)\n" % DIAG_DUMP_S)
        if label == 'stdin_open_pipe':
            code += "import os; _r,_w=os.pipe(); os.dup2(_r,0); os.close(_r) if _r != 0 else None\n"
        code += PYTHON_PROBE_CODE
        started = time.monotonic()
        row = {'child': label}
        try:
            run = run_bounded([python, '-I', '-X', 'utf8', '-c', code, str(ROOT_DIR), str(dump)],
                                 capture_output=True, text=True, encoding='utf8', errors='replace', timeout=15,
                                 cwd=str(ROOT_DIR), creationflags=subprocess.CREATE_NO_WINDOW if os.name == 'nt' else 0)
            row['returncode'] = run.returncode
            row['stderr_tail'] = run.stderr[-300:]
        except subprocess.TimeoutExpired:
            row['returncode'] = 'timeout after 15 s'
        row['seconds'] = round(time.monotonic() - started, 1)
        try:
            row['stack_after_%ds' % DIAG_DUMP_S] = dump.read_text(encoding='utf8')[-4000:]
        except OSError:
            row['stack_after_%ds' % DIAG_DUMP_S] = ''
        results.append(row)
        print('probe child %s: %s s, returncode %s' % (label, row['seconds'], row['returncode']), file=sys.stderr, flush=True)
    (ROOT_DIR / 'logs' / 'probe_child_diagnostic.json').write_text(json.dumps(results, indent=1, ensure_ascii=False), encoding='utf8')
    return results


def runtime_check():
    RUNTIME_RUN['thread'] = threading.get_ident()
    try:
        import bootstrap  # the launcher: its probes and report writer; importing it has no side effects
        from runtime_isolation import environment_fingerprint
        clock = time.monotonic()
        python, python_info = bootstrap.prepare_python()
        python_ms = round((time.monotonic() - clock) * 1000)
        clock = time.monotonic()
        r_info = bootstrap.prepare_r(python, timeout=bootstrap.R_PROBE_SECONDS)
        r_ms = round((time.monotonic() - clock) * 1000)
        with RUNTIME_LOCK:
            RUNTIME.update(python_probe_ms=python_ms, r_probe_ms=r_ms,
                           r_status=r_info.get('status') or ('ready' if r_info.get('available') else 'unavailable'))
        print('runtime probes: python %d ms, R %d ms' % (python_ms, r_ms), file=sys.stderr, flush=True)
        bootstrap.LOGS.mkdir(exist_ok=True)
        bootstrap.write_json(bootstrap.ROOT / 'runtime_environment.json', {
            'python': python_info, 'R': r_info, 'project': str(bootstrap.ROOT),
            'platform': bootstrap.platform_info(), 'isolation_fingerprint': environment_fingerprint(bootstrap.ROOT)})
        if r_info.get('status') == 'unavailable: timed out':
            outcome = ('not_checked', 'The optional R capability check timed out.')
        else:
            outcome = ('ok', '')
    except Exception as exc:
        text = str(exc) or exc.__class__.__name__
        outcome = ('not_checked', text) if 'timed out' in text else ('error', text)
        traceback.print_exc()
        if outcome[0] == 'not_checked':
            try:
                diagnose_probe_child()
            except Exception:
                traceback.print_exc()
    with RUNTIME_LOCK:
        RUNTIME.update(state=outcome[0], message=outcome[1])
        RUNTIME_RUN['started'] = None


class PipeHandler(WorkstationHandler):
    """server.Handler for one pipe request: the same routes, a different trust check."""

    def setup(self):
        super().setup()
        with _IN_FLIGHT_LOCK:
            record = _IN_FLIGHT.get(threading.get_ident())
            if record is not None:
                record['handler'] = self

    def handle_one_request(self):
        try:
            return super().handle_one_request()
        except TimeoutError:
            # A stalled client: drop this connection; the pipe instance is freed by the caller.
            self.close_connection = True
            self.server.timed_out_connections += 1

    def log_error(self, format, *args):
        # BaseHTTPRequestHandler catches TimeoutError itself and reports "Request timed out" here.
        if 'timed out' in format:
            self.server.timed_out_connections += 1
        super().log_error(format, *args)

    def parse_request(self):
        if not super().parse_request():
            return False
        if not _token_matches(self.headers.get(TOKEN_HEADER, ''), self.server.bridge_token):
            if self.command == 'POST':
                self.reject_post({'error': 'Bridge token required.'}, 403)
            else:
                self.close_connection = True
                self.send({'error': 'Bridge token required.'}, 403)
            return False
        if (self.headers.get('Host', '').lower() == VIRTUAL_HOST
                and self.headers.get('Origin') == 'https://' + VIRTUAL_HOST):
            del self.headers['Origin']
            self.headers['Origin'] = 'http://' + VIRTUAL_HOST
        return True

    def safe_local(self):
        # The pipe's DACL and the token are the transport trust boundary; the Host header must
        # be the virtual host the shell serves.
        return self.headers.get('Host', '').lower() == VIRTUAL_HOST

    def do_GET(self):
        path = urlparse(self.path).path
        if path == RUNTIME_ROUTE:
            # Pipe only: the shell's start-up check. Not a page route, so the route parity sweep does not see it.
            if not self.safe_local():
                return self.send({'error': 'Local access only'}, 403)
            if parse_qs(urlparse(self.path).query).get('retry') == ['1']:
                request_runtime_retry()
            return self.send(runtime_snapshot())
        if self.server.probe_routes and path in (PROBE_BYTES_PATH, PROBE_STREAM_PATH):
            if not self.safe_local():
                return self.send({'error': 'Local access only'}, 403)
            if path == PROBE_BYTES_PATH:
                return self._probe_bytes()
            return self._probe_stream()
        return super().do_GET()

    def _probe_bytes(self):
        total = self.server.probe_bytes_total
        self.send_response(200)
        self.send_header('Content-Type', 'application/octet-stream')
        self.send_header('Content-Length', str(total))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('X-Probe-Sha256', probe_sha256(total))
        self.send_header('Connection', 'close')
        self.end_headers()
        for block in probe_blocks(total):
            self.wfile.write(block)

    def _probe_stream(self):
        self.send_response(200)
        self.send_header('Content-Type', 'application/x-ndjson; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Connection', 'close')
        self.end_headers()
        started = time.monotonic()
        for index in range(self.server.stream_chunks):
            if index:
                time.sleep(self.server.stream_interval)
            record = {'chunk': index, 'sent_ms': round((time.monotonic() - started) * 1000, 1), 'pad': 'x' * 400}
            self.wfile.write((json.dumps(record) + '\n').encode('ascii'))


class PipeServer:
    """Serves PipeHandler on \\\\.\\pipe\\<name>, one pipe instance per concurrent request."""

    def __init__(self, pipe_name, *, bridge_token, instances=DEFAULT_INSTANCES, probe_routes=False,
                 probe_bytes_total=PROBE_BYTES_TOTAL, stream_chunks=STREAM_CHUNKS,
                 stream_interval=STREAM_INTERVAL_S, read_timeout=DEFAULT_READ_TIMEOUT,
                 write_timeout=DEFAULT_WRITE_TIMEOUT):
        if os.name != 'nt':
            raise OSError('Named pipes are a Windows transport.')
        if not _PIPE_NAME.fullmatch(pipe_name):
            raise ValueError('Pipe names use 8-128 letters, digits, dots, dashes or underscores.')
        if not bridge_token or not _TOKEN.fullmatch(bridge_token):
            raise ValueError('The bridge token must be 32-128 URL-safe characters.')
        if instances < 1:
            raise ValueError('At least one pipe instance is needed.')
        if read_timeout <= 0 or write_timeout <= 0:
            raise ValueError('Pipe timeouts must be positive.')
        self.name = pipe_name
        self.path = PIPE_PREFIX + pipe_name
        self.instances = instances
        self.context = BridgeContext(bridge_token=bridge_token, probe_routes=probe_routes,
                                     probe_bytes_total=probe_bytes_total, stream_chunks=stream_chunks,
                                     stream_interval=stream_interval, read_timeout=read_timeout,
                                     write_timeout=write_timeout)
        self.sddl = None
        self._descriptor = None
        self._threads = []
        self._stopping = threading.Event()
        self._watch = None

    @property
    def timed_out_connections(self):
        return self.context.timed_out_connections

    def _new_channel(self, first=False):
        handle = _create_instance(self.path, self.instances, self._descriptor, first)
        return _PipeChannel(handle, self.context.read_timeout, self.context.write_timeout)

    def start(self):
        self._watch = StallWatch(self.instances)
        self._watch.start()
        self._descriptor, self.sddl = _pipe_security_descriptor()
        channels = []
        try:
            for index in range(self.instances):
                channels.append(self._new_channel(first=(index == 0)))
        except OSError:
            for channel in channels:
                channel.close()
            raise
        for channel in channels:
            thread = threading.Thread(target=self._serve_instance, args=(channel,), name='oryvia-pipe', daemon=True)
            self._threads.append(thread)
            thread.start()

    def _serve_instance(self, channel):
        while True:
            try:
                connected = channel.connect(self._stopping)
            except OSError:
                connected = False
            if self._stopping.is_set():
                channel.close()
                return
            if not connected:
                channel.close()
                try:
                    channel = self._new_channel()
                except OSError:
                    traceback.print_exc()
                    return
                continue
            connection = PipeConnection(channel)
            started = time.monotonic()
            handler = None
            ident = threading.get_ident()
            with _IN_FLIGHT_LOCK:
                _IN_FLIGHT[ident] = {'started': started, 'handler': None, 'dumped': False}
            try:
                handler = PipeHandler(connection, ('pipe', 0), self.context)
            except Exception:
                traceback.print_exc()
            finally:
                connection.close()
                with _IN_FLIGHT_LOCK:
                    _IN_FLIGHT.pop(ident, None)
            took_ms = (time.monotonic() - started) * 1000
            if handler is not None and took_ms > SLOW_REQUEST_MS:
                # Logged to the bridge log: where a slow start spends its time (handler, not the pipe).
                print('slow request %s %s %.0f ms' % (getattr(handler, 'command', '?'), getattr(handler, 'path', '?'), took_ms),
                      file=sys.stderr, flush=True)
            if self._stopping.is_set():
                return
            try:
                channel = self._new_channel()
            except OSError:
                traceback.print_exc()
                return

    def stop(self):
        self._stopping.set()
        if self._watch is not None:
            self._watch.halt()
        for thread in self._threads:
            thread.join(timeout=5)
        if self._descriptor is not None and not any(thread.is_alive() for thread in self._threads):
            _kernel32.LocalFree(self._descriptor.value)
            self._descriptor = None


def _read_token(stream):
    """The first stdin line is the token. Anything else is refused."""
    line = stream.readline(256)
    token = line.lstrip('﻿').strip()  # a byte-order mark from the host is not part of the token
    return token if _TOKEN.fullmatch(token) else None


def main(argv=None):
    if os.name != 'nt':
        print('desktop_bridge needs Windows named pipes.', file=sys.stderr)
        return 2
    parser = argparse.ArgumentParser(description='Serve the ORYVIA workstation handler over a named pipe.')
    parser.add_argument('--pipe-name', required=True)
    parser.add_argument('--token-stdin', action='store_true', required=True,
                        help='read the per-launch bridge token from the first line of stdin')
    parser.add_argument('--instances', type=int, default=DEFAULT_INSTANCES)
    parser.add_argument('--read-timeout', type=float, default=DEFAULT_READ_TIMEOUT)
    parser.add_argument('--write-timeout', type=float, default=DEFAULT_WRITE_TIMEOUT)
    parser.add_argument('--probe', action='store_true',
                        help='enable the WP-40 probe routes (a spike switch, never used by the product)')
    args = parser.parse_args(argv)
    token = _read_token(sys.stdin)
    if token is None:
        print('The bridge token on stdin is missing or malformed.', file=sys.stderr)
        return 2
    # Catalogues and example uploads can first load different native extensions in parallel.
    # Load their common numerical dependencies on the main thread before activating the pipe
    # workers. The usual runtime check still exposes a missing or damaged installation.
    try:
        import numpy.random
        import scipy.linalg
        import scipy.stats
    except (ImportError, OSError) as exc:
        print('Numerical runtime initialization: ' + str(exc), file=sys.stderr, flush=True)
    pipe = PipeServer(args.pipe_name, bridge_token=token, instances=args.instances, probe_routes=args.probe,
                      read_timeout=args.read_timeout, write_timeout=args.write_timeout)
    pipe.start()
    print('BRIDGE_READY pid=%d pipe=%s probe=%d sddl=%s' % (os.getpid(), pipe.path, int(args.probe), pipe.sddl),
          flush=True)
    start_runtime_check()
    try:
        # The host keeps our stdin open; end of input means the host has gone.
        sys.stdin.read()
    except (OSError, ValueError, AttributeError):
        pass
    pipe.stop()
    return 0


def _oryvia_public_main():
    raise SystemExit(main())
