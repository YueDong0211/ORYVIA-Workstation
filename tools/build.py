"""Build the portable Windows workstation from this release's source and pinned dependencies."""
from __future__ import annotations

import argparse
import concurrent.futures
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import urllib.request
import zipfile

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "application"
LOCK = json.loads((ROOT / "packaging/windows-runtime.lock.json").read_bytes())
MODULES = json.loads((ROOT / "packaging/native-modules.json").read_bytes())
LOCAL_DLL = "msvcp140-a4c2229bdc2a2a630acdc095b4d86008.dll"
VERSION = "2026.12.10.8"


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def acquire(spec, cache, offline):
    target = cache / spec["filename"]
    if not target.is_file():
        if offline:
            raise FileNotFoundError(f"Add {target.name} to the offline cache")
        with tempfile.NamedTemporaryFile(dir=cache, delete=False) as file:
            staging = Path(file.name)
        try:
            urllib.request.urlretrieve(spec["url"], staging)
            if digest(staging) != spec["sha256"]:
                raise ValueError(f"Download hash mismatch for {target.name}")
            staging.replace(target)
        finally:
            staging.unlink(missing_ok=True)
    if digest(target) != spec["sha256"]:
        raise ValueError(f"Invalid cached file {target.name}")
    return target


def copy_installed_runtime(old, app):
    old = old.resolve()
    if (old / "ORYVIA_Workstation_App").is_dir():
        old /= "ORYVIA_Workstation_App"
    for folder in ("runtime/python", "vendor"):
        shutil.copytree(old / folder, app / folder,
                        ignore=shutil.ignore_patterns(LOCAL_DLL, "__pycache__", "*.pyc"))


def install_runtime(app, cache, offline):
    py = app / "runtime/python"
    with zipfile.ZipFile(acquire(LOCK["python"], cache, offline)) as archive:
        archive.extractall(py)
    (py / "python312._pth").write_text("python312.zip\n.\n../../.\n../../vendor\nimport site\n")
    dst = app / "vendor"
    for spec in LOCK["wheels"]:
        with zipfile.ZipFile(acquire(spec, cache, offline)) as archive:
            for info in archive.infolist():
                parts = Path(info.filename).parts
                if not parts or ".." in parts or Path(info.filename).is_absolute():
                    raise ValueError(f"Invalid archive member {info.filename}")
                if info.is_dir() or parts[-1] == LOCAL_DLL:
                    continue
                if parts[0].endswith(".data") and len(parts) >= 3:
                    if parts[1] in ("platlib", "purelib", "data"):
                        parts = parts[2:]
                    elif parts[1] in ("scripts", "headers"):
                        continue
                    else:
                        raise ValueError(f"Unexpected wheel install scheme: {info.filename}")
                target = dst.joinpath(*parts)
                target.parent.mkdir(parents=True, exist_ok=True)
                with archive.open(info) as inp, target.open("wb") as out:
                    shutil.copyfileobj(inp, out)


def native_modules(app, headers, gcc, jobs):
    gcc = str(gcc.resolve())
    headers = headers.resolve()
    env = dict(os.environ)
    env["PATH"] = str(Path(gcc).parent) + os.pathsep + env["PATH"]
    library = app / "runtime/python/python312.dll"
    cython_version = subprocess.check_output(
        [sys.executable, "-c", "import Cython;print(Cython.__version__)"], env=env, text=True).strip()
    if cython_version != "3.1.3":
        raise RuntimeError("The release native build uses Cython 3.1.3")
    with tempfile.TemporaryDirectory(prefix="oryvia-build-") as scratch:
        def compile_one(name):
            rel = Path(name)
            generated = (Path(scratch) / rel).with_suffix(".c")
            generated.parent.mkdir(parents=True, exist_ok=True)
            out = (app / rel).with_suffix(".pyd")
            subprocess.run([sys.executable, "-B", "-m", "cython", "-3",
                "-X", "annotation_typing=False", "-X", "binding=True", "-X", "emit_code_comments=False",
                "--module-name", ".".join(rel.with_suffix("").parts), "-o", str(generated), name],
                cwd=APP, env=env, check=True, stdout=subprocess.DEVNULL)
            subprocess.run([gcc, "-shared", "-O1", "-s", "-w", "-I", str(headers), str(generated),
                            str(library), "-o", str(out)], cwd=APP, env=env, check=True)
            (app / rel).unlink()
        with concurrent.futures.ThreadPoolExecutor(jobs) as pool:
            for count, _ in enumerate(pool.map(compile_one, MODULES), 1):
                if count % 25 == 0:
                    print(f"Compiled {count}/{len(MODULES)} extensions", flush=True)
    shutil.copytree(ROOT / "packaging/entrypoints", app, dirs_exist_ok=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True, help="New or empty destination")
    parser.add_argument("--mode", choices=["source","native"], default="source")
    parser.add_argument("--cache", type=Path, default=Path.home()/".cache/oryvia/build")
    parser.add_argument("--offline", action="store_true")
    parser.add_argument("--runtime-from", type=Path, help="Use the runtime/vendor folders of an existing trusted installation")
    parser.add_argument("--headers", type=Path, help="CPython 3.12.10 include directory")
    parser.add_argument("--gcc", type=Path, help="Rtools45 gcc.exe")
    parser.add_argument("--jobs", type=int, default=min(8, os.cpu_count() or 1))
    parser.add_argument("--sdk", type=Path, help="Optional cached WebView2 1.0.4314.35 nupkg")
    parser.add_argument("--iscc", type=Path, help="Optional Inno Setup 7 compiler")
    args = parser.parse_args()
    output = args.output.resolve()
    if output.exists() and any(output.iterdir()):
        parser.error("--output must be new or empty")
    if args.mode == "native" and not (args.headers and args.gcc):
        parser.error("native mode requires --headers and --gcc")
    if args.offline and not args.sdk:
        parser.error("offline desktop build requires --sdk")
    if args.jobs < 1:
        parser.error("--jobs must be positive")
    args.cache.mkdir(exist_ok=True, parents=True)
    app = output / "ORYVIA_Workstation_App"
    shutil.copytree(APP, app, ignore=shutil.ignore_patterns("__pycache__", "*.pyc", "binary-terms.txt"))
    shutil.copytree(ROOT / "packaging/root", output, dirs_exist_ok=True)
    maintenance = ROOT / "desktop/windows/maintenance"
    for name in ("Manage-ORYVIA-Workstation.ps1", "Manage-ORYVIA-Workstation.cmd",
                 "Clear-ORYVIA-Cache.cmd", "Uninstall-ORYVIA-Workstation.cmd"):
        shutil.copy2(maintenance / name, output / name)
    if args.runtime_from:
        copy_installed_runtime(args.runtime_from, app)
    else:
        install_runtime(app, args.cache, args.offline)
    if args.mode == "native":
        native_modules(app, args.headers, args.gcc, args.jobs)
    else:
        bootstrap = app / "bootstrap.py"
        checks = bootstrap.read_text(encoding="utf-8-sig")
        for module in ("platform_runtime", "mash_bridge"):
            marker = f"'{module}.pyd'"
            if checks.count(marker) != 1:
                raise ValueError(f"Unexpected startup preflight for {module}")
            checks = checks.replace(marker, f"'{module}.py'")
        bootstrap.write_text(checks, encoding="utf-8")
        for launcher in (ROOT / "packaging/entrypoints").rglob("*.py"):
            path = app / launcher.relative_to(ROOT / "packaging/entrypoints")
            with path.open("a", encoding="utf-8") as file:
                file.write('\nif __name__ == "__main__":\n    _oryvia_public_main()\n')
    shell = ["powershell.exe", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File",
             str(ROOT / "desktop/windows/build.ps1"), "-OutputDirectory", str(output)]
    if args.sdk:
        shell.extend(["-SdkPackage", str(args.sdk.resolve())])
    subprocess.run(shell, check=True)
    if any(output.rglob(LOCAL_DLL)) or (app / "oryvia_r_native.dll").exists():
        raise RuntimeError("An external-only dependency was included")
    if args.iscc:
        dest = output.parent / (output.name + "-installer")
        subprocess.run([str(args.iscc.resolve()), "/Q", f"/DPayloadPath={output}", f"/DOutputPath={dest}",
                        f"/DPackageVersion={VERSION}", "/DLiteSetup=1",
                        str(ROOT / "desktop/windows/workstation_public.iss")], check=True)
    print(f"Built {args.mode} workstation in {output}")


if __name__ == "__main__":
    main()
