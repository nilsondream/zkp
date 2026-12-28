"""Servicios de la API: adaptan el nucleo algoritmico a respuestas JSON.

No contienen logica criptografica propia: reutilizan ``circuit``,
``instances``, ``pipeline``, ``zk_schnorr`` y ``benchmark``.
"""

from __future__ import annotations

import csv
import json
import re
import shutil
import statistics
import subprocess
import time
from dataclasses import replace
from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence

from benchmark import (
    CSV_FIELDS,
    DEFAULT_SEED,
    DEFAULT_SIZES,
    run_all,
)
from circuit import (
    FIELD,
    TicketPublic,
    TicketWitness,
    build_assignment,
    build_r1cs,
    evaluate_r1cs,
    linear_combination,
    r1cs_stats,
    validate_with,
)
from instances import (
    TicketInstance,
    build_context,
    demo_instance,
    generate_dataset,
    make_ticket,
    tamper_secret,
    tamper_tag,
    tamper_validity,
)
from pipeline import validate_instance
from zk_schnorr import (
    G,
    P,
    Q,
    SchnorrProof,
    challenge as schnorr_challenge,
    proof_size_bytes,
    prove,
    public_key,
    simulate,
    verify,
    verify_interactive,
)

from .schemas import BenchmarkRequest, TicketInput

ROOT = Path(__file__).resolve().parents[1]
CIRCOM_DIR = ROOT / "circom"
CIRCOM_BUILD = CIRCOM_DIR / "build"
RESULTS_CSV = ROOT / "resultados" / "experimentos.csv"

ALGORITHMS = ("directo", "r1cs")
MAX_BATCH_BYTES = 5 * 1024 * 1024
MAX_BATCH_INSTANCES = 2000

PUBLIC_SIGNALS = [
    "ticket_id", "attraction_code", "issue_day", "validity_days",
    "public_tag", "public_key",
]
DATA_SIGNALS = [
    "ticket_id", "attraction_code", "issue_day", "validity_days",
    "public_tag",
]


# ---------------------------------------------------------------------------
# Representacion
# ---------------------------------------------------------------------------
def public_dict(pub: TicketPublic) -> Dict[str, int]:
    return {
        "ticket_id": pub.ticket_id,
        "attraction_code": pub.attraction_code,
        "issue_day": pub.issue_day,
        "validity_days": pub.validity_days,
        "public_tag": pub.public_tag,
        "public_key": pub.public_key,
    }


def proof_dict(proof: Optional[SchnorrProof], public_value: Optional[int] = None,
               context: Optional[str] = None) -> Optional[Dict[str, Any]]:
    """Serializa un transcript y, si se indica, muestra la ecuacion de verificacion."""
    if proof is None:
        return None
    data: Dict[str, Any] = {
        "commitment": proof.commitment,
        "challenge": proof.challenge,
        "response": proof.response,
        "size_bytes": proof_size_bytes(proof),
    }
    if public_value is not None:
        left = pow(G, proof.response, P)
        right = (proof.commitment * pow(public_value, proof.challenge, P)) % P
        data["g_pow_z"] = left
        data["u_h_pow_c"] = right
        data["equation_ok"] = left == right
    if public_value is not None and context is not None:
        expected_c = schnorr_challenge(proof.commitment, public_value, context)
        data["expected_challenge"] = expected_c
        data["challenge_ok"] = expected_c == proof.challenge
        data["verify_ok"] = verify(public_value, context, proof)
    return data


def build_instance(data: TicketInput) -> TicketInstance:
    """Construye la instancia a partir del formulario de la API."""
    if data.public_tag is None:
        instance = make_ticket(
            data.secret, data.ticket_id, data.attraction_code,
            data.issue_day, data.validity_days,
        )
        if data.public_key is not None:
            instance = replace(
                instance,
                public=replace(instance.public, public_key=data.public_key),
            )
        return instance

    pub = TicketPublic(
        ticket_id=data.ticket_id,
        attraction_code=data.attraction_code,
        issue_day=data.issue_day,
        validity_days=data.validity_days,
        public_tag=data.public_tag % FIELD,
        public_key=(data.public_key if data.public_key is not None
                    else public_key(data.secret)),
    )
    return TicketInstance(
        public=pub,
        witness=TicketWitness(data.secret),
        context=build_context(pub),
        label="recibido",
    )


# ---------------------------------------------------------------------------
# R1CS
# ---------------------------------------------------------------------------
def _format_terms(terms: Dict[str, int]) -> str:
    if not terms:
        return "0"
    parts: List[str] = []
    for name, coefficient in terms.items():
        if coefficient == 1:
            parts.append(name)
        elif coefficient == -1:
            parts.append(f"-{name}")
        elif coefficient < 0:
            parts.append(f"- {abs(coefficient)}*{name}")
        else:
            parts.append(f"{coefficient}*{name}")
    return " + ".join(parts).replace("+ - ", "- ")


def inspect_r1cs(public: TicketPublic, witness: TicketWitness) -> Dict[str, Any]:
    """Construye, asigna y evalua el sistema R1CS con detalle fila por fila."""
    constraints = build_r1cs(public)
    assignment = build_assignment(public, witness)
    satisfied, detail = evaluate_r1cs(constraints, assignment)

    rows: List[Dict[str, Any]] = []
    for constraint in constraints:
        a_val = linear_combination(constraint.A, assignment)
        b_val = linear_combination(constraint.B, assignment)
        c_val = linear_combination(constraint.C, assignment)
        lhs = (a_val * b_val) % FIELD
        diff = (lhs - c_val) % FIELD
        rows.append({
            "name": constraint.name,
            "A": dict(constraint.A),
            "B": dict(constraint.B),
            "C": dict(constraint.C),
            "A_expr": _format_terms(dict(constraint.A)),
            "B_expr": _format_terms(dict(constraint.B)),
            "C_expr": _format_terms(dict(constraint.C)),
            "A_value": a_val,
            "B_value": b_val,
            "C_value": c_val,
            "lhs": lhs,
            "rhs": c_val,
            "difference": diff,
            "satisfied": diff == 0,
        })

    stats = r1cs_stats(constraints)
    return {
        "constraints": stats["constraints"],
        "nonzeros": stats["nonzeros"],
        "signals": stats["signals"],
        "satisfied": satisfied,
        "rows": rows,
        "assignment": assignment,
        "signal_groups": {
            "constant": ["one"],
            "public": DATA_SIGNALS,
            "private": ["secret"],
            "auxiliary": [f"range_{i}" for i in range(1, 11)],
        },
        "field": FIELD,
        "failed_rows": [row["name"] for row in rows if not row["satisfied"]],
    }


# ---------------------------------------------------------------------------
# Vista previa y validacion
# ---------------------------------------------------------------------------
def preview_ticket(data: TicketInput) -> Dict[str, Any]:
    instance = build_instance(data)
    return {
        "public": public_dict(instance.public),
        "context": instance.context,
        "derived_tag": data.public_tag is None,
        "derived_public_key": data.public_key is None,
        "validity_in_range": 1 <= instance.public.validity_days <= 10,
    }


def validation_payload(instance: TicketInstance, algorithm: str,
                       with_simulation: bool) -> Dict[str, Any]:
    started = time.perf_counter()
    result = validate_instance(instance, algorithm=algorithm,
                               with_simulation=with_simulation)
    validation_ms = (time.perf_counter() - started) * 1000.0

    comparison: Dict[str, Dict[str, Any]] = {}
    for name in ALGORITHMS:
        t0 = time.perf_counter()
        ok = validate_with(name, instance.public, instance.witness)
        comparison[name] = {
            "circuit_ok": ok,
            "time_ms": (time.perf_counter() - t0) * 1000.0,
        }

    r1cs = inspect_r1cs(instance.public, instance.witness)
    pub_key = instance.public.public_key
    proof_data = proof_dict(result.proof, pub_key, instance.context)
    simulated_data = proof_dict(result.simulated, pub_key, instance.context)

    if result.accepted:
        reason = "El circuito es valido y la prueba Schnorr verifica."
    elif not result.circuit_ok:
        reason = (
            "El circuito rechaza la instancia: "
            + ", ".join(r1cs["failed_rows"])
            + "."
        )
    elif not result.proof_ok:
        reason = ("El circuito es valido pero la prueba Schnorr no verifica "
                  "para la clave publica y el contexto dados.")
    else:
        reason = "La instancia no fue aceptada."

    return {
        "algorithm": algorithm,
        "with_simulation": with_simulation,
        "public": public_dict(instance.public),
        "context": instance.context,
        "label": instance.label,
        "circuit_ok": result.circuit_ok,
        "proof_ok": result.proof_ok,
        "simulated_ok": result.simulated_ok,
        "accepted": result.accepted,
        "decision": "ACEPTAR" if result.accepted else "RECHAZAR",
        "proof_size": result.proof_size,
        "proof": proof_data,
        "simulated": simulated_data,
        "comparison": comparison,
        "r1cs": r1cs,
        "validity_in_range": 1 <= instance.public.validity_days <= 10,
        "timings_ms": {"validation": validation_ms},
        "reason": reason,
        "witness_hidden": True,
        "educational_warning": (
            "Prototipo educativo: parametros pequenos y etiqueta lineal. "
            "No usar para boletos reales."
        ),
    }


def validate_request(data: TicketInput) -> Dict[str, Any]:
    instance = build_instance(data)
    return validation_payload(instance, data.algorithm, data.with_simulation)


def inspect_request(data: TicketInput) -> Dict[str, Any]:
    instance = build_instance(data)
    return {
        "public": public_dict(instance.public),
        "context": instance.context,
        "valid_direct": validate_with("directo", instance.public,
                                      instance.witness),
        "valid_r1cs": validate_with("r1cs", instance.public, instance.witness),
        "r1cs": inspect_r1cs(instance.public, instance.witness),
        "witness_hidden": True,
    }


# ---------------------------------------------------------------------------
# Casos adversos
# ---------------------------------------------------------------------------
CASE_DEFS: List[Dict[str, Any]] = [
    {
        "id": "valido",
        "number": 1,
        "title": "Boleto autentico",
        "subtitle": "El titular conoce su secreto y el boleto cumple la vigencia.",
        "attacker": "Ninguno: es el caso base de completitud.",
        "expected": "ACEPTAR",
        "expected_accepted": True,
        "tone": "ok",
        "explanation": (
            "El circuito acepta las 13 restricciones y la prueba Schnorr "
            "verifica con la clave publica del titular."
        ),
    },
    {
        "id": "secreto_incorrecto",
        "number": 2,
        "title": "Secreto incorrecto",
        "subtitle": "Se presenta el boleto con un secreto que no corresponde (secret + 1).",
        "attacker": "Suplantador que no conoce el witness del titular.",
        "expected": "RECHAZAR",
        "expected_accepted": False,
        "tone": "bad",
        "explanation": (
            "La fila ticket_tag deja de cumplirse: la etiqueta publica ya no "
            "coincide con la ecuacion lineal del circuito."
        ),
    },
    {
        "id": "vigencia_fuera_de_rango",
        "number": 3,
        "title": "Vigencia fuera de rango",
        "subtitle": "El boleto declara 11 dias de vigencia y recalcula su etiqueta.",
        "attacker": "Boleto emitido con una vigencia no permitida (1..10).",
        "expected": "RECHAZAR",
        "expected_accepted": False,
        "tone": "bad",
        "explanation": (
            "La ecuacion lineal se cumple, pero la restriccion de rango "
            "producto_{i=1..10}(v - i) = 0 falla en range_check."
        ),
    },
    {
        "id": "prueba_alterada",
        "number": 4,
        "title": "Prueba alterada",
        "subtitle": "Una prueba bien formada pero con la respuesta z modificada (+1).",
        "attacker": "Intermediario que intenta modificar la prueba en transito.",
        "expected": "RECHAZAR",
        "expected_accepted": False,
        "tone": "bad",
        "explanation": (
            "El reto Fiat-Shamir coincide, pero la ecuacion g^z = u * h^c "
            "deja de cumplirse al alterar z."
        ),
    },
    {
        "id": "contexto_alterado",
        "number": 5,
        "title": "Contexto alterado",
        "subtitle": "La prueba se genero para un contexto y se verifica en otro distinto.",
        "attacker": "Reutilizacion de una prueba valida fuera de su contexto.",
        "expected": "RECHAZAR",
        "expected_accepted": False,
        "tone": "bad",
        "explanation": (
            "El reto se recalcula con el contexto nuevo y ya no coincide con "
            "el challenge de la prueba; la verificacion rechaza."
        ),
    },
]

_CASE_BY_ID = {case["id"]: case for case in CASE_DEFS}


def _case_payload(instance: TicketInstance, case: Dict[str, Any],
                  algorithm: str, with_simulation: bool,
                  context_used: Optional[str] = None,
                  proof_override: Optional[SchnorrProof] = None,
                  simulated_override: Optional[SchnorrProof] = None,
                  proof_ok_override: Optional[bool] = None,
                  simulated_ok_override: Optional[bool] = None,
                  circuit_ok_override: Optional[bool] = None,
                  accepted_override: Optional[bool] = None,
                  context_original: Optional[str] = None,
                  note: str = "") -> Dict[str, Any]:
    context = context_used if context_used is not None else instance.context
    circuit_ok = (validate_with(algorithm, instance.public, instance.witness)
                  if circuit_ok_override is None else circuit_ok_override)
    r1cs = inspect_r1cs(instance.public, instance.witness)
    comparison = {}
    for name in ALGORITHMS:
        t0 = time.perf_counter()
        ok = validate_with(name, instance.public, instance.witness)
        comparison[name] = {
            "circuit_ok": ok,
            "time_ms": (time.perf_counter() - t0) * 1000.0,
        }

    if proof_override is not None:
        proof = proof_override
        proof_ok = (verify(instance.public.public_key, context, proof)
                    if proof_ok_override is None else proof_ok_override)
        simulated = simulated_override
        simulated_ok = (verify_interactive(instance.public.public_key, simulated)
                        if simulated is not None and simulated_ok_override is None
                        else bool(simulated_ok_override))
        proof_size = proof_size_bytes(proof)
    else:
        result = validate_instance(instance, algorithm=algorithm,
                                   with_simulation=with_simulation)
        circuit_ok = result.circuit_ok if circuit_ok_override is None else circuit_ok
        proof = result.proof
        proof_ok = result.proof_ok
        simulated = result.simulated
        simulated_ok = result.simulated_ok
        proof_size = result.proof_size
        if proof is None and simulated is None:
            proof = None

    accepted = ((circuit_ok and proof_ok) if accepted_override is None
                else accepted_override)
    if accepted:
        reason = "La instancia satisface el circuito y la prueba verifica."
    elif not circuit_ok:
        reason = ("Circuito invalido: fallan " + ", ".join(r1cs["failed_rows"])
                  + ".")
    else:
        reason = case["explanation"]

    payload = {
        "case": case,
        "algorithm": algorithm,
        "with_simulation": with_simulation,
        "public": public_dict(instance.public),
        "context": context,
        "context_original": context_original or instance.context,
        "label": instance.label,
        "circuit_ok": circuit_ok,
        "proof_ok": proof_ok,
        "simulated_ok": simulated_ok,
        "accepted": accepted,
        "decision": "ACEPTAR" if accepted else "RECHAZAR",
        "expected": case["expected"],
        "expected_accepted": case["expected_accepted"],
        "passed": accepted == case["expected_accepted"],
        "proof_size": proof_size,
        "proof": proof_dict(proof, instance.public.public_key, context),
        "simulated": proof_dict(simulated, instance.public.public_key, context),
        "comparison": comparison,
        "r1cs": r1cs,
        "failed_constraints": r1cs["failed_rows"],
        "timings_ms": {},
        "reason": reason,
        "note": note,
        "validity_in_range": 1 <= instance.public.validity_days <= 10,
        "witness_hidden": True,
    }
    return payload


def list_cases() -> Dict[str, Any]:
    return {"cases": CASE_DEFS}


def run_case(case_id: str, algorithm: str = "r1cs",
             with_simulation: bool = True) -> Dict[str, Any]:
    if case_id not in _CASE_BY_ID:
        raise KeyError(case_id)
    case = _CASE_BY_ID[case_id]
    demo = demo_instance()

    if case_id == "valido":
        return _case_payload(demo, case, algorithm, with_simulation)
    if case_id == "secreto_incorrecto":
        return _case_payload(tamper_secret(demo), case, algorithm,
                             with_simulation)
    if case_id == "vigencia_fuera_de_rango":
        return _case_payload(tamper_validity(demo, validity_days=11), case,
                             algorithm, with_simulation)

    # Casos donde el circuito SI es valido pero la prueba se manipula.
    original = prove(demo.witness.secret, demo.public.public_key, demo.context)
    if case_id == "prueba_alterada":
        tampered = SchnorrProof(
            original.commitment, original.challenge,
            (original.response + 1) % Q,
        )
        return _case_payload(
            demo, case, algorithm, with_simulation,
            proof_override=tampered, simulated_override=None,
            simulated_ok_override=False,
            note="La prueba original se altero cambiando z por (z + 1) mod Q.",
        )

    # contexto_alterado
    other_context = demo.context + "|day=999"
    return _case_payload(
        demo, case, algorithm, with_simulation,
        context_used=other_context, context_original=demo.context,
        proof_override=original, simulated_override=None,
        simulated_ok_override=False,
        note="La prueba es valida para el contexto original, pero se verifica "
             "con el contexto alterado.",
    )


def run_all_cases(algorithm: str = "r1cs",
                  with_simulation: bool = True) -> List[Dict[str, Any]]:
    return [run_case(case["id"], algorithm, with_simulation)
            for case in CASE_DEFS]


# ---------------------------------------------------------------------------
# Experimentos
# ---------------------------------------------------------------------------
def _number(value: Any) -> float:
    try:
        return float(value)
    except (TypeError, ValueError):
        return 0.0


def summarize_rows(rows: Sequence[Dict[str, Any]]) -> Dict[str, Any]:
    e1_row = next((r for r in rows if r.get("experimento") == "E1_equivalencia"),
                  None)
    e1 = None
    if e1_row is not None:
        e1 = {
            "exitos": int(_number(e1_row.get("exitos"))),
            "total": int(_number(e1_row.get("total"))),
            "tasa_exito": _number(e1_row.get("tasa_exito")),
            "nota": str(e1_row.get("nota", "")),
        }

    grouped: Dict[tuple, List[Dict[str, Any]]] = {}
    for row in rows:
        if row.get("experimento") != "E2_tiempo":
            continue
        key = (int(_number(row.get("n"))), str(row.get("algoritmo")))
        grouped.setdefault(key, []).append(row)

    e2: List[Dict[str, Any]] = []
    for (n, algorithm), group in sorted(grouped.items()):
        times = [_number(g.get("tiempo_total_ms")) for g in group]
        memories = [_number(g.get("memoria_pico_kb")) for g in group]
        mean_ms = statistics.mean(times)
        e2.append({
            "n": n,
            "algorithm": algorithm,
            "repetitions": len(group),
            "mean_ms": mean_ms,
            "median_ms": statistics.median(times),
            "stdev_ms": statistics.pstdev(times) if len(times) > 1 else 0.0,
            "min_ms": min(times),
            "max_ms": max(times),
            "per_ticket_us": (mean_ms * 1000.0 / n) if n else 0.0,
            "mean_memory_kb": statistics.mean(memories) if memories else 0.0,
        })

    e3_rows = [r for r in rows if r.get("experimento") == "E3_schnorr"]
    e3_times = [_number(r.get("tiempo_total_ms")) for r in e3_rows]
    proof_bytes = 12
    for row in e3_rows:
        match = re.search(r"prueba=(\d+)B", str(row.get("nota", "")))
        if match:
            proof_bytes = int(match.group(1))
            break
    e3 = {
        "count": len(e3_times),
        "mean_ms": statistics.mean(e3_times) if e3_times else 0.0,
        "median_ms": statistics.median(e3_times) if e3_times else 0.0,
        "stdev_ms": (statistics.pstdev(e3_times) if len(e3_times) > 1 else 0.0),
        "min_ms": min(e3_times) if e3_times else 0.0,
        "max_ms": max(e3_times) if e3_times else 0.0,
        "proof_bytes": proof_bytes,
    }

    e4: List[Dict[str, Any]] = []
    for row in rows:
        if row.get("experimento") in ("E4_deteccion", "E4_aceptacion"):
            e4.append({
                "experiment": row.get("experimento"),
                "algorithm": row.get("algoritmo"),
                "exitos": int(_number(row.get("exitos"))),
                "total": int(_number(row.get("total"))),
                "tasa_exito": _number(row.get("tasa_exito")),
                "nota": str(row.get("nota", "")),
            })

    return {"e1": e1, "e2": e2, "e3": e3, "e4": e4}


def load_baseline() -> Dict[str, Any]:
    if not RESULTS_CSV.exists():
        return {"source": "resultados/experimentos.csv", "available": False,
                "rows": [], "summary": summarize_rows([]),
                "fields": CSV_FIELDS}
    with RESULTS_CSV.open("r", encoding="utf-8") as handle:
        rows = list(csv.DictReader(handle))
    return {
        "source": "resultados/experimentos.csv",
        "available": True,
        "rows": rows,
        "summary": summarize_rows(rows),
        "fields": CSV_FIELDS,
    }


def run_benchmark_request(sizes: Sequence[int], repetitions: int,
                          seed: int) -> Dict[str, Any]:
    started = time.perf_counter()
    rows = run_all(sizes=list(sizes), repetitions=repetitions, seed=seed)
    elapsed_ms = (time.perf_counter() - started) * 1000.0
    return {
        "source": "ejecucion_web",
        "available": True,
        "params": {"sizes": list(sizes), "repetitions": repetitions,
                   "seed": seed},
        "rows": rows,
        "summary": summarize_rows(rows),
        "fields": CSV_FIELDS,
        "elapsed_ms": elapsed_ms,
    }


def run_benchmark(body: BenchmarkRequest) -> Dict[str, Any]:
    return run_benchmark_request(body.sizes, body.repetitions, body.seed)


# ---------------------------------------------------------------------------
# Circom + Groth16
# ---------------------------------------------------------------------------
def _clean_ansi(text: str) -> str:
    return re.sub(r"\x1b\[[0-9;]*m", "", text or "").strip()


def _tool_path(name: str) -> Optional[str]:
    found = shutil.which(name)
    if found:
        return found
    if name == "circom":
        local = ROOT / "tools" / "circom.exe"
        if local.exists():
            return str(local)
    return None


def _read_json(path: Path) -> Any:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None


def circom_status() -> Dict[str, Any]:
    artifact_defs = [
        ("ticket.circom", CIRCOM_DIR / "ticket.circom", "Circuito fuente", True),
        ("input.json", CIRCOM_DIR / "input.json", "Entrada de la instancia demo", True),
        ("build/ticket.r1cs", CIRCOM_BUILD / "ticket.r1cs", "Sistema R1CS compilado", True),
        ("build/ticket.sym", CIRCOM_BUILD / "ticket.sym", "Mapa de senales", False),
        ("build/ticket_js/ticket.wasm", CIRCOM_BUILD / "ticket_js" / "ticket.wasm",
         "Generador de witness (WASM)", True),
        ("build/witness.wtns", CIRCOM_BUILD / "witness.wtns", "Witness de la instancia", False),
        ("build/ticket_final.zkey", CIRCOM_BUILD / "ticket_final.zkey",
         "Clave de prueba Groth16", True),
        ("build/verification_key.json", CIRCOM_BUILD / "verification_key.json",
         "Clave de verificacion", True),
        ("build/proof.json", CIRCOM_BUILD / "proof.json", "Prueba Groth16", True),
        ("build/public.json", CIRCOM_BUILD / "public.json",
         "Senales publicas de la prueba", True),
    ]
    artifacts: List[Dict[str, Any]] = []
    for name, path, description, required in artifact_defs:
        exists = path.exists()
        artifacts.append({
            "name": name,
            "description": description,
            "required": required,
            "exists": exists,
            "size_bytes": path.stat().st_size if exists else 0,
        })

    required_ok = all(item["exists"] for item in artifacts if item["required"])
    proof = _read_json(CIRCOM_BUILD / "proof.json")
    public_signals = _read_json(CIRCOM_BUILD / "public.json")
    vk = _read_json(CIRCOM_BUILD / "verification_key.json")
    vk_summary = None
    if isinstance(vk, dict):
        vk_summary = {
            "protocol": vk.get("protocol"),
            "curve": vk.get("curve"),
            "nPublic": vk.get("nPublic"),
            "IC_length": len(vk.get("IC", [])) if isinstance(vk.get("IC"), list) else None,
        }

    source_path = CIRCOM_DIR / "ticket.circom"
    source = source_path.read_text(encoding="utf-8") if source_path.exists() else ""
    proof_path = CIRCOM_BUILD / "proof.json"
    return {
        "available": required_ok,
        "artifacts": artifacts,
        "tools": {
            "node": _tool_path("node") is not None,
            "snarkjs": _tool_path("snarkjs") is not None,
            "circom": _tool_path("circom") is not None,
        },
        "proof": proof,
        "public_signals": public_signals if isinstance(public_signals, list) else [],
        "verification_key": vk_summary,
        "circuit_source": source,
        "circuit_lines": len(source.splitlines()),
        "proof_size_bytes": proof_path.stat().st_size if proof_path.exists() else None,
        "verify_command": (
            "snarkjs groth16 verify build/verification_key.json "
            "build/public.json build/proof.json"
        ),
        "build_instructions": [
            "cd zkp/backend/circom",
            "powershell -ExecutionPolicy Bypass -File .\\build.ps1",
            "# En Linux/macOS/WSL: ./build.sh",
        ],
    }


def circom_verify() -> Dict[str, Any]:
    exe = _tool_path("snarkjs")
    required = [
        CIRCOM_BUILD / "verification_key.json",
        CIRCOM_BUILD / "public.json",
        CIRCOM_BUILD / "proof.json",
    ]
    missing = [str(path.relative_to(ROOT)) for path in required if not path.exists()]
    if exe is None or missing:
        detail = "snarkjs no esta disponible." if exe is None else (
            "Faltan artefactos: " + ", ".join(missing))
        return {
            "ok": False,
            "available": False,
            "exit_code": None,
            "output": detail,
            "elapsed_ms": 0.0,
            "command": "snarkjs groth16 verify verification_key.json public.json proof.json",
            "proof_size_bytes": None,
        }

    if exe.lower().endswith((".cmd", ".bat")):
        command = ["cmd", "/c", exe]
    else:
        command = [exe]
    args = ["groth16", "verify", "verification_key.json", "public.json",
            "proof.json"]
    started = time.perf_counter()
    try:
        completed = subprocess.run(
            command + args,
            cwd=str(CIRCOM_BUILD),
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=60,
        )
        elapsed_ms = (time.perf_counter() - started) * 1000.0
        output = _clean_ansi((completed.stdout or "") + "\n"
                             + (completed.stderr or ""))
    except subprocess.TimeoutExpired:
        elapsed_ms = (time.perf_counter() - started) * 1000.0
        return {
            "ok": False,
            "available": True,
            "exit_code": None,
            "output": "Tiempo de espera agotado (60 s) al ejecutar snarkjs.",
            "elapsed_ms": elapsed_ms,
            "command": "snarkjs groth16 verify verification_key.json public.json proof.json",
            "proof_size_bytes": None,
        }
    except OSError as exc:
        elapsed_ms = (time.perf_counter() - started) * 1000.0
        return {
            "ok": False,
            "available": True,
            "exit_code": None,
            "output": f"No se pudo ejecutar snarkjs: {exc}",
            "elapsed_ms": elapsed_ms,
            "command": "snarkjs groth16 verify verification_key.json public.json proof.json",
            "proof_size_bytes": None,
        }

    proof_path = CIRCOM_BUILD / "proof.json"
    return {
        "ok": completed.returncode == 0 and "OK" in output.upper(),
        "available": True,
        "exit_code": completed.returncode,
        "output": output,
        "elapsed_ms": elapsed_ms,
        "command": "snarkjs groth16 verify verification_key.json public.json proof.json",
        "proof_size_bytes": proof_path.stat().st_size if proof_path.exists() else None,
    }


# ---------------------------------------------------------------------------
# Lotes
# ---------------------------------------------------------------------------
def batch_example(n: int = 20, seed: int = 42,
                  invalid_ratio: float = 0.35) -> Dict[str, Any]:
    n = max(1, min(int(n), 200))
    ratio = max(0.0, min(float(invalid_ratio), 1.0))
    dataset = generate_dataset(n, seed=int(seed), invalid_ratio=ratio)
    return {
        "field": FIELD,
        "count": len(dataset),
        "instances": [instance.to_dict() for instance in dataset],
    }


def validate_batch(raw: bytes, algorithm: str = "r1cs",
                   with_simulation: bool = False,
                   compare: bool = True) -> Dict[str, Any]:
    if len(raw) > MAX_BATCH_BYTES:
        raise ValueError("el archivo supera el limite de 5 MB")
    if algorithm not in ALGORITHMS:
        raise ValueError(f"algoritmo desconocido: {algorithm!r}")
    try:
        data = json.loads(raw.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise ValueError(f"JSON invalido: {exc}") from exc

    if isinstance(data, list):
        items = data
    elif isinstance(data, dict) and isinstance(data.get("instances"), list):
        items = data["instances"]
    else:
        raise ValueError("se esperaba una lista o un objeto con 'instances'")
    if len(items) > MAX_BATCH_INSTANCES:
        raise ValueError(f"el lote supera el maximo de {MAX_BATCH_INSTANCES} instancias")

    results: List[Dict[str, Any]] = []
    accepted_count = 0
    correct = 0
    agreement = 0
    for index, item in enumerate(items):
        try:
            instance = TicketInstance.from_dict(item)
        except (KeyError, TypeError, ValueError) as exc:
            raise ValueError(f"instancia #{index + 1} invalida: {exc}") from exc
        result = validate_instance(instance, algorithm=algorithm,
                                   with_simulation=with_simulation)
        expected = instance.is_valid
        accepted = result.accepted
        accepted_count += int(accepted)
        correct += int(accepted == expected)
        entry: Dict[str, Any] = {
            "index": index + 1,
            "label": instance.label,
            "expected": "ACEPTAR" if expected else "RECHAZAR",
            "accepted": accepted,
            "decision": "ACEPTAR" if accepted else "RECHAZAR",
            "correct": accepted == expected,
            "circuit_ok": result.circuit_ok,
            "proof_ok": result.proof_ok,
            "proof_size": result.proof_size,
        }
        if compare:
            direct = validate_with("directo", instance.public, instance.witness)
            r1cs = validate_with("r1cs", instance.public, instance.witness)
            entry["directo"] = direct
            entry["r1cs"] = r1cs
            entry["algorithms_agree"] = direct == r1cs
            agreement += int(direct == r1cs)
        results.append(entry)

    total = len(results)
    summary = {
        "total": total,
        "accepted": accepted_count,
        "rejected": total - accepted_count,
        "expected_valid": sum(1 for r in results if r["expected"] == "ACEPTAR"),
        "expected_invalid": sum(1 for r in results if r["expected"] == "RECHAZAR"),
        "correct": correct,
        "correct_rate": (correct / total) if total else 0.0,
        "mismatches": total - correct,
        "algorithm": algorithm,
        "with_simulation": with_simulation,
        "compare": compare,
        "algorithms_agreement": agreement if compare else None,
        "algorithms_agreement_rate": (agreement / total) if (compare and total) else None,
    }
    return {"summary": summary, "results": results, "total": total}
