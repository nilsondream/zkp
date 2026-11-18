"""Pruebas de los artefactos Circom (estaticas y opcionales de integracion)."""

import os
import shutil
import unittest
from pathlib import Path

from circuit import FIELD
from instances import circom_input, demo_instance

ROOT = Path(__file__).resolve().parents[1]
CIRCOM_DIR = ROOT / "circom"
CIRCUIT = CIRCOM_DIR / "ticket.circom"


class TestCircomArtifacts(unittest.TestCase):
    def setUp(self):
        self.text = CIRCUIT.read_text(encoding="utf-8")

    def test_circuit_exists(self):
        self.assertTrue(CIRCUIT.exists())

    def test_template_and_main(self):
        self.assertIn("template TicketCircuit()", self.text)
        self.assertIn("component main", self.text)

    def test_public_signals(self):
        for signal in ("ticketId", "attractionCode", "issueDay",
                       "validityDays", "publicTag"):
            self.assertIn(signal, self.text)
        self.assertIn("public [ticketId, attractionCode, issueDay, validityDays, publicTag]",
                      self.text)

    def test_secret_is_private(self):
        self.assertIn("signal input secret;", self.text)
        self.assertNotIn("secret,", self.text)

    def test_same_linear_coefficients(self):
        for coefficient in ("7", "11", "13", "17"):
            self.assertIn(coefficient, self.text)

    def test_range_product_has_ten_factors(self):
        for i in range(1, 11):
            self.assertIn(f"validityDays - {i}", self.text)
        self.assertIn("p10 === 0", self.text)

    def test_input_is_compatible_with_python_field(self):
        payload = circom_input(demo_instance())
        for key, value in payload.items():
            self.assertIsInstance(value, int, msg=key)
            self.assertLess(value, FIELD, msg=key)

    def test_build_scripts_exist(self):
        self.assertTrue((CIRCOM_DIR / "build.ps1").exists())
        self.assertTrue((CIRCOM_DIR / "build.sh").exists())


@unittest.skipUnless(os.environ.get("RUN_CIRCOM") == "1",
                     "defina RUN_CIRCOM=1 para compilar y probar el circuito")
class TestCircomIntegration(unittest.TestCase):
    def test_circom_and_snarkjs_available(self):
        self.assertIsNotNone(shutil.which("circom"))
        self.assertIsNotNone(shutil.which("snarkjs"))
        self.assertIsNotNone(shutil.which("node"))


if __name__ == "__main__":
    unittest.main()
