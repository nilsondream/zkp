"""Esquemas de entrada y validacion de rangos para la API educativa."""

from __future__ import annotations

from typing import List, Literal, Optional

from pydantic import BaseModel, Field, field_validator

Algorithm = Literal["directo", "r1cs"]

# Cotas del prototipo (coinciden con instances.py y circuit.FIELD).
FIELD_MAX = 2_147_483_646


class TicketInput(BaseModel):
    """Datos de un boleto para vista previa, validacion o inspeccion R1CS.

    ``public_tag`` y ``public_key`` son opcionales. Si se omiten, la API los
    deriva de forma coherente con el secreto (modo "boleto coherente"). Si se
    envian, se usan tal cual llegan (modo "boleto recibido"), lo que permite
    demostrar rechazos por etiqueta o clave publica inconsistentes.
    """

    secret: int = Field(default=73129, ge=1, le=2_000_000,
                        description="Witness privado del titular (no se registra).")
    ticket_id: int = Field(default=20260081, ge=1, le=99_999_999)
    attraction_code: int = Field(default=1, ge=1, le=99)
    issue_day: int = Field(default=280, ge=1, le=365)
    validity_days: int = Field(
        default=10, ge=0, le=20,
        description="Vigencia declarada. El circuito exige 1 <= v <= 10.")
    public_tag: Optional[int] = Field(default=None, ge=0, le=FIELD_MAX)
    public_key: Optional[int] = Field(default=None, ge=1, le=FIELD_MAX)
    algorithm: Algorithm = "r1cs"
    with_simulation: bool = True


class BenchmarkRequest(BaseModel):
    sizes: List[int] = Field(
        default_factory=lambda: [10, 50, 100, 500, 1000],
        min_length=1, max_length=8,
        description="Tamano de lote por experimento (1..5000).")
    repetitions: int = Field(default=3, ge=1, le=10)
    seed: int = Field(default=2026, ge=0, le=2_147_483_647)

    @field_validator("sizes")
    @classmethod
    def _check_sizes(cls, values: List[int]) -> List[int]:
        for n in values:
            if n < 1 or n > 5000:
                raise ValueError("cada tamano de lote debe estar entre 1 y 5000")
        return values
