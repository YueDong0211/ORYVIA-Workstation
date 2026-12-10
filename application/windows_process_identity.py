"""Read the identity of a local Windows process through one query-only handle."""
import ctypes
from ctypes import wintypes


class UnicodeString(ctypes.Structure):
    _fields_ = [("length", wintypes.USHORT), ("maximum_length", wintypes.USHORT),
                ("buffer", ctypes.c_void_p)]


class ProcessBasicInformation(ctypes.Structure):
    _fields_ = [("exit_status", wintypes.LONG), ("peb", ctypes.c_void_p),
                ("affinity", ctypes.c_size_t), ("base_priority", wintypes.LONG),
                ("pid", ctypes.c_size_t), ("parent_pid", ctypes.c_size_t)]


def signatures(lib, name, args, result):
    fn = getattr(lib, name)
    fn.argtypes = args
    fn.restype = result
    return fn


def process_identity(pid):
    """Report exact command-line arguments, creation FILETIME and parent PID.

    An exited/missing process returns None. A denied or incomplete identity
    raises OSError so a live process is never treated as verified or stopped.
    """
    if not 0 < pid <= 0xffffffff:
        return None
    kernel = ctypes.WinDLL("kernel32", use_last_error=True)
    native = ctypes.WinDLL("ntdll")
    shell = ctypes.WinDLL("shell32", use_last_error=True)
    ptr = ctypes.c_void_p
    dword = wintypes.DWORD
    open_process = signatures(kernel, "OpenProcess", [dword, wintypes.BOOL, dword], wintypes.HANDLE)
    close = signatures(kernel, "CloseHandle", [wintypes.HANDLE], wintypes.BOOL)
    wait = signatures(kernel, "WaitForSingleObject", [wintypes.HANDLE, dword], dword)
    get_times = signatures(kernel, "GetProcessTimes", [wintypes.HANDLE] + [ctypes.POINTER(wintypes.FILETIME)] * 4, wintypes.BOOL)
    query = signatures(native, "NtQueryInformationProcess",
                       [wintypes.HANDLE, dword, ptr, dword, ctypes.POINTER(dword)], wintypes.LONG)
    argv_for = signatures(shell, "CommandLineToArgvW", [wintypes.LPCWSTR, ctypes.POINTER(ctypes.c_int)],
                          ctypes.POINTER(wintypes.LPWSTR))
    free = signatures(kernel, "LocalFree", [ptr], ptr)
    # PROCESS_QUERY_LIMITED_INFORMATION | SYNCHRONIZE; no read/write access to the target address space.
    handle = open_process(0x00101000, False, pid)
    if not handle:
        error = ctypes.get_last_error()
        if error == 87:  # ERROR_INVALID_PARAMETER: this PID no longer exists
            return None
        raise ctypes.WinError(error)
    try:
        if wait(handle, 0) == 0:
            return None
        times = [wintypes.FILETIME() for _ in range(4)]
        if not get_times(handle, *(ctypes.byref(t) for t in times)):
            raise ctypes.WinError(ctypes.get_last_error())
        created = (times[0].dwHighDateTime << 32) | times[0].dwLowDateTime
        basic = ProcessBasicInformation()
        amount = dword()
        status = query(handle, 0, ctypes.byref(basic), ctypes.sizeof(basic), ctypes.byref(amount))
        if status & 0xffffffff == 0xc000010a and wait(handle, 5000) == 0:
            return None
        if status != 0 or basic.pid != pid:
            raise OSError(f"Cannot verify the Windows process identity (NTSTATUS 0x{status & 0xffffffff:08x})")
        # ProcessCommandLineInformation (60) returns a local UNICODE_STRING
        # including its data. A Windows command line fits 32,767 UTF-16 code units.
        buf = ctypes.create_string_buffer(65536 + ctypes.sizeof(UnicodeString))
        status = query(handle, 60, buf, ctypes.sizeof(buf), ctypes.byref(amount))
        if status != 0:
            if wait(handle, 5000 if status & 0xffffffff == 0xc000010a else 0) == 0:
                return None
            raise OSError(f"Cannot verify the Windows process command line (NTSTATUS 0x{status & 0xffffffff:08x})")
        value = UnicodeString.from_buffer(buf)
        start = ctypes.addressof(buf)
        if (not value.buffer or not value.length or value.length % 2 or value.length > value.maximum_length
                or value.buffer < start + ctypes.sizeof(UnicodeString)
                or value.buffer + value.length > start + min(amount.value, ctypes.sizeof(buf))):
            raise OSError("Windows returned an incomplete process command line")
        command = ctypes.wstring_at(value.buffer, value.length // 2)
        count = ctypes.c_int()
        args = argv_for(command, ctypes.byref(count))
        if not args:
            raise ctypes.WinError(ctypes.get_last_error())
        try:
            argv = [args[i] for i in range(count.value)]
        finally:
            free(ctypes.cast(args, ptr))
        if wait(handle, 0) == 0:
            return None
        from datetime import datetime, timedelta, timezone
        legacy = datetime(1601, 1, 1, tzinfo=timezone.utc) + timedelta(microseconds=created // 10)
        image_buffer = ctypes.create_unicode_buffer(32768)
        image_size = dword(len(image_buffer))
        get_image = signatures(kernel, "QueryFullProcessImageNameW",
                               [wintypes.HANDLE, dword, wintypes.LPWSTR, ctypes.POINTER(dword)], wintypes.BOOL)
        if not get_image(handle, 0, image_buffer, ctypes.byref(image_size)):
            raise ctypes.WinError(ctypes.get_last_error())
        return {"pid": pid, "parent_pid": basic.parent_pid, "argv": argv, "created": f"filetime:{created}",
                "legacy_created": legacy.strftime("%Y-%m-%dT%H:%M:%S.%f0Z"), "image": image_buffer.value}
    finally:
        close(handle)

def release_started_job(child):
    """Keep the healthy server running after the startup controller exits."""
    class BasicLimits(ctypes.Structure):
        _fields_ = [("process_time", ctypes.c_longlong), ("job_time", ctypes.c_longlong), ("flags", wintypes.DWORD),
                    ("minimum_working_set", ctypes.c_size_t), ("maximum_working_set", ctypes.c_size_t),
                    ("active_process_limit", wintypes.DWORD), ("affinity", ctypes.c_size_t),
                    ("priority", wintypes.DWORD), ("scheduling", wintypes.DWORD)]

    class ExtendedLimits(ctypes.Structure):
        _fields_ = [("basic", BasicLimits), ("io_counters", ctypes.c_ulonglong * 6),
                    ("memory_limits", ctypes.c_size_t * 4)]

    info = ExtendedLimits()
    used = wintypes.DWORD()
    query = signatures(child.kernel, "QueryInformationJobObject",
                       [wintypes.HANDLE, ctypes.c_int, ctypes.c_void_p, wintypes.DWORD, ctypes.POINTER(wintypes.DWORD)],
                       wintypes.BOOL)
    if not query(child.job, 9, ctypes.byref(info), ctypes.sizeof(info), ctypes.byref(used)):
        raise ctypes.WinError(ctypes.get_last_error())
    if used.value != ctypes.sizeof(info):
        raise OSError("Unexpected Windows job limit information")
    info.basic.flags &= ~0x2000
    if not child.kernel.SetInformationJobObject(child.job, 9, ctypes.byref(info), ctypes.sizeof(info)):
        raise ctypes.WinError(ctypes.get_last_error())
    child.kernel.CloseHandle(child.job)
    child.job = None

def pinned_process(pid):
    """Hold the process object so Windows cannot reuse its PID during verified shutdown."""
    from contextlib import contextmanager

    @contextmanager
    def hold():
        kernel = ctypes.WinDLL("kernel32", use_last_error=True)
        open_process = signatures(kernel, "OpenProcess", [wintypes.DWORD, wintypes.BOOL, wintypes.DWORD], wintypes.HANDLE)
        close = signatures(kernel, "CloseHandle", [wintypes.HANDLE], wintypes.BOOL)
        if not isinstance(pid, int) or not 0 < pid <= 0xffffffff:
            raise ValueError("Invalid recorded Windows process identifier")
        handle = open_process(0x00101000, False, pid)
        if not handle:
            error = ctypes.get_last_error()
            if error == 87:
                yield False
                return
            raise ctypes.WinError(error)
        wait = signatures(kernel, "WaitForSingleObject", [wintypes.HANDLE, wintypes.DWORD], wintypes.DWORD)
        def exited(timeout_ms=0):
            status = wait(handle, timeout_ms)
            if status == 0:
                return True
            if status == 258:  # WAIT_TIMEOUT
                return False
            raise ctypes.WinError(ctypes.get_last_error())
        try:
            yield exited
        finally:
            close(handle)
    return hold()


