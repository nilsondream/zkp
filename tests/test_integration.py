"""Pruebas de integracion: flujo completo, persistencia, CLI y experimentos."""

import contextlib
import io
import json
import tempfile
import unittest
from pathlib import Path

from benchmark import run_all, save_csv
from circuit import build_assignment, build_r1cs, evaluate_r1cs
from instances import (
    TicketInstance,
    circom_input,
    demo_instance,
    generate_dataset,
    load_instances,
    save_instances,
    tamper_secret,
    tamper_tag,
    tamper_validity,
)
from pipeline import compare_algorithms, validate_instance


class TestPipeline(unittest.TestCase):
    def test_valid_instance_accepted_both_algorithms(self):
        instance = demo_instance()
        for algorithm in ("directo", "r1cs"):
            result = validate_instance(instance, algorithm=algorithm)
            self.assertTrue(result.circuit_ok)
            self.assertTrue(result.proof_ok)
            self.assertTrue(result.simulated_ok)
            self.assertTrue(result.accepted)
            self.assertEqual(result.proof_size, 12)

    def test_invalid_instances_rejected_without_proof(self):
        base = demo_instance()
        cases = [
            tamper_secret(base),
            tamper_validity(base, 11),
            tamper_validity(base, 0),
            tamper_tag(base),
        ]
        for case in cases:
            for algorithm in ("directo", "r1cs"):
                result = validate_instance(case, algorithm=algorithm)
                self.assertFalse(result.circuit_ok, msg=case.label)
                self.assertFalse(result.proof_ok, msg=case.label)
                self.assertFalse(result.accepted, msg=case.label)
                self.assertEqual(result.proof_size, 0, msg=case.label)

    def test_compare_algorithms_same_result(self):
        instance = demo_instance()
        results = dict(compare_algorithms(instance))
        self.assertEqual(results, {"directo": True, "r1cs": True})

    def test_invalid_instance_proof_not_generated(self):
        result = validate_instance(tamper_tag(demo_instance()),
                                   algorithm="directo")
        self.assertFalse(result.accepted)
        self.assertFalse(result.simulated_ok)


class TestPersistence(unittest.TestCase):
    def test_json_roundtrip(self):
        dataset = generate_dataset(5, seed=1, invalid_ratio=0.4)
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "lote.json"
            save_instances(path, dataset)
            loaded = load_instances(path)
        self.assertEqual(len(loaded), len(dataset))
        for original, copy in zip(dataset, loaded):
            self.assertEqual(original.public, copy.public)
            self.assertEqual(original.witness, copy.witness)
            self.assertEqual(original.context, copy.context)
            self.assertEqual(original.label, copy.label)

    def test_generation_is_deterministic(self):
        first = generate_dataset(10, seed=42, invalid_ratio=0.5)
        second = generate_dataset(10, seed=42, invalid_ratio=0.5)
        self.assertEqual([i.to_dict() for i in first],
                         [i.to_dict() for i in second])

    def test_different_seeds_differ(self):
        first = generate_dataset(10, seed=1)
        second = generate_dataset(10, seed=2)
        self.assertNotEqual([i.public for i in first],
                            [i.public for i in second])

    def test_instance_from_dict(self):
        instance = demo_instance()
        copy = TicketInstance.from_dict(instance.to_dict())
        self.assertEqual(instance.public, copy.public)
        self.assertEqual(instance.witness, copy.witness)
        self.assertTrue(copy.is_valid)

    def test_circom_input_mapping(self):
        payload = circom_input(demo_instance())
        self.assertEqual(payload, {
            "secret": 73129,
            "ticketId": 20260081,
            "attractionCode": 1,
            "issueDay": 280,
            "validityDays": 10,
            "publicTag": 141897517,
        })


class TestCommandLine(unittest.TestCase):
    def _run_cli(self, argv):
        import cli
        output = io.StringIO()
        with contextlib.redirect_stdout(output):
            status = cli.main(argv)
        return status, output.getvalue()

    def test_demo_both_algorithms(self):
        for algorithm in ("directo", "r1cs"):
            status, output = self._run_cli(
                ["demo", "--algoritmo", algorithm])
            self.assertEqual(status, 0)
            self.assertIn("ACEPTAR", output)

    def test_generate_and_validate_roundtrip(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "instancias.json"
            status, _ = self._run_cli(
                ["generar", "--n", "3", "--semilla", "7", "--salida", str(path)])
            self.assertEqual(status, 0)
            self.assertTrue(path.exists())
            status, output = self._run_cli(
                ["validar", "--instancia", str(path),
                 "--algoritmo", "r1cs", "--comparar", "--sin-simulador"])
            self.assertEqual(status, 0)
            self.assertIn("ACEPTAR", output)
            self.assertIn("Comparacion de alternativas", output)

    def test_benchmark_writes_csv(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "resultados.csv"
            status, output = self._run_cli(
                ["benchmark", "--tamanos", "5", "--repeticiones", "1",
                 "--salida", str(path)])
            self.assertEqual(status, 0)
            self.assertTrue(path.exists())
            text = path.read_text(encoding="utf-8")
            self.assertIn("E1_equivalencia", text)
            self.assertIn("E2_tiempo", text)
            self.assertIn("E3_schnorr", text)
            self.assertIn("Resumen de experimentos", output)


class TestExperimentsModule(unittest.TestCase):
    def test_run_all_contains_expected_experiments(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "exp.csv"
            rows = run_all(sizes=(3,), repetitions=1, seed=5)
            save_csv(rows, path)
            self.assertTrue(path.exists())
        experiments = {row["experimento"] for row in rows}
        self.assertEqual(experiments, {"E1_equivalencia", "E2_tiempo",
                                       "E3_schnorr", "E4_deteccion",
                                       "E4_aceptacion"})
        equivalence = [r for r in rows if r["experimento"] == "E1_equivalencia"]
        self.assertEqual(equivalence[0]["exitos"], equivalence[0]["total"])

    def test_benchmark_rows_are_json_friendly(self):
        rows = run_all(sizes=(2,), repetitions=1, seed=1)
        json.dumps(rows)
        for row in rows:
            if row["experimento"] == "E2_tiempo":
                self.assertGreaterEqual(float(row["tiempo_total_ms"]), 0.0)


if __name__ == "__main__":
    unittest.main()
