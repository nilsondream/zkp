"""Pruebas del sistema R1CS: construccion, evaluacion y equivalencia."""

import unittest

from circuit import (
    ALGORITHMS,
    FIELD,
    R1CSConstraint,
    TicketPublic,
    build_assignment,
    build_r1cs,
    evaluate_r1cs,
    linear_combination,
    validate_direct,
    validate_r1cs,
    validate_with,
)
from instances import (
    demo_instance,
    generate_dataset,
    tamper_secret,
    tamper_tag,
    tamper_validity,
)


class TestR1CSConstruction(unittest.TestCase):
    def setUp(self):
        self.instance = demo_instance()
        self.constraints = build_r1cs(self.instance.public)

    def test_constraint_names(self):
        names = [c.name for c in self.constraints]
        self.assertEqual(names[0], "witness_identity")
        self.assertEqual(names[1], "ticket_tag")
        self.assertEqual(names[2], "range_init")
        self.assertEqual(names[-1], "range_check")

    def test_rows_use_expected_shape(self):
        for constraint in self.constraints:
            self.assertIsInstance(constraint, R1CSConstraint)
            self.assertGreaterEqual(len(constraint.A) + len(constraint.B)
                                    + len(constraint.C), 1)

    def test_assignment_contains_all_signals(self):
        assignment = build_assignment(self.instance.public,
                                      self.instance.witness)
        for signal in ("one", "secret", "ticket_id", "attraction_code",
                       "issue_day", "validity_days", "public_tag",
                       "range_1", "range_10"):
            self.assertIn(signal, assignment)
        self.assertEqual(assignment["one"], 1)

    def test_valid_assignment_satisfies_all_rows(self):
        assignment = build_assignment(self.instance.public,
                                      self.instance.witness)
        ok, detail = evaluate_r1cs(self.constraints, assignment)
        self.assertTrue(ok)
        self.assertTrue(all(flag for _, flag in detail))

    def test_missing_signal_raises(self):
        with self.assertRaises(KeyError):
            linear_combination({"no_existe": 1}, {"one": 1})

    def test_range_product_zero_for_each_valid_day(self):
        for days in range(1, 11):
            public = TicketPublic(
                ticket_id=1, attraction_code=1, issue_day=1,
                validity_days=days, public_tag=0, public_key=1,
            )
            assignment = build_assignment(public, self.instance.witness)
            self.assertEqual(assignment["range_10"], 0,
                             msg=f"validity={days}")

    def test_range_product_nonzero_outside_range(self):
        for days in (0, 11, 12, 100):
            public = TicketPublic(
                ticket_id=1, attraction_code=1, issue_day=1,
                validity_days=days, public_tag=0, public_key=1,
            )
            assignment = build_assignment(public, self.instance.witness)
            self.assertNotEqual(assignment["range_10"], 0,
                                msg=f"validity={days}")


class TestR1CSEquivalence(unittest.TestCase):
    def test_demo_equivalent(self):
        instance = demo_instance()
        self.assertTrue(validate_direct(instance.public, instance.witness))
        self.assertTrue(validate_r1cs(instance.public, instance.witness))

    def test_tampered_instances_equivalent(self):
        base = demo_instance()
        cases = [
            tamper_secret(base),
            tamper_validity(base, 0),
            tamper_validity(base, 11),
            tamper_tag(base),
        ]
        for case in cases:
            direct = validate_direct(case.public, case.witness)
            r1cs = validate_r1cs(case.public, case.witness)
            self.assertEqual(direct, r1cs, msg=case.label)
            self.assertFalse(direct, msg=case.label)

    def test_failing_row_identification(self):
        base = tamper_validity(demo_instance(), 11)
        constraints = build_r1cs(base.public)
        assignment = build_assignment(base.public, base.witness)
        ok, detail = evaluate_r1cs(constraints, assignment)
        self.assertFalse(ok)
        failures = [name for name, flag in detail if not flag]
        self.assertIn("range_check", failures)
        self.assertNotIn("ticket_tag", failures)

    def test_random_equivalence_small(self):
        for seed in range(10):
            dataset = generate_dataset(20, seed=seed, invalid_ratio=0.5)
            for instance in dataset:
                self.assertEqual(
                    validate_direct(instance.public, instance.witness),
                    validate_r1cs(instance.public, instance.witness),
                    msg=f"seed={seed} label={instance.label}",
                )

    def test_validate_with_common_interface(self):
        instance = demo_instance()
        self.assertTrue(validate_with("directo", instance.public,
                                      instance.witness))
        self.assertTrue(validate_with("r1cs", instance.public,
                                      instance.witness))
        self.assertEqual(set(ALGORITHMS), {"directo", "r1cs"})

    def test_unknown_algorithm_raises(self):
        instance = demo_instance()
        with self.assertRaises(ValueError):
            validate_with("groth16", instance.public, instance.witness)


if __name__ == "__main__":
    unittest.main()
