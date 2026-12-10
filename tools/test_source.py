"""Run the release's synthetic, first-party regression tests against readable sources."""
import argparse
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--vendor", type=Path, help="Optional trusted Windows cp312 dependency directory")
args = parser.parse_args()
sys.dont_write_bytecode = True
if args.vendor:
    sys.path.insert(0, str(args.vendor.resolve()))
sys.path.insert(0, str(ROOT / "application"))
loader = unittest.TestLoader()
suite = loader.discover(str(ROOT / "tests"), pattern="*_tests.py")
sys.exit(not unittest.TextTestRunner(verbosity=2).run(suite).wasSuccessful())
