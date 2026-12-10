"""Ensure this workstation's Windows numerical libraries can be loaded."""
from pathlib import Path
import hashlib
import os
import subprocess

DLL = "msvcp140-a4c2229bdc2a2a630acdc095b4d86008.dll"
SHA256 = "a4c2229bdc2a2a630acdc095b4d86008e5c3e3bc7773174354f3da4f5beb9cde"


def ensure_runtime(root):
    paths = [root / "vendor" / folder / DLL for folder in ("numpy.libs", "pandas.libs")]
    if all(p.is_file() and p.stat().st_size == 575056 and hashlib.sha256(p.read_bytes()).hexdigest() == SHA256 for p in paths):
        return
    powershell = Path(os.environ["SystemRoot"]) / "System32/WindowsPowerShell/v1.0/powershell.exe"
    result = subprocess.run([str(powershell), "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass",
        "-File", str(root / "windows_wheel_runtime.ps1"), "-Mode", "Repair", "-AppDirectory", str(root)],
        text=True, errors="replace", capture_output=True, timeout=160, creationflags=subprocess.CREATE_NO_WINDOW)
    if result.returncode:
        raise RuntimeError(result.stderr.strip() or "Use repair_runtime.cmd to restore the missing Windows numerical runtime.")
