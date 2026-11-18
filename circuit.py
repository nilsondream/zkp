"""
Circuitos aritmeticos educativos para validacion de boletos turisticos.

Este prototipo NO es un sistema criptografico de produccion.
Modela un circuito sobre un campo finito y una representacion R1CS completa
(con variables auxiliares para la restriccion de rango).

Se ofrecen dos alternativas comparables:

  A) Evaluacion directa del circuito (``validate_circuit`` / ``validate_direct``).
  B) Construccion y evaluacion de un sistema R1CS (``build_r1cs`` +
     ``evaluate_r1cs`` / ``validate_r1cs``).

Ambas deben aceptar exactamente las mismas instancias y producir el mismo
resultado; esa equivalencia se comprueba en las pruebas automatizadas.
"""

from dataclasses import dataclass
from typing import Dict, List, Mapping, Tuple

# Primo de Mersenne; suficiente para el prototipo educativo.
FIELD = 2_147_483_647

# Nombre de la senal constante 1 del sistema R1CS.
ONE = "one"


def mod(x: int) -> int:
    """Normaliza un entero al campo finito educativo."""
    return x % FIELD


@dataclass(frozen=True)
class TicketPublic:
    ticket_id: int
    attraction_code: int
    issue_day: int
    validity_days: int
    public_tag: int
    public_key: int


@dataclass(frozen=True)
class TicketWitness:
    secret: int


@dataclass(frozen=True)
class R1CSConstraint:
    """
    Una restriccion R1CS: (A . z) * (B . z) - (C . z) = 0.

    Cada combinacion lineal es un diccionario ``nombre_senal -> coeficiente``.
    """

    name: str
    A: Mapping[str, int]
    B: Mapping[str, int]
    C: Mapping[str, int]


def ticket_tag(secret: int, ticket_id: int, attraction_code: int,
               issue_day: int, validity_days: int) -> int:
    """
    Etiqueta algebraica educativa:
    tag = secret + 7*ticket_id + 11*attraction + 13*issue_day + 17*validity
    """
    return mod(
        secret
        + 7 * ticket_id
        + 11 * attraction_code
        + 13 * issue_day
        + 17 * validity_days
    )


# ---------------------------------------------------------------------------
# Alternativa A: evaluacion directa
# ---------------------------------------------------------------------------
def validate_direct(public: TicketPublic, witness: TicketWitness) -> bool:
    """
    Evalua el circuito aritmetico del boleto directamente.

    Restricciones educativas:
      1) secret * 1 = secret
      2) tag(datos publicos, secret) = public_tag
      3) 1 <= validity_days <= 10
    """
    s = mod(witness.secret)

    # Compuerta de identidad del witness.
    r1 = mod(s * 1 - s) == 0

    # Compuerta principal: relacion algebraica publica/privada.
    expected = ticket_tag(
        s,
        public.ticket_id,
        public.attraction_code,
        public.issue_day,
        public.validity_days,
    )
    r2 = expected == mod(public.public_tag)

    # Restriccion de rango del prototipo (el BTC real tiene reglas por modalidad).
    r3 = 1 <= public.validity_days <= 10

    return r1 and r2 and r3


# Alias conservado por compatibilidad con la Entrega 1.
validate_circuit = validate_direct


# ---------------------------------------------------------------------------
# Alternativa B: sistema R1CS
# ---------------------------------------------------------------------------
def range_signal_names() -> List[str]:
    """Nombres de las senales auxiliares usadas por la restriccion de rango."""
    return [f"range_{i}" for i in range(1, 11)]


def build_r1cs(public: TicketPublic) -> List[R1CSConstraint]:
    """
    Construye el sistema R1CS simbolico completo del boleto.

    Filas:
      - ``witness_identity``: secret * 1 = secret
      - ``ticket_tag``: 1 * (secret + 7*ticket_id + ... + 17*validity) = public_tag
      - ``range_init``:      range_1 = validity_days - 1
      - ``range_step_i``:    range_i = range_(i-1) * (validity_days - i), i=2..10
      - ``range_check``:     range_10 = 0

    La restriccion de rango se expresa como el producto
        prod_{i=1..10} (validity_days - i) = 0,
    que en un campo (dominio de integridad) equivale a 1 <= validity_days <= 10.
    Esta codificacion es la misma que usa el circuito Circom del proyecto.

    ``public`` se acepta por simetria con la evaluacion directa; el sistema
    solo depende de la estructura, no de los valores concretos.
    """
    constraints: List[R1CSConstraint] = [
        R1CSConstraint(
            name="witness_identity",
            A={ "secret": 1 },
            B={ ONE: 1 },
            C={ "secret": 1 },
        ),
        R1CSConstraint(
            name="ticket_tag",
            A={ ONE: 1 },
            B={
                "secret": 1,
                "ticket_id": 7,
                "attraction_code": 11,
                "issue_day": 13,
                "validity_days": 17,
            },
            C={ "public_tag": 1 },
        ),
        R1CSConstraint(
            name="range_init",
            A={ "validity_days": 1, ONE: -1 },
            B={ ONE: 1 },
            C={ "range_1": 1 },
        ),
    ]

    for i in range(2, 11):
        constraints.append(
            R1CSConstraint(
                name=f"range_step_{i}",
                A={ f"range_{i - 1}": 1 },
                B={ "validity_days": 1, ONE: -i },
                C={ f"range_{i}": 1 },
            )
        )

    constraints.append(
        R1CSConstraint(
            name="range_check",
            A={ "range_10": 1 },
            B={ ONE: 1 },
            C={},
        )
    )

    return constraints


def build_assignment(public: TicketPublic,
                     witness: TicketWitness) -> Dict[str, int]:
    """
    Genera la asignacion completa de senales (publicas, privadas y auxiliares).

    Las senales auxiliares se calculan con la recurrencia del circuito; en un
    sistema real (p. ej. Circom) esta asignacion la produce el generador de
    witness.
    """
    assignment: Dict[str, int] = {
        ONE: 1,
        "secret": mod(witness.secret),
        "ticket_id": mod(public.ticket_id),
        "attraction_code": mod(public.attraction_code),
        "issue_day": mod(public.issue_day),
        "validity_days": mod(public.validity_days),
        "public_tag": mod(public.public_tag),
    }

    acc = mod(public.validity_days - 1)
    assignment["range_1"] = acc
    for i in range(2, 11):
        acc = mod(acc * (public.validity_days - i))
        assignment[f"range_{i}"] = acc

    return assignment


def linear_combination(terms: Mapping[str, int],
                       assignment: Mapping[str, int]) -> int:
    """Evalua una combinacion lineal en el campo educativo."""
    total = 0
    for signal, coefficient in terms.items():
        try:
            total += coefficient * assignment[signal]
        except KeyError as exc:  # pragma: no cover - error de uso
            raise KeyError(f"senal sin asignacion: {signal}") from exc
    return total % FIELD


def evaluate_r1cs(constraints: List[R1CSConstraint],
                  assignment: Mapping[str, int]) -> Tuple[bool, List[Tuple[str, bool]]]:
    """
    Evalua todas las filas A*B-C=0.

    Devuelve ``(todas_satisfechas, [(nombre, satisfecha), ...])``.
    Costo temporal O(m * nnz) y espacial O(m) para el detalle de resultados.
    """
    detail: List[Tuple[str, bool]] = []
    for constraint in constraints:
        lhs = (linear_combination(constraint.A, assignment)
               * linear_combination(constraint.B, assignment)) % FIELD
        rhs = linear_combination(constraint.C, assignment)
        detail.append((constraint.name, (lhs - rhs) % FIELD == 0))
    return all(ok for _, ok in detail), detail


def validate_r1cs(public: TicketPublic, witness: TicketWitness) -> bool:
    """Alternativa B: valida una instancia construyendo y evaluando el R1CS."""
    constraints = build_r1cs(public)
    assignment = build_assignment(public, witness)
    ok, _ = evaluate_r1cs(constraints, assignment)
    return ok


ALGORITHMS = {
    "directo": validate_direct,
    "r1cs": validate_r1cs,
}


def validate_with(algorithm: str, public: TicketPublic,
                  witness: TicketWitness) -> bool:
    """Interfaz comun para seleccionar la alternativa de evaluacion."""
    try:
        evaluator = ALGORITHMS[algorithm]
    except KeyError as exc:
        raise ValueError(
            f"algoritmo desconocido: {algorithm!r}; use {sorted(ALGORITHMS)}"
        ) from exc
    return evaluator(public, witness)


def r1cs_stats(constraints: List[R1CSConstraint]) -> Dict[str, int]:
    """Metricas estructurales utiles para el analisis de complejidad."""
    nonzeros = sum(
        len(c.A) + len(c.B) + len(c.C) for c in constraints
    )
    signals = set()
    for c in constraints:
        signals.update(c.A)
        signals.update(c.B)
        signals.update(c.C)
    return {
        "constraints": len(constraints),
        "nonzeros": nonzeros,
        "signals": len(signals),
    }
