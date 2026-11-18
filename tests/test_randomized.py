"""Pruebas aleatorias reproducibles y casos adversos (semillas fijas)."""

import random
import unittest

from circuit import FIELD, validate_direct, validate_r1cs
from instances import (
    TICKET_ID_MAX,
    generate_dataset,
    make_ticket,
    random_instance,
    tamper_secret,
    tamper_tag,
    tamper_validity,
)
from zk_schnorr import prove, public_key, verify


class TestRandomizedValidation(unittest.TestCase):
    def test_many_seeds_direct_equals_r1cs(self):
        for seed in range(50):
            dataset = generate_dataset(30, seed=seed, invalid_ratio=0.5)
            for instance in dataset:
                direct = validate_direct(instance.public, instance.witness)
                r1cs = validate_r1cs(instance.public, instance.witness)
                self.assertEqual(direct, r1cs,
                                 msg=f"semilla={seed} caso={instance.label}")
                self.assertEqual(direct, instance.is_valid,
                                 msg=f"semilla={seed} caso={instance.label}")

    def test_generated_tags_below_field(self):
        rng = random.Random(99)
        for _ in range(500):
            instance = random_instance(rng)
            self.assertLess(instance.public.public_tag, FIELD)
            self.assertLess(instance.public.ticket_id, TICKET_ID_MAX + 1)

    def test_adversarial_mutations_always_rejected(self):
        rng = random.Random(2026)
        for _ in range(100):
            base = random_instance(rng)
            self.assertTrue(validate_direct(base.public, base.witness))
            mutations = [
                tamper_secret(base),
                tamper_validity(base, 0),
                tamper_validity(base, 11),
                tamper_tag(base),
            ]
            for mutation in mutations:
                self.assertFalse(
                    validate_direct(mutation.public, mutation.witness),
                    msg=mutation.label)
                self.assertFalse(
                    validate_r1cs(mutation.public, mutation.witness),
                    msg=mutation.label)

    def test_random_range_boundaries(self):
        rng = random.Random(7)
        for _ in range(100):
            secret = rng.randint(1, 2_000_000)
            ticket_id = rng.randint(1, TICKET_ID_MAX)
            for days in (1, 10):
                instance = make_ticket(secret, ticket_id, 1, 1, days)
                self.assertTrue(validate_direct(instance.public,
                                                instance.witness))


class TestRandomizedSchnorr(unittest.TestCase):
    def test_random_proofs_verify(self):
        rng = random.Random(31)
        for _ in range(50):
            secret = rng.randint(1, 2_000_000)
            instance = random_instance(rng)
            proof = prove(secret, public_key(secret), instance.context)
            self.assertTrue(verify(public_key(secret), instance.context, proof))

    def test_random_tampered_proofs_rejected(self):
        rng = random.Random(32)
        rejected = 0
        for _ in range(50):
            secret = rng.randint(1, 2_000_000)
            public = public_key(secret)
            proof = prove(secret, public, "ctx")
            tampered = type(proof)(proof.commitment, proof.challenge,
                                   proof.response + rng.randint(1, 100))
            if not verify(public, "ctx", tampered):
                rejected += 1
        self.assertEqual(rejected, 50)


if __name__ == "__main__":
    unittest.main()
