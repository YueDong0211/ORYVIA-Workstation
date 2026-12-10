"""Check the package method catalogue emitted by the actual released workstation functions."""
import json
from pathlib import Path
import unittest

APP = Path(__file__).resolve().parents[1] / "application"


class ReleaseCatalogTests(unittest.TestCase):
    def test_synthetic_tutorials_and_method_registry_are_available(self):
        registry = json.loads((APP / "static/generated/method_registry.json").read_bytes())
        self.assertIn("exposure", registry)
        self.assertIn("finite_df_projection", json.dumps(registry))
        self.assertTrue(any(APP.rglob("mash_adapter.R")))
