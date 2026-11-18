"""
Experimentos preliminares reproducibles (Entrega 2).

Experimentos implementados:

  E1. Equivalencia entre evaluacion directa y R1CS sobre un conjunto mixto
      (instancias validas y manipuladas).
  E2. Tiempo y memoria de validacion por tamano de lote.
  E3. Tiempo de generacion/verificacion de la prueba Schnorr y tamano de prueba.
  E4. Tasa de deteccion de instancias invalidas (casos adversos).

Los resultados se escriben en CSV para su analisis y para el informe.
"""

from __future__ import annotations

import csv
import random
import statistics
import time
import tracemalloc
from pathlib import Path
from typing import Dict, Iterable, List, Sequence

from circuit import ALGORITHMS, build_r1cs, r1cs_stats
from instances import (
    TicketInstance,
    demo_instance,
    generate_dataset,
    random_instance,
    tamper_secret,
    tamper_tag,
    tamper_validity,
)
from zk_schnorr import proof_size_bytes, prove, verify

DEFAULT_SIZES = (10, 50, 100, 500, 1000, 5000)
DEFAULT_REPETITIONS = 5
DEFAULT_SEED = 2026

CSV_FIELDS = [
    "experimento",
    "n",
    "algoritmo",
    "repeticion",
    "tiempo_total_ms",
    "tiempo_medio_ms",
    "memoria_pico_kb",
    "exitos",
    "total",
    "tasa_exito",
    "nota",
]


def _evaluate(instances: Sequence[TicketInstance], algorithm: str) -> int:
    evaluator = ALGORITHMS[algorithm]
    return sum(1 for inst in instances
               if evaluator(inst.public, inst.witness))


def _time_and_memory(instances: Sequence[TicketInstance],
                     algorithm: str) -> tuple[float, float]:
    # El tiempo se mide sin tracemalloc para evitar su sobrecarga.
    start = time.perf_counter()
    _evaluate(instances, algorithm)
    elapsed_ms = (time.perf_counter() - start) * 1000.0

    # La memoria pico se mide en una pasada independiente.
    tracemalloc.start()
    _evaluate(instances, algorithm)
    _, peak = tracemalloc.get_traced_memory()
    tracemalloc.stop()
    return elapsed_ms, peak / 1024.0


def _row(experimento: str, n: int, algoritmo: str, repeticion: int,
         tiempo_total_ms: float, memoria_pico_kb: float,
         exitos: int, total: int, nota: str = "") -> Dict:
    return {
        "experimento": experimento,
        "n": n,
        "algoritmo": algoritmo,
        "repeticion": repeticion,
        "tiempo_total_ms": f"{tiempo_total_ms:.4f}",
        "tiempo_medio_ms": f"{(tiempo_total_ms / total) if total else 0:.6f}",
        "memoria_pico_kb": f"{memoria_pico_kb:.2f}",
        "exitos": exitos,
        "total": total,
        "tasa_exito": f"{(exitos / total) if total else 0:.4f}",
        "nota": nota,
    }


def experimento_equivalencia(seed: int = DEFAULT_SEED) -> List[Dict]:
    """E1: ambas alternativas deben coincidir en cada instancia."""
    dataset = generate_dataset(400, seed=seed, invalid_ratio=0.5)
    rows: List[Dict] = []
    agreements = 0
    for inst in dataset:
        direct = ALGORITHMS["directo"](inst.public, inst.witness)
        r1cs = ALGORITHMS["r1cs"](inst.public, inst.witness)
        expected = inst.label == "valida"
        if direct == r1cs == expected:
            agreements += 1
    rows.append(_row("E1_equivalencia", len(dataset), "directo_vs_r1cs", 1,
                     0.0, 0.0, agreements, len(dataset),
                     "coincidencias con el resultado esperado"))
    return rows


def experimento_tiempo(sizes: Iterable[int] = DEFAULT_SIZES,
                       repetitions: int = DEFAULT_REPETITIONS,
                       seed: int = DEFAULT_SEED) -> List[Dict]:
    """E2: costo temporal y espacial por tamano de lote."""
    rows: List[Dict] = []
    algorithms = ("directo", "r1cs")
    for n in sizes:
        for rep in range(1, repetitions + 1):
            dataset = generate_dataset(n, seed=seed + rep * 1000, invalid_ratio=0.0)
            for algorithm in algorithms:
                elapsed_ms, peak_kb = _time_and_memory(dataset, algorithm)
                rows.append(_row("E2_tiempo", n, algorithm, rep,
                                 elapsed_ms, peak_kb, n, n,
                                 "lote de boletos validos"))
    return rows


def experimento_schnorr(repetitions: int = 200,
                        seed: int = DEFAULT_SEED) -> List[Dict]:
    """E3: tiempo de prueba/verificacion y tamano del transcript."""
    rng = random.Random(seed)
    rows: List[Dict] = []
    for rep in range(1, repetitions + 1):
        inst = random_instance(rng)
        start = time.perf_counter()
        proof = prove(inst.witness.secret, inst.public.public_key, inst.context)
        proof_ok = verify(inst.public.public_key, inst.context, proof)
        elapsed_ms = (time.perf_counter() - start) * 1000.0
        rows.append(_row("E3_schnorr", 1, "prove+verify", rep, elapsed_ms,
                         0.0, 1 if proof_ok else 0, 1,
                         f"prueba={proof_size_bytes(proof)}B"))
    return rows


def experimento_deteccion(seed: int = DEFAULT_SEED) -> List[Dict]:
    """E4: deteccion de instancias manipuladas y aceptacion de validas."""
    rows: List[Dict] = []
    rng = random.Random(seed)
    base = random_instance(rng)

    cases = {
        "secreto_incorrecto": tamper_secret(base),
        "vigencia_11": tamper_validity(base, validity_days=11),
        "vigencia_0": tamper_validity(base, validity_days=0),
        "tag_alterado": tamper_tag(base),
    }

    for algorithm in ("directo", "r1cs"):
        ok = 0
        for case in cases.values():
            if not ALGORITHMS[algorithm](case.public, case.witness):
                ok += 1
        rows.append(_row("E4_deteccion", len(cases), algorithm, 1, 0.0, 0.0,
                         ok, len(cases), "rechazos correctos de casos adversos"))

    # Aceptacion de instancias validas de referencia.
    valid = [demo_instance()] + [random_instance(rng) for _ in range(99)]
    for algorithm in ("directo", "r1cs"):
        ok = _evaluate(valid, algorithm)
        rows.append(_row("E4_aceptacion", len(valid), algorithm, 1, 0.0, 0.0,
                         ok, len(valid), "aceptaciones correctas de validas"))
    return rows


def _stats(rows: List[Dict]) -> Dict[tuple, Dict[str, float]]:
    grouped: Dict[tuple, List[float]] = {}
    for row in rows:
        if row["experimento"] != "E2_tiempo":
            continue
        key = (int(row["n"]), row["algoritmo"])
        grouped.setdefault(key, []).append(float(row["tiempo_total_ms"]))
    summary: Dict[tuple, Dict[str, float]] = {}
    for key, values in grouped.items():
        summary[key] = {
            "n": key[0],
            "algoritmo": key[1],
            "media_ms": statistics.mean(values),
            "mediana_ms": statistics.median(values),
            "desv_ms": statistics.pstdev(values),
            "min_ms": min(values),
        }
    return summary


def run_all(sizes: Iterable[int] = DEFAULT_SIZES,
            repetitions: int = DEFAULT_REPETITIONS,
            seed: int = DEFAULT_SEED) -> List[Dict]:
    rows: List[Dict] = []
    rows.extend(experimento_equivalencia(seed=seed))
    rows.extend(experimento_tiempo(sizes=sizes, repetitions=repetitions, seed=seed))
    rows.extend(experimento_schnorr(seed=seed))
    rows.extend(experimento_deteccion(seed=seed))
    return rows


def save_csv(rows: Sequence[Dict], path: str | Path) -> Path:
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=CSV_FIELDS)
        writer.writeheader()
        writer.writerows(rows)
    return path


def print_summary(rows: Sequence[Dict]) -> None:
    print("\n=== Resumen de experimentos ===")

    for row in rows:
        if row["experimento"] == "E1_equivalencia":
            print(f"E1 equivalencia: {row['exitos']}/{row['total']} "
                  f"(tasa {row['tasa_exito']})")

    stats = _stats(list(rows))
    print("\nE2 tiempo de validacion (media de repeticiones):")
    print(f"{'n':>6} {'algoritmo':>10} {'media ms':>12} {'desv ms':>10} "
          f"{'us/boleto':>12}")
    for (n, algorithm), data in sorted(stats.items()):
        per_ticket_us = data["media_ms"] * 1000.0 / n
        print(f"{n:>6} {algorithm:>10} {data['media_ms']:>12.4f} "
              f"{data['desv_ms']:>10.4f} {per_ticket_us:>12.3f}")

    schnorr = [float(r["tiempo_total_ms"]) for r in rows
               if r["experimento"] == "E3_schnorr"]
    if schnorr:
        print(f"\nE3 Schnorr ({len(schnorr)} pruebas): media "
              f"{statistics.mean(schnorr):.3f} ms, desv "
              f"{statistics.pstdev(schnorr):.3f} ms, "
              f"tamano de prueba 12 B")

    for row in rows:
        if row["experimento"] in ("E4_deteccion", "E4_aceptacion"):
            print(f"{row['experimento']} [{row['algoritmo']}]: "
                  f"{row['exitos']}/{row['total']}")

    demo = demo_instance()
    stats_r1cs = r1cs_stats(build_r1cs(demo.public))
    print(f"\nR1CS: {stats_r1cs['constraints']} restricciones, "
          f"{stats_r1cs['nonzeros']} coeficientes no nulos, "
          f"{stats_r1cs['signals']} senales")
