"""Exercise the installed Windows desktop host against a disposable real workstation queue."""
from __future__ import annotations

import argparse
import contextlib
import ctypes
import hashlib
import http.server
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import time
import threading
import traceback
import urllib.request
from ctypes import wintypes

user = ctypes.WinDLL("user32", use_last_error=True)
callback = ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)
for method in ["GetWindowThreadProcessId", "GetWindowTextW", "IsWindowVisible", "PostMessageW"]:
    getattr(user, method).argtypes = {
        "GetWindowThreadProcessId": [wintypes.HWND, ctypes.POINTER(wintypes.DWORD)],
        "GetWindowTextW": [wintypes.HWND, wintypes.LPWSTR, ctypes.c_int],
        "IsWindowVisible": [wintypes.HWND],
        "PostMessageW": [wintypes.HWND, wintypes.UINT, wintypes.WPARAM, wintypes.LPARAM],
    }[method]
user.EnumChildWindows.argtypes = [wintypes.HWND, callback, wintypes.LPARAM]
user.EnumWindows.argtypes = [callback, wintypes.LPARAM]

def wait(get, timeout=45):
    end = time.monotonic() + timeout
    while time.monotonic() < end:
        try:
            value = get()
            if value:
                return value
        except (ValueError, OSError):
            pass
        time.sleep(.12)
    raise TimeoutError("The expected desktop or job state did not arrive.")

def window(pid, title, parent=None):
    found = []
    @callback
    def collect(hwnd, data):
        process = wintypes.DWORD()
        user.GetWindowThreadProcessId(hwnd, ctypes.byref(process))
        text = ctypes.create_unicode_buffer(256)
        user.GetWindowTextW(hwnd, text, len(text))
        if process.value == pid and user.IsWindowVisible(hwnd) and text.value == title:
            found.append(hwnd)
        return True
    if parent is None:
        user.EnumWindows(collect, 0)
    else:
        user.EnumChildWindows(parent, collect, 0)
    return found[0] if found else None

def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))

def primary_window(pid):
    return window(pid, "ORYVIA 工作站") or window(pid, "ORYVIA Workstation")

def check_local_startup(installed, receipt):
    """Run the release host with a fresh profile and isolated local HTTP faults."""
    data = {"desktop_sha256": hashlib.sha256((installed / "ORYVIA.Workstation.exe").read_bytes()).hexdigest(),
            "transport": "http", "profile": "fresh", "cases": {}}
    workspace = Path(tempfile.mkdtemp(prefix="oryvia-offline-startup-")).resolve()
    try:
        shutil.copyfile(installed / "ORYVIA.Workstation.exe", workspace / "ORYVIA.Workstation.exe")
        shutil.copytree(installed / "ORYVIA_Desktop", workspace / "ORYVIA_Desktop")
        (workspace / "ORYVIA_Desktop/backend.txt").write_text("fixture", encoding="utf8")
        fixture = workspace / "fixture"
        fixture.mkdir()
        (fixture / "bootstrap.py").touch()
        ident = {"application": "ORYVIA", "project_id": hashlib.sha256(str(fixture).lower().encode()).hexdigest(),
                 "pid": os.getpid(), "instance_id": "a" * 32}
        home_responses = []
        health_status = 200
        health_misses = []
        requested = []
        shell = (b'<!doctype html><main id="app">Local fixture</main><button id="openNavigator">Tools</button>'
                 b'<script>window.chrome.webview.postMessage({type:"oryvia-ready"})</script>')
        class Fixture(http.server.BaseHTTPRequestHandler):
            def log_message(self, *args):
                pass

            def do_GET(self):
                path = self.path.partition("?")[0]
                code, content, mime = 200, b"{}", "application/json"
                if path == "/api/identity":
                    code, content = health_status, json.dumps(ident).encode()
                    if code != 200:
                        health_misses.append(code)
                elif path == "/":
                    code = home_responses.pop(0) if home_responses else 200
                    requested.append(code)
                    mime, content = "text/html", shell if code == 200 else b"Local service response"
                self.send_response(code)
                self.send_header("Content-Type", mime)
                self.send_header("Content-Length", str(len(content)))
                self.send_header("Cache-Control", "no-store")
                self.end_headers()
                self.wfile.write(content)

        with http.server.ThreadingHTTPServer(("127.0.0.1", 0), Fixture) as service, contextlib.ExitStack() as cleanup:
            worker = threading.Thread(target=service.serve_forever, daemon=True)
            worker.start()
            cleanup.callback(worker.join)
            cleanup.callback(service.shutdown)
            local = "http://127.0.0.1:%d/" % service.server_port
            (fixture / "connection.json").write_text(json.dumps({"identity": ident, "url": local, "pid": os.getpid()}), encoding="utf8")
            for case, responses, expected in (("transient", [503, 502, 200], "ready"), ("permanent", [404], "navigation_error"),
                                               ("exhausted", [503] * 5, "navigation_error"), ("missing_renderer", [], "browser_fallback")):
                profile = workspace / ("profile-" + case)
                session = profile / "session.json"
                requested.clear()
                home_responses[:] = responses
                settings = {**os.environ, "WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS":
                            '--proxy-server="http://127.0.0.1:9" --host-resolver-rules="MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"'}
                if case == "missing_renderer":
                    settings["WEBVIEW2_BROWSER_EXECUTABLE_FOLDER"] = str(workspace / "missing-webview-runtime")
                app = subprocess.Popen([str(workspace / "ORYVIA.Workstation.exe"), "--transport", "http", "--profile-root", str(profile)],
                                       cwd=workspace, env=settings)
                try:
                    state = wait(lambda: (s if (s := read(session))["status"] in
                                          ("ready", "navigation_error", "shell_error", "startup_error", "browser_fallback") else None))
                    main_window = wait(lambda: primary_window(app.pid))
                    thread_id = user.GetWindowThreadProcessId(main_window, None)
                    desktop = desktop_name(user, user.GetThreadDesktop(thread_id))
                    assert desktop == current_desktop
                    row = {"expected": expected, "observed": state["status"], "home_responses": list(requested),
                           "desktop": desktop, "pid": app.pid,
                           "notice": state.get("error")}
                    data["cases"][case] = row
                    if case == "missing_renderer":
                        row["browser_action_available"] = bool(window(app.pid, "Open in browser", main_window)
                                                               or window(app.pid, "在浏览器中打开", main_window))
                        opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
                        with opener.open(local, timeout=3) as reply:
                            row["local_home_available"] = reply.status == 200 and b'openNavigator' in reply.read()
                    if case == "transient" and state["status"] == "ready":
                        health_status = 503
                        wait(lambda: len(health_misses) >= 4, timeout=30)
                        row["ready_while_busy"] = read(session)["status"] == "ready"
                        health_status = 200
                        wait(lambda: "local service answered again" in (profile / "stamps.txt").read_text(encoding="utf-8-sig"))
                        row["recovered_without_restarting"] = read(session)["server_pid"] == os.getpid()
                    row["passed"] = (row["observed"] == expected and row["home_responses"] == responses
                                     and row.get("ready_while_busy", True) and row.get("recovered_without_restarting", True)
                                     and row.get("browser_action_available", True) and row.get("local_home_available", True))
                finally:
                    if case not in data["cases"]:
                        data["cases"][case] = {"expected": expected, "home_responses": list(requested),
                                               "session": read(session) if session.is_file() else None,
                                               "stamps": (profile / "stamps.txt").read_text(encoding="utf-8-sig").splitlines()
                                               if (profile / "stamps.txt").is_file() else [], "passed": False}
                    main = primary_window(app.pid)
                    if main:
                        user.PostMessageW(main, 0x10, 0, 0)
                    try:
                        app.wait(timeout=6)
                    except subprocess.TimeoutExpired:
                        app.terminate()
                        app.wait(timeout=4)
    finally:
        for attempt in range(50):
            try:
                shutil.rmtree(workspace)
                break
            except PermissionError:
                time.sleep(.2)
        data["temporary_files_removed"] = not workspace.exists()
        receipt.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
    assert data["temporary_files_removed"] and all(r["passed"] for r in data["cases"].values()), data
    print(json.dumps(data, ensure_ascii=False))

def check(installed, receipt):
    source = installed / (installed / "ORYVIA_Desktop/backend.txt").read_text(encoding="utf-8-sig").strip()
    scratch = Path(tempfile.mkdtemp(prefix="oryvia-desktop-acceptance-")).resolve()
    tag = hashlib.sha256(str(scratch).lower().encode("utf8")).hexdigest()[:16]
    profile = Path(os.environ["LOCALAPPDATA"]) / "ORYVIA/Desktop" / tag
    if profile.exists():
        raise RuntimeError("Acceptance profile unexpectedly exists.")
    session = profile / "session.json"
    server = app = None
    try:
        copy = scratch / "fixture"
        copy.mkdir()
        # All writes of the real server and analysis modules stay under this directory.
        for p in source.glob("*.py"):
            shutil.copyfile(p, copy / p.name)
        # The shared computational core is a package, not a top-level module.
        shutil.copytree(source / "oryvia_core", copy / "oryvia_core", ignore=shutil.ignore_patterns("__pycache__"))
        for name in ["CITATION.cff", "module_catalog.json", "exploration_catalog.json", "historical_methods_catalog.json", "runtime_r.lock.json", "runtime_bayesian.lock.json"]:
            shutil.copyfile(source / name, copy / name)
        (copy / "examples").mkdir()
        shutil.copyfile(source / "examples/robust_loss.json", copy / "examples/robust_loss.json")
        (copy / "static").mkdir()
        (copy / "static/index.html").write_text("""<!doctype html>
<html class="oryvia-boot"><title>ORYVIA isolated</title>
<main id="app">isolated application</main><button id="openNavigator">Tools</button>
<script>
async function releasePaint() {
    const response = await fetch("/desktop-test-paint");
    if ((await response.json()).ready) {
        document.documentElement.classList.remove("oryvia-boot");
    } else {
        setTimeout(releasePaint, 60);
    }
}
async function reportRoute() {
    const route = location.hash.slice(1) || "empty";
    await fetch("/desktop-test-route/" + encodeURIComponent(route));
    if (route === "home" && !sessionStorage.getItem("visited-module")) {
        sessionStorage.setItem("visited-module", "1");
        location.hash = "genomic";
    }
}
addEventListener("hashchange", reportRoute);
reportRoute();
releasePaint();
</script>""", encoding="utf8")
        release_paint = copy / "release-paint"
        release_paint.touch()
        (copy / "START_SOURCE.ps1").write_text("exit 17\n",encoding="ascii")
        shutil.copyfile(installed / "ORYVIA.Workstation.exe", scratch / "ORYVIA.Workstation.exe")
        shutil.copytree(installed / "ORYVIA_Desktop", scratch / "ORYVIA_Desktop")
        (scratch / "ORYVIA_Desktop/backend.txt").write_text("fixture", encoding="utf-8")
        app = subprocess.Popen([str(scratch / "ORYVIA.Workstation.exe")], cwd=scratch)
        wait(lambda: read(session)["status"] == "startup_error")
        main = wait(lambda: primary_window(app.pid))
        retry = wait(lambda: window(app.pid, "重试", main) or window(app.pid, "Retry", main))
        assert window(app.pid, "查看启动记录", main) or window(app.pid, "View log", main)
        first_failure = read(session)["updated_utc"]
        assert user.PostMessageW(retry, 0x00F5, 0, 0)
        wait(lambda: (state := read(session))["status"] == "startup_error"
             and state["updated_utc"] != first_failure)
        # Hold the production queue in this fixture until the UI closes, so the timing
        # of a fast scientific example cannot make this lifecycle test nondeterministic.
        runner = copy / "queue_fixture.py"
        runner.write_text("""import os, sys, time
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import server

original_get = server.Handler.do_GET
def observe_route(self):
    if self.path == "/desktop-test-paint":
        return self.send({"ready": Path("release-paint").exists()})
    if self.path.startswith("/desktop-test-route/"):
        with Path("routes.txt").open("a", encoding="utf8") as output:
            print(self.path.split("/")[-1], file=output)
        return self.send({"ok": True})
    return original_get(self)

def gate():
    while not Path("release-queue").exists():
        time.sleep(.05)

server.Handler.do_GET = observe_route
Path("fixture-pid").write_text(str(os.getpid()), encoding="ascii")
server.POOL.submit(gate)
server.main()
""", encoding="utf8")
        env=dict(os.environ, PYTHONDONTWRITEBYTECODE="1", OPENBLAS_NUM_THREADS="1", MKL_NUM_THREADS="1", OMP_NUM_THREADS="1")
        def start_server():
            (copy / "fixture-pid").unlink(missing_ok=True)
            with (scratch / "server.log").open("a", encoding="utf8") as log:
                return subprocess.Popen([sys.executable, "-B", "-X", "utf8", str(runner), "--port", "0"],
                                        cwd=copy, env=env, stdout=log, stderr=log, creationflags=subprocess.CREATE_NO_WINDOW)

        server = start_server()
        def connection():
            if server.poll() is not None:
                raise RuntimeError((scratch/"server.log").read_text(encoding="utf8",errors="replace")[-2800:])
            record = read(copy / "connection.json")
            actual_pid = int((copy / "fixture-pid").read_text(encoding="ascii"))
            return record if record["pid"] == actual_pid else None
        con = wait(connection)
        def api(path, body=None):
            rq=urllib.request.Request(con["url"]+path)
            if body is not None:
                rq.add_header("Content-Type","application/json")
                rq.add_header("X-Workstation-Token", api("/api/bootstrap")["token"])
                rq.data=json.dumps(body,allow_nan=False).encode("utf8")
            with urllib.request.urlopen(rq,timeout=12) as f:
                return json.load(f)
        def activate():
            secondary = subprocess.run([str(scratch / "ORYVIA.Workstation.exe")], cwd=scratch, timeout=8)
            assert secondary.returncode == 0

        def routes():
            return (copy / "routes.txt").read_text(encoding="utf8").splitlines()

        # Reopening the failed window must reconnect and load home in that window.
        activate()
        wait(lambda: read(session)["status"]=="ready")
        assert read(session)["workstation_shell_loaded"]
        wait(lambda: routes() == ["home", "genomic"])
        activate()
        wait(lambda: routes() == ["home", "genomic", "home"])
        wait(lambda: read(session)["activation_messages"] >= 2)
        assert read(session)["pid"]==app.pid
        req=api("/api/method-library-example/robust_loss")
        req.setdefault("config",{})["independent_units_confirmed"]=True
        job=api("/api/method-library-run",req)
        before=api(job["status_url"])["status"]
        assert before=="queued"
        assert user.PostMessageW(main,0x10,0,0)
        assert app.wait(timeout=10)==0 and server.poll() is None
        assert api("/api/identity")["pid"]==con["pid"]
        (copy/"release-queue").touch()
        terminal=wait(lambda: (s if (s:=api(job["status_url"]))["status"] not in {"queued","running"} else None))
        assert terminal["status"]=="complete",terminal
        result=api(job["result_url"])
        assert result["method_id"]=="robust_loss",result.keys()
        relaunch=subprocess.Popen([str(scratch/"ORYVIA.Workstation.exe")],cwd=scratch)
        app=relaunch
        wait(lambda: read(session).get("status")=="ready" and read(session).get("pid")==app.pid)
        assert read(session)["server_pid"]==con["pid"]
        main=wait(lambda:primary_window(app.pid))
        # The existing view still displays a successful document. A second launch must
        # detect that this fixture's backend was lost and expose its failed cold start.
        server.terminate()
        server.wait(timeout=8)
        activate()
        wait(lambda: read(session)["status"] == "startup_error" and read(session)["pid"] == app.pid)
        assert window(app.pid, "重试", main) or window(app.pid, "Retry", main)
        # A working cold-start request now provisions a fresh fixture server. The test
        # retains its process handle and never touches the installed service or its port.
        (copy / "START_SOURCE.ps1").write_text("""
[IO.File]::WriteAllText((Join-Path $PSScriptRoot 'start-requested'), '1')
$deadline = [DateTime]::UtcNow.AddSeconds(30)
while ([DateTime]::UtcNow -lt $deadline) {
    if (Test-Path -LiteralPath (Join-Path $PSScriptRoot 'backend-ready')) { exit 0 }
    Start-Sleep -Milliseconds 100
}
exit 17
""", encoding="ascii")
        previous_pid = con["pid"]
        previous_routes = len(routes())
        release_paint.unlink()
        activate()
        wait(lambda: (copy / "start-requested").exists())
        wait(lambda: window(app.pid, "正在启动本机分析服务…", main) or
             window(app.pid, "Starting the local analysis service…", main))
        assert not (window(app.pid, "重试", main) or window(app.pid, "Retry", main))
        server = start_server()
        con = wait(connection)
        assert con["pid"] != previous_pid
        (copy / "backend-ready").touch()
        wait(lambda: routes()[previous_routes:][:1] == ["home"])
        assert read(session)["status"] == "connecting", "The native startup screen must cover the unfinished home page."
        wait(lambda: window(app.pid, "Waiting for the page…", main) or window(app.pid, "正在等待页面就绪…", main))
        release_paint.touch()
        wait(lambda: (state := read(session))["status"] == "ready" and state["server_pid"] == con["pid"])
        assert not (window(app.pid, "Opening the workspace…", main) or window(app.pid, "正在打开工作区…", main))
        assert user.PostMessageW(main,0x10,0,0)
        assert app.wait(timeout=10)==0
        data={"scope":"Installed native executable, separate WebView2 profile and production HTTP/analysis code in a disposable folder",
              "status":"PASS","native_window":True,"retry_after_startup_failure":True,"native_buttons":["重试","查看启动记录"],
              "duplicate_focus_without_new_primary":True,"job_method":result["method_id"],"before_closing":before,"after_closing":terminal["status"],
              "duplicate_recovered_failed_window":True,"observed_routes":["home","genomic","home"],
               "duplicate_detected_lost_backend":True,"cold_restart_opened_home_on_new_backend":True,
               "startup_screen_visible_until_home_ready":True,
              "tested_executable_sha256":hashlib.sha256((scratch / "ORYVIA.Workstation.exe").read_bytes()).hexdigest(),
              "same_live_backend_after_reopening":True}
    except Exception as error:
        detail = {"session": read(session) if session.exists() else None}
        for key, path in (("timeline", profile / "stamps.txt"), ("server", scratch / "server.log"), ("routes", copy / "routes.txt")):
            if path.is_file():
                detail[key] = path.read_text(encoding="utf-8-sig",errors="replace").splitlines()[-24:]
        raise RuntimeError(json.dumps(detail,ensure_ascii=False)) from error
    finally:
        if app and app.poll() is None:
            w=primary_window(app.pid)
            if w:user.PostMessageW(w,0x10,0,0)
            try:app.wait(4)
            except subprocess.TimeoutExpired:app.terminate();app.wait(4)
        if server and server.poll() is None:
            server.terminate();server.wait(8)
        assert scratch.parent==Path(tempfile.gettempdir()).resolve() and scratch.name.startswith("oryvia-desktop-acceptance-")
        assert profile.parent==Path(os.environ["LOCALAPPDATA"])/"ORYVIA/Desktop" and profile.name==tag
        for path in [scratch,profile]:
            for attempt in range(30):
                if not path.exists():break
                try:shutil.rmtree(path)
                except OSError:time.sleep(.25)
    data.update(temporary_inputs_removed=not scratch.exists(), temporary_profile_removed=not profile.exists())
    assert data["temporary_inputs_removed"] and data["temporary_profile_removed"]
    receipt.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n",encoding="utf8")
    print(json.dumps(data,ensure_ascii=False))
def check_frames(installed, baseline, receipt):
    """Compare native title bars, resize targets, colours and restore behaviour."""
    host = Path(__file__).parent.resolve()
    compiler = Path(os.environ["WINDIR"]) / "Microsoft.NET/Framework64/v4.0.30319/csc.exe"
    out = receipt.with_suffix("")
    out.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="oryvia-frame-acceptance-") as scratch:
        review = Path(scratch) / "FrameReview.exe"
        subprocess.run([str(compiler), "/nologo", "/target:exe", "/platform:x64", "/codepage:65001",
                        f"/out:{review}", f"/win32manifest:{host / 'app.manifest'}", "/reference:System.Drawing.dll",
                        "/reference:System.Web.Extensions.dll", "/reference:System.Windows.Forms.dll", str(host / "test_frame.cs")],
                       check=True, timeout=30)
        report = {}
        for label, root in (("before", baseline), ("after", installed)):
            exe = root / "ORYVIA.Workstation.exe"
            subprocess.run([str(review), str(exe), str(out / label)], check=True, timeout=45)
            row = read(out / label / "frames.json")
            row["reviewed_executable_sha256"] = hashlib.sha256(exe.read_bytes()).hexdigest()
            assert row["desktop"] == current_desktop and row["resize_maximize_restore"]
            report[label] = row
    after = report["after"]
    assert len(after["caption_contrast"]) == 12 and min(after["caption_contrast"].values()) >= 4.5
    if not after["high_contrast"] and sys.getwindowsversion().build >= 22000:
        active = {after[role]["sampled_caption_srgb"] for role in ("main", "assistant", "document")}
        assert len(active) == 3 and after["background_main_caption_srgb"] != after["main"]["sampled_caption_srgb"]
    receipt.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf8")

if __name__ == "__main__":
    sys.path.insert(0,str(Path(__file__).resolve().parents[2] / "scripts"))
    from isolated_windows_desktop import desktop_name, run
    user.GetThreadDesktop.argtypes = [wintypes.DWORD]
    user.GetThreadDesktop.restype = wintypes.HANDLE
    user.GetUserObjectInformationW.argtypes = [wintypes.HANDLE, ctypes.c_int, wintypes.LPVOID, wintypes.DWORD,
                                              ctypes.POINTER(wintypes.DWORD)]
    current_desktop = desktop_name(user, user.GetThreadDesktop(ctypes.windll.kernel32.GetCurrentThreadId()))
    if not current_desktop.startswith("ORYVIA-acceptance-"):
        if "--isolated-child" in sys.argv:
            raise SystemExit("The test host did not enter its isolated Windows desktop.")
        raise SystemExit(run([sys.executable, "-B", "-X", "utf8", str(Path(__file__).resolve()),
                              *sys.argv[1:], "--isolated-child"], 300))
    parser=argparse.ArgumentParser();parser.add_argument("--installed-root",required=True,type=Path);parser.add_argument("--receipt",type=Path,required=True)
    parser.add_argument("--isolated-child", action="store_true", help=argparse.SUPPRESS)
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument("--offline-startup",action="store_true",help="Exercise local startup retry and permanent-error behavior.")
    modes.add_argument("--frame-baseline", type=Path, help="Compare native frames and screenshots with another Windows installation.")
    args=parser.parse_args()
    try:
        if args.frame_baseline:
            check_frames(args.installed_root.resolve(), args.frame_baseline.resolve(), args.receipt)
        else:
            (check_local_startup if args.offline_startup else check)(args.installed_root.resolve(),args.receipt)
    except Exception:
        args.receipt.with_suffix(".error.txt").write_text(traceback.format_exc(), encoding="utf8")
        raise
