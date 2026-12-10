"""Check real Windows process identity and separate startup from the WMI service."""
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch


@unittest.skipUnless(os.name == "nt", "Windows process identity")
class WindowsProcessIdentityTests(unittest.TestCase):
    def test_pinned_handle_observes_exit_without_reopening_the_pid(self):
        from windows_process_identity import pinned_process
        with subprocess.Popen([sys.executable, "-c", "import time; time.sleep(20)"]) as child:
            try:
                with pinned_process(child.pid) as exited:
                    self.assertFalse(exited())
                    child.terminate()
                    self.assertTrue(exited(10000))
                    self.assertTrue(exited())
            finally:
                if child.poll() is None:
                    child.kill()
                child.wait(timeout=10)

    def test_self_child_and_stopped_pid(self):
        from windows_process_identity import process_identity
        from bootstrap import process_info
        own = process_identity(os.getpid())
        self.assertEqual(own["parent_pid"], os.getppid())
        self.assertTrue(own["created"].startswith("filetime:"))
        token = "path with spaces /δ"
        proc = subprocess.Popen([sys.executable, "-c", "import time; time.sleep(20)", token])
        try:
            with patch("bootstrap.run_bounded", side_effect=AssertionError("unexpected external identity probe")):
                found = process_info(proc.pid)
            self.assertEqual(found["parent_pid"], os.getpid())
            self.assertEqual(found["argv"][-1], token)
            self.assertEqual(process_info(proc.pid)["created"], found["created"])
        finally:
            proc.terminate()
            proc.wait(timeout=10)
        self.assertIsNone(process_info(proc.pid))

    def test_exact_server_path_and_creation_token(self):
        from bootstrap import ROOT, is_project_server
        expected = str(ROOT / "server.py")
        key = "filetime:10000000000001"
        info = {"argv": [sys.executable, expected], "created": key}
        self.assertTrue(is_project_server(info, key, require_creation=True))
        self.assertFalse(is_project_server(info, "filetime:10000000000002", require_creation=True))
        self.assertFalse(is_project_server(info, "", require_creation=True))
        with tempfile.TemporaryDirectory() as other:
            info["argv"] = [sys.executable, str(Path(other) / "server.py")]
            self.assertFalse(is_project_server(info, key, require_creation=True))

    def test_isolated_entry_position_and_old_creation_stamp(self):
        import bootstrap
        root = bootstrap.ROOT
        entry = str(root / "isolated_entry.py")
        server = str(root / "server.py")
        stamp = "2026-01-19T12:30:45.1234560Z"
        info = {"argv": [sys.executable, "-I", "-X", "utf8", entry, server, "--port", "0"],
                "image": sys.executable, "created": "filetime:1234567", "legacy_created": stamp}
        self.assertTrue(bootstrap.is_project_server(info, stamp, True))
        self.assertFalse(bootstrap.is_project_server(info, stamp.replace("123456", "123457"), True))
        for argv in ([sys.executable, "-c", "pass", server], [sys.executable, "-m", "reader", server],
                     [sys.executable, str(root / "reader.py"), server], [sys.executable, entry, "reader.py", server],
                     ["reader.exe", server]):
            self.assertFalse(bootstrap.is_project_server(dict(info, argv=argv), stamp, True))

    def test_failed_identity_after_spawn_reaps_only_owned_tree_and_restores_connection(self):
        import bootstrap
        import json
        from contextlib import ExitStack
        from types import SimpleNamespace
        from windows_process_identity import process_identity
        with tempfile.TemporaryDirectory() as work, ExitStack() as patches:
            root = Path(work)
            connection = root / "connection.json"
            prior = {"pid": os.getpid(), "identity": {"instance_id": "previous"}}
            connection.write_text(json.dumps(prior))
            (root / "isolated_entry.py").write_text(
                "import json, os, pathlib, time\n"
                "p=pathlib.Path(__file__).parent\n"
                "(p/'child-pid').write_text(str(os.getpid()))\n"
                "(p/'connection.json').write_text(json.dumps(dict(pid=os.getpid(), url='http://127.0.0.1:9', identity=dict(instance_id='owned'))))\n"
                "time.sleep(120)\n")
            for key, value in {"ROOT": root, "LOGS": root / "logs", "STATE": root / "state.json",
                               "CONNECTION": connection}.items():
                patches.enter_context(patch.object(bootstrap, key, value))
            for key, value in {"preflight": None, "prepare_python": (sys.executable, {}),
                               "configure_r": None, "pending_r_value": {}, "platform_info": {},
                               "healthy": True, "startup_phase": None, "record_step": None}.items():
                patches.enter_context(patch.object(bootstrap, key, return_value=value))
            patches.enter_context(patch("runtime_isolation.environment_fingerprint", return_value={}))
            patches.enter_context(patch.object(bootstrap, "process_info", side_effect=OSError("forced identity failure")))
            with self.assertRaisesRegex(OSError, "forced identity failure"):
                bootstrap.launch(SimpleNamespace(port=0))
            child = int((root / "child-pid").read_text())
            self.assertIsNone(process_identity(child))
            self.assertEqual(json.loads(connection.read_bytes()), prior)
            self.assertFalse((root / "state.json").exists())
            self.assertEqual(process_identity(os.getpid())["pid"], os.getpid())
