"""ORYVIA's isolated entry point: python -I isolated_entry.py <local-script.py>."""
from __future__ import annotations
import os
from pathlib import Path
import runpy
import sys

ROOT = Path(__file__).resolve().parent

def main():
    if not sys.flags.isolated:
        raise SystemExit('Use Python -I with isolated_entry.py; application imports must start in isolated mode.')
    if len(sys.argv) < 2:
        raise SystemExit('Expected an application script name.')
    target = (ROOT / sys.argv[1]).resolve()
    if target.parent != ROOT or target.suffix != '.py' or not target.is_file() or target == Path(__file__).resolve():
        raise SystemExit('Only a Python script in this application folder can be started.')
    # -I omits both the working directory and user site. Add only this app's
    # own modules and, for the Windows embedded distribution, its vendor tree.
    sys.path.insert(0, str(ROOT))
    if sys.platform == 'win32' and (ROOT / 'runtime/python/python.exe').is_file() and Path(sys.executable).resolve() == (ROOT / 'runtime/python/python.exe').resolve():
        sys.path.insert(0, str(ROOT / 'vendor'))
    # The complete native wheel code is installed locally. Acquire its Microsoft
    # dependency from the end user's machine or the original upstream wheel.
    if sys.platform == 'win32' and (ROOT / 'runtime/python/python.exe').is_file() and target.name in {'bootstrap.py', 'desktop_bridge.py', 'server.py', 'run_job.py'}:
        from windows_runtime_check import ensure_runtime
        ensure_runtime(ROOT)
    from platform_runtime import clean_environment
    cleaned = clean_environment(ROOT)
    os.environ.clear()
    os.environ.update(cleaned)
    os.environ['ORYVIA_ISOLATED_ENTRY'] = '1'
    sys.argv = [str(target), *sys.argv[2:]]
    runpy.run_path(str(target), run_name='__main__')

if __name__ == '__main__':
    main()
