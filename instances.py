"""
Generacion y persistencia de instancias reproducibles de boletos turisticos.

Cada instancia contiene datos publicos, el witness privado (secreto) y el
contexto usado por la prueba Schnorr. Los archivos JSON permiten repetir los
experimentos con la misma semilla.
"""

from __future__ import annotations

import json
import random
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Sequence

from circuit import FIELD, TicketPublic, TicketWitness, ticket_tag
from zk_schnorr import public_key

# Cotas del prototipo. Se eligen para que la etiqueta lineal siempre sea menor
# que FIELD y, por tanto, no se reduzca modulo FIELD. Esto permite reutilizar
# exactamente los mismos valores en el circuito Circom (BN254).
TICKET_ID_MAX = 99_999_999
ATTRACTION_MAX = 99
ISSUE_DAY_MAX = 365
VALIDITY_MAX = 10
SECRET_MAX = 2_000_000

VALIDATION_ALGORITHMS = ("directo", "r1cs")


def build_context(public: TicketPublic) -> str:
    return (
        f"CUSCO|ticket={public.ticket_id}|"
        f"attraction={public.attraction_code}|day={public.issue_day}"
    )


@dataclass(frozen=True)
class TicketInstance:
    public: TicketPublic
    witness: TicketWitness
    context: str
    label: str = "valida"

    @property
    def is_valid(self) -> bool:
        return self.label == "valida"

    def to_dict(self) -> Dict:
        return {
            "label": self.label,
            "public": {
                "ticket_id": self.public.ticket_id,
                "attraction_code": self.public.attraction_code,
                "issue_day": self.public.issue_day,
                "validity_days": self.public.validity_days,
                "public_tag": self.public.public_tag,
                "public_key": self.public.public_key,
            },
            "witness": {"secret": self.witness.secret},
            "context": self.context,
        }

    @classmethod
    def from_dict(cls, data: Dict) -> "TicketInstance":
        pub = data["public"]
        return cls(
            public=TicketPublic(
                ticket_id=int(pub["ticket_id"]),
                attraction_code=int(pub["attraction_code"]),
                issue_day=int(pub["issue_day"]),
                validity_days=int(pub["validity_days"]),
                public_tag=int(pub["public_tag"]),
                public_key=int(pub["public_key"]),
            ),
            witness=TicketWitness(int(data["witness"]["secret"])),
            context=str(data.get("context", "")),
            label=str(data.get("label", "valida")),
        )


def make_ticket(secret: int, ticket_id: int, attraction_code: int,
                issue_day: int, validity_days: int,
                label: str = "valida") -> TicketInstance:
    """Construye un boleto coherente (tag y clave publica derivados)."""
    public = TicketPublic(
        ticket_id=ticket_id,
        attraction_code=attraction_code,
        issue_day=issue_day,
        validity_days=validity_days,
        public_tag=ticket_tag(secret, ticket_id, attraction_code,
                              issue_day, validity_days),
        public_key=public_key(secret),
    )
    return TicketInstance(
        public=public,
        witness=TicketWitness(secret),
        context=build_context(public),
        label=label,
    )


def demo_instance() -> TicketInstance:
    """Instancia fija de demostracion (coincide con ejemplo_manual.md)."""
    return make_ticket(
        secret=73129,
        ticket_id=20260081,
        attraction_code=1,
        issue_day=280,
        validity_days=10,
    )


def random_instance(rng: random.Random) -> TicketInstance:
    """Instancia valida aleatoria con las cotas del prototipo."""
    return make_ticket(
        secret=rng.randint(1, SECRET_MAX),
        ticket_id=rng.randint(1, TICKET_ID_MAX),
        attraction_code=rng.randint(1, ATTRACTION_MAX),
        issue_day=rng.randint(1, ISSUE_DAY_MAX),
        validity_days=rng.randint(1, VALIDITY_MAX),
    )


def tamper_secret(instance: TicketInstance) -> TicketInstance:
    """Copia con secreto alterado pero manteniendo los datos publicos."""
    return TicketInstance(
        public=instance.public,
        witness=TicketWitness(instance.witness.secret + 1),
        context=instance.context,
        label="secreto_incorrecto",
    )


def tamper_validity(instance: TicketInstance, validity_days: int = 11) -> TicketInstance:
    """
    Copia con vigencia fuera de rango y etiqueta recalculada.

    Se recalcula la etiqueta para aislar la restriccion de rango: aunque la
    ecuacion lineal se cumpla, el circuito debe rechazar la instancia.
    """
    secret = instance.witness.secret
    public = TicketPublic(
        ticket_id=instance.public.ticket_id,
        attraction_code=instance.public.attraction_code,
        issue_day=instance.public.issue_day,
        validity_days=validity_days,
        public_tag=ticket_tag(
            secret,
            instance.public.ticket_id,
            instance.public.attraction_code,
            instance.public.issue_day,
            validity_days,
        ),
        public_key=instance.public.public_key,
    )
    return TicketInstance(
        public=public,
        witness=TicketWitness(secret),
        context=build_context(public),
        label="vigencia_fuera_de_rango",
    )


def tamper_tag(instance: TicketInstance, delta: int = 1) -> TicketInstance:
    """Copia con etiqueta publica alterada."""
    public = TicketPublic(
        ticket_id=instance.public.ticket_id,
        attraction_code=instance.public.attraction_code,
        issue_day=instance.public.issue_day,
        validity_days=instance.public.validity_days,
        public_tag=(instance.public.public_tag + delta) % FIELD,
        public_key=instance.public.public_key,
    )
    return TicketInstance(
        public=public,
        witness=instance.witness,
        context=instance.context,
        label="tag_alterado",
    )


def generate_dataset(n: int, seed: int,
                     invalid_ratio: float = 0.0) -> List[TicketInstance]:
    """
    Genera ``n`` instancias reproducibles.

    ``invalid_ratio`` controla la fraccion de instancias manipuladas
    (secreto incorrecto, vigencia fuera de rango o etiqueta alterada).
    """
    rng = random.Random(seed)
    dataset: List[TicketInstance] = []
    for i in range(n):
        instance = random_instance(rng)
        if invalid_ratio > 0 and rng.random() < invalid_ratio:
            kind = i % 3
            if kind == 0:
                instance = tamper_secret(instance)
            elif kind == 1:
                instance = tamper_validity(instance, validity_days=11)
            else:
                instance = tamper_tag(instance)
        dataset.append(instance)
    return dataset


def save_instances(path: str | Path, instances: Sequence[TicketInstance]) -> None:
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "field": FIELD,
        "count": len(instances),
        "instances": [instance.to_dict() for instance in instances],
    }
    path.write_text(json.dumps(payload, indent=2, ensure_ascii=False),
                    encoding="utf-8")


def load_instances(path: str | Path) -> List[TicketInstance]:
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    if isinstance(data, list):  # compatibilidad con archivos simples
        items = data
    else:
        items = data["instances"]
    return [TicketInstance.from_dict(item) for item in items]


def circom_input(instance: TicketInstance) -> Dict[str, int]:
    """Entrada JSON con los nombres de senales usados por ticket.circom."""
    pub = instance.public
    return {
        "secret": instance.witness.secret,
        "ticketId": pub.ticket_id,
        "attractionCode": pub.attraction_code,
        "issueDay": pub.issue_day,
        "validityDays": pub.validity_days,
        "publicTag": pub.public_tag,
    }
