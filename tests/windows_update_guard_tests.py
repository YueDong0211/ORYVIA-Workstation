"""Exercise the Windows installer's update guard without WMI or an installation."""
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import time
import unittest


ROOT = Path(__file__).resolve().parents[1]


@unittest.skipUnless(os.name == "nt", "Windows installer")
class WindowsUpdateGuardTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.tools = tempfile.TemporaryDirectory(prefix="oryvia-guard-fixture-")
        cls.addClassCleanup(cls.tools.cleanup)
        source = Path(cls.tools.name) / "WaitForParent.cs"
        source.write_text(
            "using System; using System.IO; "
            "class WaitForParent { static void Main(string[] args) { "
            "File.WriteAllText(args[0], Environment.CommandLine); Console.ReadLine(); } }",
            encoding="ascii",
        )
        cls.waiter = source.with_suffix(".exe")
        compiler = Path(os.environ["SystemRoot"]) / "Microsoft.NET/Framework64/v4.0.30319/csc.exe"
        subprocess.run([str(compiler), "/nologo", "/out:" + str(cls.waiter), str(source)],
                       check=True, capture_output=True, timeout=30)

    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory(prefix="oryvia update ")
        self.addCleanup(self.temporary.cleanup)
        self.base = Path(self.temporary.name)
        self.app = self.base / "Install" / "ORYVIA_Workstation_App"
        self.app.mkdir(parents=True)

    def running_process(self, directory, name, argument):
        directory.mkdir(parents=True, exist_ok=True)
        image = directory / name
        shutil.copyfile(self.waiter, image)
        ready = self.base / "ready.txt"
        child = subprocess.Popen([str(image), str(ready), str(argument)], stdin=subprocess.PIPE,
                                 stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                                 creationflags=subprocess.CREATE_NO_WINDOW)
        def finish():
            child.stdin.close()
            child.wait(timeout=10)
        self.addCleanup(finish)
        deadline = time.monotonic() + 10
        while not ready.exists() and child.poll() is None and time.monotonic() < deadline:
            time.sleep(0.025)
        self.assertTrue(ready.is_file(), f"Fixture did not start: {image}; exit={child.poll()}")
        self.fixture = child
        return child

    def check_guard(self, active):
        shell = Path(os.environ["SystemRoot"]) / "System32/WindowsPowerShell/v1.0/powershell.exe"
        helper = ROOT / "application" / "windows_wheel_runtime.ps1"
        result = subprocess.run([str(shell), "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass",
                                 "-File", str(helper), "-Mode", "CheckForUpdate", "-AppDirectory", str(self.app)],
                                capture_output=True, text=True, timeout=30)
        from windows_process_identity import process_identity
        self.assertEqual(result.returncode, int(active),
                         f"{result.stderr} app={self.app}; fixture={process_identity(self.fixture.pid)}")
        if active:
            self.assertIn("Close the running workstation", result.stderr)

    def test_idle_while_an_unrelated_interpreter_runs(self):
        child = self.running_process(self.base / "External", "Rscript.exe", str(self.app) + "-other/input.R")
        self.assertIsNone(child.poll())
        self.check_guard(False)

    def test_installed_frontend(self):
        self.running_process(self.app.parent, "ORYVIA.Workstation.exe", "unrelated")
        self.check_guard(True)

    def test_external_r_running_an_installed_script(self):
        self.running_process(self.base / "External", "Rscript.exe", (self.app / "methods" / "fit.R").as_posix())
        self.check_guard(True)


if __name__ == "__main__":
    unittest.main()
