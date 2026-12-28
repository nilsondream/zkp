"""Pruebas de integracion de la API FastAPI (sin modificar el nucleo)."""

from __future__ import annotations

import json
import unittest
import warnings

warnings.filterwarnings(
    "ignore",
    message=r"Using `httpx` with `starlette\.testclient` is deprecated.*",
)

from fastapi.testclient import TestClient

from api.app import app

DEMO_TICKET = {
    "secret": 73129,
    "ticket_id": 20260081,
    "attraction_code": 1,
    "issue_day": 280,
    "validity_days": 10,
    "algorithm": "r1cs",
    "with_simulation": True,
}
DEMO_TAG = 141897517
DEMO_PUBLIC_KEY = 1178774112


class TestApiBase(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)

    def _payload(self, **overrides):
        payload = dict(DEMO_TICKET)
        payload.update(overrides)
        return payload

    def _validate(self, **overrides):
        response = self.client.post("/api/tickets/validate",
                                    json=self._payload(**overrides))
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()


class TestSystemAndTickets(TestApiBase):
    def test_health(self):
        response = self.client.get("/api/health")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["status"], "ok")
        self.assertEqual(data["field"], 2_147_483_647)
        self.assertEqual(set(data["algorithms"]), {"directo", "r1cs"})

    def test_demo_does_not_expose_secret(self):
        response = self.client.get("/api/demo")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["public"]["public_tag"], DEMO_TAG)
        self.assertEqual(data["public"]["public_key"], DEMO_PUBLIC_KEY)
        self.assertNotIn("secret", data["public"])
        self.assertNotIn("witness", data)
        self.assertTrue(data["witness_hidden"])

    def test_preview_derives_tag_and_public_key(self):
        response = self.client.post("/api/tickets/preview",
                                    json=self._payload(public_tag=None,
                                                       public_key=None))
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["public"]["public_tag"], DEMO_TAG)
        self.assertEqual(data["public"]["public_key"], DEMO_PUBLIC_KEY)
        self.assertTrue(data["derived_tag"])
        self.assertTrue(data["derived_public_key"])
        self.assertTrue(data["validity_in_range"])

    def test_preview_received_keeps_given_tag(self):
        response = self.client.post("/api/tickets/preview",
                                    json=self._payload(public_tag=123,
                                                       public_key=DEMO_PUBLIC_KEY))
        data = response.json()
        self.assertEqual(data["public"]["public_tag"], 123)
        self.assertFalse(data["derived_tag"])
        self.assertFalse(data["derived_public_key"])

    def test_valid_ticket_both_algorithms(self):
        for algorithm in ("directo", "r1cs"):
            data = self._validate(algorithm=algorithm)
            self.assertTrue(data["circuit_ok"], algorithm)
            self.assertTrue(data["proof_ok"], algorithm)
            self.assertTrue(data["simulated_ok"], algorithm)
            self.assertTrue(data["accepted"], algorithm)
            self.assertEqual(data["decision"], "ACEPTAR")
            self.assertEqual(data["proof_size"], 12)
            self.assertEqual(data["r1cs"]["constraints"], 13)
            self.assertEqual(data["r1cs"]["nonzeros"], 52)
            self.assertEqual(data["r1cs"]["signals"], 17)
            self.assertEqual(data["r1cs"]["failed_rows"], [])

    def test_proof_transcript_has_verification_fields(self):
        data = self._validate()
        proof = data["proof"]
        for key in ("commitment", "challenge", "response", "size_bytes",
                    "g_pow_z", "u_h_pow_c", "equation_ok",
                    "expected_challenge", "challenge_ok", "verify_ok"):
            self.assertIn(key, proof)
        self.assertTrue(proof["equation_ok"])
        self.assertTrue(proof["challenge_ok"])
        self.assertTrue(proof["verify_ok"])

    def test_simulator_is_hvzk_but_not_fiat_shamir(self):
        data = self._validate()
        simulated = data["simulated"]
        self.assertTrue(data["simulated_ok"])
        self.assertTrue(simulated["equation_ok"])
        self.assertFalse(simulated["challenge_ok"])
        self.assertFalse(simulated["verify_ok"])

    def test_wrong_secret_rejected_without_proof(self):
        data = self._validate(secret=73130, public_tag=DEMO_TAG,
                              public_key=DEMO_PUBLIC_KEY)
        self.assertFalse(data["circuit_ok"])
        self.assertFalse(data["proof_ok"])
        self.assertFalse(data["accepted"])
        self.assertEqual(data["decision"], "RECHAZAR")
        self.assertEqual(data["proof_size"], 0)
        self.assertIsNone(data["proof"])
        self.assertIn("ticket_tag", data["r1cs"]["failed_rows"])

    def test_validity_out_of_range_rejected(self):
        data = self._validate(validity_days=11)
        self.assertFalse(data["circuit_ok"])
        self.assertFalse(data["accepted"])
        self.check_failed(data, ["range_check"])

    def test_validity_zero_rejected(self):
        data = self._validate(validity_days=0)
        self.assertFalse(data["circuit_ok"])
        self.assertFalse(data["accepted"])
        self.check_failed(data, ["range_check"])

    def check_failed(self, data, names):
        self.assertEqual(data["r1cs"]["failed_rows"], names)

    def test_tag_altered_rejected(self):
        data = self._validate(public_tag=DEMO_TAG + 1,
                              public_key=DEMO_PUBLIC_KEY)
        self.assertFalse(data["circuit_ok"])
        self.assertFalse(data["accepted"])
        self.assertEqual(data["r1cs"]["failed_rows"], ["ticket_tag"])

    def test_wrong_public_key_circuit_ok_but_proof_fails(self):
        data = self._validate(public_tag=DEMO_TAG,
                              public_key=DEMO_PUBLIC_KEY + 1)
        self.assertTrue(data["circuit_ok"])
        self.assertFalse(data["proof_ok"])
        self.assertFalse(data["accepted"])
        self.assertEqual(data["decision"], "RECHAZAR")
        self.assertEqual(data["proof_size"], 12)
        self.assertFalse(data["proof"]["verify_ok"])

    def test_without_simulation_omits_transcript(self):
        data = self._validate(with_simulation=False)
        self.assertIsNone(data["simulated"])
        self.assertFalse(data["simulated_ok"])
        self.assertTrue(data["accepted"])

    def test_validation_ranges_rejected_by_schema(self):
        response = self.client.post("/api/tickets/validate",
                                    json=self._payload(validity_days=21))
        self.assertEqual(response.status_code, 422)
        response = self.client.post("/api/tickets/validate",
                                    json=self._payload(secret=0))
        self.assertEqual(response.status_code, 422)


class TestR1CSAndCases(TestApiBase):
    def test_r1cs_inspect_valid_instance(self):
        response = self.client.post("/api/r1cs/inspect",
                                    json=self._payload())
        self.assertEqual(response.status_code, 200)
        data = response.json()
        r1cs = data["r1cs"]
        self.assertTrue(r1cs["satisfied"])
        self.assertEqual(len(r1cs["rows"]), 13)
        self.assertEqual(sum(1 for row in r1cs["rows"]
                             if row["satisfied"]), 13)
        self.assertEqual(len(r1cs["assignment"]), 17)
        self.assertTrue(data["valid_direct"])
        self.assertTrue(data["valid_r1cs"])

    def test_r1cs_inspect_invalid_range(self):
        response = self.client.post("/api/r1cs/inspect",
                                    json=self._payload(validity_days=11))
        data = response.json()
        self.assertFalse(data["r1cs"]["satisfied"])
        self.assertEqual(data["r1cs"]["failed_rows"], ["range_check"])
        self.assertFalse(data["valid_direct"])
        self.assertFalse(data["valid_r1cs"])

    def test_cases_catalog_and_run_all(self):
        catalog = self.client.get("/api/cases").json()["cases"]
        self.assertEqual(len(catalog), 5)
        self.assertEqual(
            [case["id"] for case in catalog],
            ["valido", "secreto_incorrecto", "vigencia_fuera_de_rango",
             "prueba_alterada", "contexto_alterado"],
        )
        response = self.client.post("/api/cases/run-all")
        self.assertEqual(response.status_code, 200)
        results = response.json()["results"]
        self.assertEqual(len(results), 5)
        for result in results:
            self.assertTrue(result["passed"], result["case"]["id"])
        by_id = {result["case"]["id"]: result for result in results}
        self.assertTrue(by_id["valido"]["accepted"])
        for case_id in ("secreto_incorrecto", "vigencia_fuera_de_rango"):
            self.assertFalse(by_id[case_id]["circuit_ok"])
            self.assertFalse(by_id[case_id]["accepted"])
        self.assertTrue(by_id["prueba_alterada"]["circuit_ok"])
        self.assertFalse(by_id["prueba_alterada"]["proof"]["equation_ok"])
        self.assertTrue(by_id["prueba_alterada"]["proof"]["challenge_ok"])
        self.assertTrue(by_id["contexto_alterado"]["circuit_ok"])
        self.assertFalse(by_id["contexto_alterado"]["proof"]["challenge_ok"])
        self.assertTrue(by_id["contexto_alterado"]["proof"]["equation_ok"])

    def test_unknown_case_returns_404(self):
        response = self.client.post("/api/cases/no-existe")
        self.assertEqual(response.status_code, 404)


class TestBenchmarkAndCircom(TestApiBase):
    def test_benchmark_run_small(self):
        response = self.client.post("/api/benchmark/run", json={
            "sizes": [5, 10], "repetitions": 1, "seed": 7,
        })
        self.assertEqual(response.status_code, 200, response.text)
        data = response.json()
        summary = data["summary"]
        self.assertEqual(summary["e1"]["exitos"], 400)
        self.assertEqual(summary["e1"]["total"], 400)
        self.assertEqual(len(summary["e2"]), 4)
        self.assertEqual(summary["e3"]["count"], 200)
        self.assertEqual(summary["e3"]["proof_bytes"], 12)
        self.assertGreaterEqual(len(summary["e4"]), 3)
        self.assertTrue(all(r["tasa_exito"] == 1.0
                            for r in summary["e4"]
                            if r["experiment"] == "E4_deteccion"))
        self.assertEqual(data["params"]["seed"], 7)

    def test_benchmark_rejects_large_size(self):
        response = self.client.post("/api/benchmark/run", json={
            "sizes": [99999], "repetitions": 1, "seed": 1,
        })
        self.assertEqual(response.status_code, 422)

    def test_baseline_csv(self):
        response = self.client.get("/api/benchmark/baseline")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data["available"])
        self.assertEqual(data["summary"]["e1"]["exitos"], 400)
        self.assertGreater(len(data["summary"]["e2"]), 0)
        self.assertEqual(data["summary"]["e3"]["proof_bytes"], 12)

    def test_circom_status(self):
        response = self.client.get("/api/circom/status")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn("artifacts", data)
        self.assertIn("ticket.circom", [a["name"] for a in data["artifacts"]])
        self.assertGreater(len(data["circuit_source"]), 0)
        if data["available"]:
            self.assertIsInstance(data["proof"], dict)
            self.assertEqual(len(data["public_signals"]), 5)

    def test_circom_verify_if_available(self):
        status = self.client.get("/api/circom/status").json()
        if not (status["available"] and status["tools"]["snarkjs"]):
            self.skipTest("Circom/snarkjs no disponibles en este entorno")
        response = self.client.post("/api/circom/verify")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data["available"])
        self.assertTrue(data["ok"], data["output"])
        self.assertEqual(data["exit_code"], 0)
        self.assertIn("OK", data["output"].upper())


class TestBatch(TestApiBase):
    def test_example_and_validate(self):
        example = self.client.get("/api/batch/example",
                                  params={"n": 8, "seed": 42})
        self.assertEqual(example.status_code, 200)
        payload = example.json()
        self.assertEqual(payload["count"], 8)
        uploaded = self.client.post(
            "/api/batch/validate",
            files={"file": ("lote.json",
                            json.dumps(payload).encode("utf-8"),
                            "application/json")},
            data={"algorithm": "r1cs", "compare": "true"},
        )
        self.assertEqual(uploaded.status_code, 200, uploaded.text)
        data = uploaded.json()
        self.assertEqual(data["total"], 8)
        self.assertEqual(data["summary"]["correct"], 8)
        self.assertEqual(data["summary"]["algorithms_agreement"], 8)
        self.assertEqual(data["summary"]["mismatches"], 0)

    def test_invalid_json_returns_400(self):
        response = self.client.post(
            "/api/batch/validate",
            files={"file": ("malo.json", b"{no es json", "application/json")},
        )
        self.assertEqual(response.status_code, 400)

    def test_invalid_algorithm_returns_400(self):
        response = self.client.post(
            "/api/batch/validate",
            files={"file": ("lote.json", b"[]", "application/json")},
            data={"algorithm": "magia"},
        )
        self.assertEqual(response.status_code, 400)


if __name__ == "__main__":
    unittest.main()
