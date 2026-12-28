"""Pruebas unitarias del circuito directo y de la prueba Schnorr (Entrega 2)."""

import unittest

from circuit import (
    FIELD,
    TicketPublic,
    TicketWitness,
    build_r1cs,
    r1cs_stats,
    ticket_tag,
    validate_circuit,
    validate_direct,
)
from instances import demo_instance, make_ticket
from zk_schnorr import (
    challenge,
    proof_size_bytes,
    prove,
    public_key,
    serialize_proof,
    simulate,
    verify,
    verify_interactive,
)


class TestDirectCircuit(unittest.TestCase):
    def setUp(self):
        self.secret = 73129
        self.public = TicketPublic(
            ticket_id=20260081,
            attraction_code=1,
            issue_day=280,
            validity_days=10,
            public_tag=ticket_tag(self.secret, 20260081, 1, 280, 10),
            public_key=public_key(self.secret),
        )
        self.witness = TicketWitness(self.secret)

    def test_valid_circuit(self):
        self.assertTrue(validate_circuit(self.public, self.witness))

    def test_alias_direct(self):
        self.assertIs(validate_circuit, validate_direct)

    def test_wrong_secret_rejected(self):
        self.assertFalse(validate_circuit(self.public,
                                          TicketWitness(self.secret + 1)))

    def test_tag_modified_rejected(self):
        public = TicketPublic(
            **{**self.public.__dict__, "public_tag": self.public.public_tag + 1}
        )
        self.assertFalse(validate_circuit(public, self.witness))

    def test_validity_bounds_accepted(self):
        for days in (1, 10):
            public = TicketPublic(
                **{**self.public.__dict__,
                   "validity_days": days,
                   "public_tag": ticket_tag(self.secret, 20260081, 1, 280, days)}
            )
            self.assertTrue(validate_circuit(public, self.witness),
                            msg=f"validity_days={days}")

    def test_validity_out_of_range_rejected(self):
        for days in (0, -1, 11, 365):
            public = TicketPublic(
                **{**self.public.__dict__,
                   "validity_days": days,
                   "public_tag": ticket_tag(self.secret, 20260081, 1, 280, days)}
            )
            self.assertFalse(validate_circuit(public, self.witness),
                             msg=f"validity_days={days}")

    def test_negative_secret_normalized(self):
        # -1 mod FIELD es un elemento valido pero distinto del secreto original.
        self.assertFalse(validate_circuit(self.public, TicketWitness(-1)))

    def test_secret_equal_to_field_is_zero(self):
        # El witness se normaliza al campo: FIELD equivale a 0.
        public = TicketPublic(
            ticket_id=1,
            attraction_code=1,
            issue_day=1,
            validity_days=1,
            public_tag=ticket_tag(0, 1, 1, 1, 1),
            public_key=public_key(0),
        )
        self.assertTrue(validate_circuit(public, TicketWitness(FIELD)))

    def test_r1cs_structure(self):
        stats = r1cs_stats(build_r1cs(self.public))
        self.assertEqual(stats["constraints"], 13)
        self.assertEqual(stats["signals"], 17)
        self.assertGreater(stats["nonzeros"], stats["constraints"])


class TestSchnorr(unittest.TestCase):
    def setUp(self):
        self.secret = 73129
        self.public = public_key(self.secret)
        self.context = "CUSCO|ticket=20260081|attraction=1|day=280"

    def test_valid_proof(self):
        proof = prove(self.secret, self.public, self.context)
        self.assertTrue(verify(self.public, self.context, proof))

    def test_tampered_response_rejected(self):
        proof = prove(self.secret, self.public, self.context)
        tampered = type(proof)(proof.commitment, proof.challenge,
                               proof.response + 1)
        self.assertFalse(verify(self.public, self.context, tampered))

    def test_tampered_commitment_rejected(self):
        proof = prove(self.secret, self.public, self.context)
        tampered = type(proof)((proof.commitment * 2) % 2_147_483_647,
                               proof.challenge, proof.response)
        self.assertFalse(verify(self.public, self.context, tampered))

    def test_other_context_rejected(self):
        proof = prove(self.secret, self.public, self.context)
        self.assertFalse(verify(self.public, self.context + "|x", proof))

    def test_wrong_public_key_rejected(self):
        proof = prove(self.secret, self.public, self.context)
        self.assertFalse(verify(public_key(self.secret + 1),
                                self.context, proof))

    def test_challenge_depends_on_commitment(self):
        proof = prove(self.secret, self.public, self.context)
        other = challenge((proof.commitment * 3) % 2_147_483_647,
                          self.public, self.context)
        self.assertNotEqual(proof.challenge, other)

    def test_simulator_transcript(self):
        simulated = simulate(self.public, self.context)
        # El simulador satisface la ecuacion algebraica interactiva; el
        # challenge no se deriva por Fiat-Shamir, por eso se usa
        # verify_interactive y no verify.
        self.assertTrue(verify_interactive(self.public, simulated))

    def test_proof_size_constant(self):
        proof = prove(self.secret, self.public, self.context)
        self.assertEqual(proof_size_bytes(proof), 12)
        self.assertEqual(len(serialize_proof(proof)), 12)

    def test_demo_instance_proof(self):
        instance = demo_instance()
        proof = prove(instance.witness.secret,
                      instance.public.public_key,
                      instance.context)
        self.assertTrue(verify(instance.public.public_key,
                               instance.context, proof))


class TestInstanceFactory(unittest.TestCase):
    def test_demo_consistent(self):
        instance = demo_instance()
        self.assertTrue(validate_direct(instance.public, instance.witness))
        self.assertEqual(instance.public.public_tag, 141897517)
        self.assertEqual(instance.public.public_key, 1178774112)

    def test_make_ticket_is_valid(self):
        instance = make_ticket(123456, 999, 5, 100, 3)
        self.assertTrue(validate_direct(instance.public, instance.witness))


if __name__ == "__main__":
    unittest.main()
