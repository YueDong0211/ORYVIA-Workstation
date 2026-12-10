"""Discover native tools without loading another operating system's runtime."""
from __future__ import annotations
from contextlib import ExitStack
import json
import locale
import os
import platform
import re
import shutil
import signal
import subprocess
import tempfile
from pathlib import Path

HERE=Path(__file__).resolve().parent

_INJECTION_KEYS = frozenset(('R_HOME','R_LIBS','R_LIBS_USER','R_LIBS_SITE',
    'R_PROFILE','R_PROFILE_USER','R_ENVIRON','R_ENVIRON_USER','R_DEFAULT_PACKAGES',
    'LD_PRELOAD','LD_LIBRARY_PATH','DYLD_LIBRARY_PATH','DYLD_FALLBACK_LIBRARY_PATH',
    'DYLD_INSERT_LIBRARIES','PERL5LIB','PERL5OPT','RUBYOPT','NODE_OPTIONS',
    'MPLCONFIGDIR','MATPLOTLIBRC','MPLBACKEND'))

def science_storage(root=None, source=None):
    """Explicit writable paths for an installed, manifest-marked science package.

    Workstation checkouts have no ORYVIA_SCIENCE_INSTALL.json and retain their original
    paths. A packaged core must be launched through its isolated CLI; request
    data never controls executable discovery or these process-level paths.
    """
    base=Path(root or HERE).resolve();env=os.environ if source is None else source
    marker=base/'ORYVIA_SCIENCE_INSTALL.json'
    if not marker.is_file():return None
    if not env.get('ORYVIA_SCIENCE_ROOT') or Path(env['ORYVIA_SCIENCE_ROOT']).resolve()!=base:
        raise ValueError('Use the installed scientific CLI to select writable cache and R library paths.')
    if json.loads(marker.read_text(encoding='utf8')).get('schema')!='oryvia.science_payload.v1':
        raise ValueError('Unsupported standalone scientific payload manifest.')
    paths={}
    for kind,key in (('cache','ORYVIA_SCIENCE_CACHE'),('r_library','ORYVIA_SCIENCE_R_LIBRARY')):
        value=env.get(key,'')
        path=Path(value).expanduser()
        if not value or not path.is_absolute() or path.resolve().is_relative_to(base.parent):
            raise ValueError('Scientific '+kind+' must be an explicit absolute path outside the installed package.')
        paths[kind]=path.resolve()
    return paths


def clean_environment(root=None, source=None):
    """Remove inherited interpreter injection; return a copy, never edit the OS.

    System PATH remains available for explicit native-tool discovery. Each tool
    is resolved to an absolute executable before invocation. Native shared-library
    overrides must be deliberate via HAP_NATIVE_LIBRARY_PATH.
    """
    base=Path(root or HERE).resolve();env=dict(os.environ if source is None else source)
    removed={key for key in env if key.startswith('PYTHON') or key in _INJECTION_KEYS}
    prior=env.get('ORYVIA_REMOVED_ENV_KEYS','').split(',')
    for key in removed:env.pop(key,None)
    env['ORYVIA_REMOVED_ENV_KEYS']=','.join(sorted(removed.union(k for k in prior if k)))
    # Matplotlib must not read a user's matplotlibrc or configuration directory.
    storage=science_storage(base,env)
    env['MPLCONFIGDIR']=str((storage['cache'] if storage else base/'logs')/'matplotlib')
    env['MATPLOTLIBRC']=str(base/'runtime_matplotlibrc')
    env['MPLBACKEND']='Agg'
    env['PYTHONNOUSERSITE']='1'
    env['PYTHONUTF8']='1'
    # Set before NumPy/BLAS loads: reducing an already initialized pool does
    # not release all native thread workspaces. Explicit cluster settings win.
    for key in ('OPENBLAS_NUM_THREADS', 'MKL_NUM_THREADS', 'OMP_NUM_THREADS'):
        if not env.get(key, '').strip():env[key]='1'
    if env.get('HAP_NATIVE_LIBRARY_PATH'):
        key='DYLD_LIBRARY_PATH' if platform.system()=='Darwin' else 'LD_LIBRARY_PATH'
        env[key]=env['HAP_NATIVE_LIBRARY_PATH']
    # Avoid an empty or relative PATH element resolving a file in the current
    # working directory. We do not hide explicitly selected cluster tools.
    env['PATH']=os.pathsep.join(p for p in env.get('PATH','').split(os.pathsep) if p and Path(p).is_absolute())
    return env

def platform_info():
    return {'system':platform.system(),'machine':platform.machine(),'python_platform':platform.platform(),
            'bundled_windows_runtime':platform.system()=='Windows'}

def _windows_path(value):
    return bool(re.match(r'^[A-Za-z]:[\\/]',str(value))) or str(value).startswith('\\\\')

def _native_executable(value):
    if not value:return None
    value=str(value).strip().strip('"')
    if platform.system()!='Windows' and (_windows_path(value) or Path(value).suffix.lower() in ('.exe','.cmd','.bat')):return None
    found=shutil.which(value)
    path=Path(found or value).expanduser()
    if not path.is_file():return None
    if platform.system()!='Windows':
        if not os.access(path,os.X_OK):return None
        try:
            with path.open('rb') as handle:
                if handle.read(2)==b'MZ':return None
        except OSError:return None
    return str(path.resolve())

def find_executable(tool,envname=None,bundledrelative=None,root=None):
    """An explicit override is authoritative; an invalid one never falls back."""
    base=Path(root) if root is not None else HERE
    if envname and os.environ.get(envname):return _native_executable(os.environ[envname])
    candidates=[]
    if bundledrelative:candidates.append(base/bundledrelative)
    # Native add-ons can be supplied without changing an existing Windows bundle.
    if platform.system()!='Windows':
        system=platform.system().lower();machine=platform.machine().lower()
        candidates.extend([base/'runtime'/system/machine/'bin'/tool,base/'runtime'/system/'bin'/tool])
    candidates.append(shutil.which(tool))
    return next((found for value in candidates if (found:=_native_executable(value))),None)

def r_library(root=None):
    system=platform.system()
    storage=science_storage(root)
    selected = os.environ.get('ORYVIA_WORKSTATION_R_LIBRARY')
    if selected and not storage:
        location = Path(selected)
        if not location.is_absolute() or not location.is_dir():
            raise ValueError('ORYVIA_WORKSTATION_R_LIBRARY must name an existing absolute directory.')
        return location.resolve()
    return storage['r_library'] if storage else Path(root or HERE)/('r_library' if system=='Windows' else 'r_library_macos' if system=='Darwin' else 'r_library_linux')

def r_library_code(root=None):
    """The shared R helper restricts all platforms to app and base R libraries."""
    base=Path(root or HERE)
    helper=json.dumps(str(base/'r_runtime.R').replace('\\','/'))
    folder=json.dumps(str(base).replace('\\','/'))
    return 'source('+helper+'); oryvia_r_paths('+folder+'); '

def r_environment(root=None):
    """A subprocess copy with an application-private R package library."""
    base=Path(root or HERE).resolve();env=clean_environment(base)
    env['ORYVIA_WORKSTATION_ROOT']=str(base)
    for key in ('R_LIBS','R_LIBS_USER','R_LIBS_SITE'):env[key]=str(r_library(base))
    # --vanilla is also passed by every model worker. These paths additionally
    # prevent startup hooks when an R package starts a child R process.
    for key in ('R_PROFILE','R_PROFILE_USER','R_ENVIRON','R_ENVIRON_USER'):env[key]=os.devnull
    if platform.system()=='Windows':
        # R on Windows rejects a session temp directory containing a space.
        # Prefer the same directory's Win32 alias before using the user's temp.
        requested = next((env[k] for k in ('TMPDIR','TMP','TEMP') if env.get(k)), None)
        if requested and ' ' in requested:
            import ctypes
            candidates = [Path(requested)]
            if env.get('LOCALAPPDATA'):
                candidates.append(Path(env['LOCALAPPDATA']) / 'Temp')
            for path in candidates:
                if not path.is_dir() or not os.access(path, os.W_OK):
                    continue
                resolved = str(path.resolve())
                if ' ' in resolved:
                    short = ctypes.create_unicode_buffer(32768)
                    n = ctypes.windll.kernel32.GetShortPathNameW(resolved, short, len(short))
                    if not 0 < n < len(short) or ' ' in short.value:
                        continue
                    resolved = short.value
                env['TMPDIR'] = resolved
                break
        bundled=base/'runtime'/'R'
        executable=bundled/'bin'/'Rscript.exe'
        selected=env.get('HAP_RSCRIPT')
        if executable.is_file() and (not selected or Path(selected).resolve()==executable.resolve()):env['R_HOME']=str(bundled)
        for key in ('LC_ALL','LC_COLLATE','LC_CTYPE','LC_MONETARY','LC_NUMERIC','LC_TIME','LANG','LANGUAGE'):env.pop(key,None)
    return env


# ---------------------------------------------------------------- child processes
# Every child process the engine starts follows one rule (tests/process_rule_tests.py): its standard input is closed, it
# has a timeout, and when the timeout ends it, the whole process tree is ended. Output goes to files, not pipes: a pipe
# held open by a grandchild (R starts one) would block the caller after a timeout until that grandchild exits.

def _windows_job():
    """Return a private, non-inheritable kill-on-close job for the next process creation."""
    import ctypes
    from ctypes import wintypes
    class Basic(ctypes.Structure):
        _fields_ = [("PerProcessUserTimeLimit", ctypes.c_longlong), ("PerJobUserTimeLimit", ctypes.c_longlong), ("LimitFlags", wintypes.DWORD), ("MinimumWorkingSetSize", ctypes.c_size_t), ("MaximumWorkingSetSize", ctypes.c_size_t), ("ActiveProcessLimit", wintypes.DWORD), ("Affinity", ctypes.c_size_t), ("PriorityClass", wintypes.DWORD), ("SchedulingClass", wintypes.DWORD)]
    class IO(ctypes.Structure):
        _fields_ = [(name, ctypes.c_ulonglong) for name in ("ReadOperationCount", "WriteOperationCount", "OtherOperationCount", "ReadTransferCount", "WriteTransferCount", "OtherTransferCount")]
    class Extended(ctypes.Structure):
        _fields_ = [("BasicLimitInformation", Basic), ("IoInfo", IO), ("ProcessMemoryLimit", ctypes.c_size_t), ("JobMemoryLimit", ctypes.c_size_t), ("PeakProcessMemoryUsed", ctypes.c_size_t), ("PeakJobMemoryUsed", ctypes.c_size_t)]
    kernel = ctypes.WinDLL("kernel32", use_last_error=True)
    kernel.CreateJobObjectW.argtypes = [ctypes.c_void_p, wintypes.LPCWSTR]
    kernel.CreateJobObjectW.restype = wintypes.HANDLE
    kernel.SetInformationJobObject.argtypes = [wintypes.HANDLE, ctypes.c_int, ctypes.c_void_p, wintypes.DWORD]
    kernel.CloseHandle.argtypes = [wintypes.HANDLE]
    handle = kernel.CreateJobObjectW(None, None)
    if not handle:
        raise ctypes.WinError(ctypes.get_last_error())
    info = Extended()
    info.BasicLimitInformation.LimitFlags = 0x2000  # JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE
    if not kernel.SetInformationJobObject(handle, 9, ctypes.byref(info), ctypes.sizeof(info)):
        error = ctypes.get_last_error()
        kernel.CloseHandle(handle)
        raise ctypes.WinError(error)
    return kernel, handle


class WindowsJobWorker:
    """Process and private job handles returned by one atomic Windows launch."""

    def __init__(self, kernel, job, process, pid, args):
        self.kernel, self.job, self.process, self.pid = kernel, job, process, pid
        self.args = args

    def wait(self, timeout=None):
        import _winapi
        duration = _winapi.INFINITE if timeout is None else max(0, min(0xFFFFFFFE, int(timeout * 1000)))
        if _winapi.WaitForSingleObject(self.process, duration) == _winapi.WAIT_TIMEOUT:
            raise subprocess.TimeoutExpired(self.args, timeout)
        return _winapi.GetExitCodeProcess(self.process)

    def poll(self):
        import _winapi
        if _winapi.WaitForSingleObject(self.process, 0) == _winapi.WAIT_TIMEOUT:
            return None
        return _winapi.GetExitCodeProcess(self.process)

    def end_tree(self):
        if self.job is None:
            return
        import ctypes as ct
        import time
        from ctypes import wintypes as wt

        class Accounting(ct.Structure):
            _fields_ = [(name, ct.c_longlong) for name in ("user", "kernel", "period_user", "period_kernel")] + [
                (name, wt.DWORD) for name in ("faults", "total", "active", "terminated")]

        self.kernel.TerminateJobObject.argtypes = [wt.HANDLE, wt.UINT]
        self.kernel.QueryInformationJobObject.argtypes = [wt.HANDLE, ct.c_int, ct.c_void_p, wt.DWORD, ct.c_void_p]
        try:
            # Termination is asynchronous. A venv launcher may already have exited while its actual interpreter
            # or an external tool still owns inherited log handles; wait briefly for the entire job to empty.
            self.kernel.TerminateJobObject(self.job, 1)
            deadline = time.monotonic() + 2
            info = Accounting()
            while self.kernel.QueryInformationJobObject(self.job, 1, ct.byref(info), ct.sizeof(info), None):
                if not info.active or time.monotonic() >= deadline:
                    break
                time.sleep(.015)
        finally:
            self.kernel.CloseHandle(self.job)
            self.job = None

    terminate = kill = end_tree

    def close(self):
        self.end_tree()
        if self.process is not None:
            self.kernel.CloseHandle(self.process)
            self.process = None


def start_windows_job(argv, *, cwd, log, env):
    """Create the worker inside its job before its first instruction (Windows 10 / Server 2016 and later)."""
    import _winapi
    import ctypes as ct
    import msvcrt
    from contextlib import ExitStack
    from ctypes import wintypes as wt

    class StartupInfoEx(ct.Structure):
        _fields_ = [
            ("cb", wt.DWORD), ("reserved", wt.LPWSTR), ("desktop", wt.LPWSTR), ("title", wt.LPWSTR),
            ("x", wt.DWORD), ("y", wt.DWORD), ("xsize", wt.DWORD), ("ysize", wt.DWORD),
            ("xchars", wt.DWORD), ("ychars", wt.DWORD), ("fill", wt.DWORD), ("flags", wt.DWORD),
            ("show", wt.WORD), ("reserved_size", wt.WORD), ("reserved_buffer", ct.c_void_p),
            ("stdin", wt.HANDLE), ("stdout", wt.HANDLE), ("stderr", wt.HANDLE), ("attributes", ct.c_void_p),
        ]

    class ProcessInfo(ct.Structure):
        _fields_ = [("process", wt.HANDLE), ("thread", wt.HANDLE), ("pid", wt.DWORD), ("tid", wt.DWORD)]

    kernel, job = _windows_job()
    try:
        # Keep every temporary handle and the pointer values backing the attribute list alive through CreateProcessW.
        with ExitStack() as stack:
            null = stack.enter_context(open(os.devnull, "rb"))
            current = _winapi.GetCurrentProcess()

            def duplicate(file):
                handle = _winapi.DuplicateHandle(current, msvcrt.get_osfhandle(file.fileno()), current,
                                                 0, True, _winapi.DUPLICATE_SAME_ACCESS)
                stack.callback(_winapi.CloseHandle, handle)
                return handle

            startup = StartupInfoEx()
            startup.cb = ct.sizeof(startup)
            startup.flags = subprocess.STARTF_USESTDHANDLES
            startup.stdin, startup.stdout = duplicate(null), duplicate(log)
            startup.stderr = startup.stdout
            kernel.InitializeProcThreadAttributeList.argtypes = [ct.c_void_p, wt.DWORD, wt.DWORD, ct.POINTER(ct.c_size_t)]
            kernel.UpdateProcThreadAttribute.argtypes = [ct.c_void_p, wt.DWORD, ct.c_size_t, ct.c_void_p, ct.c_size_t,
                                                          ct.c_void_p, ct.c_void_p]
            kernel.DeleteProcThreadAttributeList.argtypes = [ct.c_void_p]
            size = ct.c_size_t()
            kernel.InitializeProcThreadAttributeList(None, 2, 0, ct.byref(size))
            if not size.value:
                raise ct.WinError(ct.get_last_error())
            attrs = ct.create_string_buffer(size.value)
            if not kernel.InitializeProcThreadAttributeList(attrs, 2, 0, ct.byref(size)):
                raise ct.WinError(ct.get_last_error())
            stack.callback(kernel.DeleteProcThreadAttributeList, attrs)
            startup.attributes = ct.addressof(attrs)
            jobs = (wt.HANDLE * 1)(job)
            inherited = (wt.HANDLE * 2)(startup.stdin, startup.stdout)
            # PROC_THREAD_ATTRIBUTE_JOB_LIST and PROC_THREAD_ATTRIBUTE_HANDLE_LIST. Only stdio is inherited.
            for attribute, values in ((0x2000D, jobs), (0x20002, inherited)):
                if not kernel.UpdateProcThreadAttribute(attrs, 0, attribute, values, ct.sizeof(values), None, None):
                    raise ct.WinError(ct.get_last_error())
            kernel.CreateProcessW.argtypes = [wt.LPCWSTR, wt.LPWSTR, ct.c_void_p, ct.c_void_p, wt.BOOL,
                                              wt.DWORD, ct.c_void_p, wt.LPCWSTR, ct.POINTER(StartupInfoEx),
                                              ct.POINTER(ProcessInfo)]
            command = ct.create_unicode_buffer(subprocess.list2cmdline([str(part) for part in argv]))
            environment = ct.create_unicode_buffer("\0".join(f"{key}={env[key]}" for key in sorted(env, key=str.upper)) + "\0")
            flags = subprocess.CREATE_NO_WINDOW | subprocess.CREATE_NEW_PROCESS_GROUP | 0x80000 | 0x400
            info = ProcessInfo()
            if not kernel.CreateProcessW(str(argv[0]), command, None, None, True, flags, environment, str(cwd),
                                         ct.byref(startup), ct.byref(info)):
                raise ct.WinError(ct.get_last_error())
            kernel.CloseHandle(info.thread)
            return WindowsJobWorker(kernel, job, info.process, info.pid, argv)
    except BaseException:
        kernel.CloseHandle(job)
        raise


def process_alive(pid):
    if not pid:
        return False
    if os.name == 'nt':
        import ctypes
        from ctypes import wintypes
        kernel = ctypes.windll.kernel32
        kernel.OpenProcess.restype = wintypes.HANDLE
        handle = kernel.OpenProcess(0x1000, False, int(pid))   # PROCESS_QUERY_LIMITED_INFORMATION
        if not handle:
            return False
        try:
            code = wintypes.DWORD()
            return bool(kernel.GetExitCodeProcess(handle, ctypes.byref(code))) and code.value == 259
        finally:
            kernel.CloseHandle(handle)
    try:
        os.kill(int(pid), 0)
    except OSError:
        return False
    return True

def process_tree(root):
    """Process IDs of root and of every process it started, from one process snapshot (Windows)."""
    import ctypes
    from ctypes import wintypes
    class Entry(ctypes.Structure):
        _fields_ = [('dwSize', wintypes.DWORD), ('cntUsage', wintypes.DWORD), ('th32ProcessID', wintypes.DWORD),
                    ('th32DefaultHeapID', ctypes.c_size_t), ('th32ModuleID', wintypes.DWORD), ('cntThreads', wintypes.DWORD),
                    ('th32ParentProcessID', wintypes.DWORD), ('pcPriClassBase', wintypes.LONG), ('dwFlags', wintypes.DWORD),
                    ('szExeFile', wintypes.WCHAR * 260)]
    kernel = ctypes.windll.kernel32
    kernel.CreateToolhelp32Snapshot.restype = wintypes.HANDLE
    kernel.CreateToolhelp32Snapshot.argtypes = [wintypes.DWORD, wintypes.DWORD]
    kernel.Process32FirstW.argtypes = [wintypes.HANDLE, ctypes.c_void_p]
    kernel.Process32NextW.argtypes = [wintypes.HANDLE, ctypes.c_void_p]
    kernel.CloseHandle.argtypes = [wintypes.HANDLE]
    snapshot = kernel.CreateToolhelp32Snapshot(0x00000002, 0)   # TH32CS_SNAPPROCESS
    children = {}
    if snapshot and snapshot != wintypes.HANDLE(-1).value:
        entry = Entry()
        entry.dwSize = ctypes.sizeof(Entry)
        more = kernel.Process32FirstW(snapshot, ctypes.byref(entry))
        while more:
            children.setdefault(entry.th32ParentProcessID, []).append(entry.th32ProcessID)
            more = kernel.Process32NextW(snapshot, ctypes.byref(entry))
        kernel.CloseHandle(snapshot)
    found, stack = set(), [int(root)]
    while stack:
        pid = stack.pop()
        if pid not in found:
            found.add(pid)
            stack.extend(children.get(pid, []))
    return found

def kill_tree(pid):
    """End a process and every process it started. On Windows the tree is read before anything is ended, because the
    children of a process that has already ended cannot be found any more."""
    if not pid:
        return
    if os.name == 'nt':
        import ctypes
        from ctypes import wintypes
        kernel = ctypes.windll.kernel32
        kernel.OpenProcess.restype = wintypes.HANDLE
        kernel.OpenProcess.argtypes = [wintypes.DWORD, wintypes.BOOL, wintypes.DWORD]
        kernel.TerminateProcess.argtypes = [wintypes.HANDLE, wintypes.UINT]
        kernel.CloseHandle.argtypes = [wintypes.HANDLE]
        for victim in process_tree(int(pid)):
            handle = kernel.OpenProcess(0x0001, False, victim)   # PROCESS_TERMINATE
            if handle:
                kernel.TerminateProcess(handle, 1)
                kernel.CloseHandle(handle)
    else:
        try:
            os.killpg(os.getpgid(int(pid)), signal.SIGKILL)   # the child was started in its own session
        except OSError:
            pass

def _universal_newlines(text):
    """What subprocess.run(text=True) returns: every line ending as a newline character."""
    return text.replace('\r\n', '\n').replace('\r', '\n')


def run_bounded(argv, *, timeout, capture_output=False, stdout=None, stderr=None, text=False, encoding=None,
                errors=None, env=None, cwd=None, check=False, creationflags=None):
    """subprocess.run under the child-process rule: standard input closed, a timeout, and on timeout the whole process
    tree ended. The timeout raises subprocess.TimeoutExpired, as subprocess.run does, after the tree has ended. Output
    is read from files; the returned CompletedProcess and the CalledProcessError are those of subprocess.run."""
    if not timeout or timeout <= 0:
        raise ValueError('a child process needs a positive timeout')
    argv = [str(part) for part in argv]
    with ExitStack() as captures:
        capture_out = capture_output or stdout == subprocess.PIPE
        capture_err = capture_output or stderr == subprocess.PIPE
        out_file = captures.enter_context(tempfile.TemporaryFile(mode='w+b')) if capture_out else None
        err_file = captures.enter_context(tempfile.TemporaryFile(mode='w+b')) if capture_err else None
        out = out_file if capture_out else stdout
        if capture_err:
            err = err_file
        elif stderr == subprocess.STDOUT:
            err = out if out is not None else subprocess.STDOUT
        else:
            err = stderr
        options = {'stdin': subprocess.DEVNULL, 'stdout': out, 'stderr': err, 'env': env, 'cwd': cwd}
        if os.name == 'nt':
            options['creationflags'] = creationflags or 0
        else:
            options['start_new_session'] = True
        process = subprocess.Popen(argv, **options)
        timed_out = False
        try:
            returncode = process.wait(timeout=timeout)
        except subprocess.TimeoutExpired:
            timed_out = True
            kill_tree(process.pid)
            try:
                process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                pass
            returncode = None
        if out_file is not None:
            out_file.seek(0)
        if err_file is not None:
            err_file.seek(0)
        data_out = out_file.read() if out_file is not None else None
        data_err = err_file.read() if err_file is not None else None
        if text or encoding is not None or errors is not None:
            codec = encoding or locale.getpreferredencoding(False)
            data_out = _universal_newlines(data_out.decode(codec, errors or 'strict')) if data_out is not None else None
            data_err = _universal_newlines(data_err.decode(codec, errors or 'strict')) if data_err is not None else None
        if timed_out:
            raise subprocess.TimeoutExpired(argv, timeout, output=data_out, stderr=data_err)
        if check and returncode:
            raise subprocess.CalledProcessError(returncode, argv, output=data_out, stderr=data_err)
        return subprocess.CompletedProcess(argv, returncode, data_out, data_err)

def check_output_bounded(argv, *, timeout, **options):
    """subprocess.check_output under the child-process rule (see run_bounded)."""
    return run_bounded(argv, timeout=timeout, stdout=subprocess.PIPE, check=True, **options).stdout
