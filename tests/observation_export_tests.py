"""Check the unit and joint likelihood returned by the workstation method."""
import math
import unittest

import observation_likelihood


class ObservationExportTests(unittest.TestCase):
    def test_missing_coordinate_and_joint_density(self):
        payload = observation_likelihood.example()
        result = observation_likelihood.analyze(payload, {"missingness_rationale": "Coordinate 2 is omitted by design."})
        rows = result["tables"]["likelihood_summary"]
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["observation_unit"], payload["unit"])
        self.assertNotIn("observations", result["tables"])
        self.assertEqual(rows[0]["observed_n"], 2)
        # Observed coordinates 1 and 3 have variances 1 and 2, covariance 0.
        expected = -math.log(2 * math.pi) - 0.5 * (math.log(2) + 1 + 4 / 2)
        self.assertAlmostEqual(rows[0]["log_likelihood"], expected, places=12)
