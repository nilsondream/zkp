"""
Flujo integrado de validacion de un boleto turistico.

Conecta las tres capas del prototipo:
  1. evaluacion del circuito (alternativa ``directo`` o ``r1cs``),
  2. prueba de conocimiento tipo Schnorr con Fiat-Shamir,
  3. evidencia pedagogica del simulador HVZK.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import List, Optional, Tuple

from circuit import validate_with
from instances import TicketInstance
from zk_schnorr import (SchnorrProof, proof_size_bytes, prove, simulate,
                        verify, verify_interactive)


@dataclass(frozen=True)
class ValidationResult:
    algorithm: str
    circuit_ok: bool
    proof_ok: bool
    simulated_ok: bool
    accepted: bool
    proof_size: int
    proof: Optional[SchnorrProof] = None
    simulated: Optional[SchnorrProof] = None

    def as_dict(self) -> dict:
        return {
            "algorithm": self.algorithm,
            "circuit_ok": self.circuit_ok,
            "proof_ok": self.proof_ok,
            "simulated_ok": self.simulated_ok,
            "accepted": self.accepted,
            "proof_size": self.proof_size,
            "proof": None if self.proof is None else {
                "commitment": self.proof.commitment,
                "challenge": self.proof.challenge,
                "response": self.proof.response,
            },
            "simulated": None if self.simulated is None else {
                "commitment": self.simulated.commitment,
                "challenge": self.simulated.challenge,
                "response": self.simulated.response,
            },
        }


def validate_instance(instance: TicketInstance, algorithm: str = "directo",
                      with_simulation: bool = True) -> ValidationResult:
    """
    Ejecuta el flujo completo sobre una instancia.

    La prueba solo se genera si el circuito es valido, replicando el
    comportamiento de un punto de control real.
    """
    circuit_ok = validate_with(algorithm, instance.public, instance.witness)

    proof_ok = False
    simulated_ok = False
    size = 0
    proof_obj: Optional[SchnorrProof] = None
    simulated_obj: Optional[SchnorrProof] = None

    if circuit_ok:
        proof_obj = prove(instance.witness.secret,
                          instance.public.public_key,
                          instance.context)
        proof_ok = verify(instance.public.public_key, instance.context,
                          proof_obj)
        size = proof_size_bytes(proof_obj)
        if with_simulation:
            simulated_obj = simulate(instance.public.public_key,
                                     instance.context)
            simulated_ok = verify_interactive(instance.public.public_key,
                                              simulated_obj)

    return ValidationResult(
        algorithm=algorithm,
        circuit_ok=circuit_ok,
        proof_ok=proof_ok,
        simulated_ok=simulated_ok,
        accepted=circuit_ok and proof_ok,
        proof_size=size,
        proof=proof_obj,
        simulated=simulated_obj,
    )


def compare_algorithms(instance: TicketInstance,
                       algorithms: Tuple[str, ...] = ("directo", "r1cs")
                       ) -> List[Tuple[str, bool]]:
    """Evalua la misma instancia con cada alternativa disponible."""
    return [
        (algorithm, validate_with(algorithm, instance.public, instance.witness))
        for algorithm in algorithms
    ]
