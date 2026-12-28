"""
Interfaz de linea de comandos del prototipo (Entrega 2).

Ejemplos:
    python cli.py demo --algoritmo r1cs
    python cli.py validar --instancia instancias/demo.json --algoritmo r1cs
    python cli.py generar --n 100 --semilla 42 --salida instancias/lote.json
    python cli.py benchmark --tamanos 10,100,1000 --repeticiones 5
    python cli.py circom-input --salida circom/input.json
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from benchmark import DEFAULT_SEED, DEFAULT_SIZES, print_summary, run_all, save_csv
from circuit import ALGORITHMS, build_r1cs, r1cs_stats
from instances import (
    circom_input,
    demo_instance,
    generate_dataset,
    load_instances,
    save_instances,
)
from pipeline import compare_algorithms, validate_instance


def _print_instance(instance) -> None:
    pub = instance.public
    print(f"Etiqueta de caso : {instance.label}")
    print(f"Ticket publico   : {pub.ticket_id}")
    print(f"Atractivo        : {pub.attraction_code}")
    print(f"Dia de emision   : {pub.issue_day}")
    print(f"Vigencia         : {pub.validity_days} dias")
    print(f"Tag publico      : {pub.public_tag}")
    print(f"Clave publica    : {pub.public_key}")
    print(f"Contexto         : {instance.context}")


def _run(instance, algorithm: str, with_simulation: bool) -> int:
    print("=" * 55)
    _print_instance(instance)
    print("=" * 55)
    result = validate_instance(instance, algorithm=algorithm,
                               with_simulation=with_simulation)
    print(f"Algoritmo         : {result.algorithm}")
    print(f"1. Circuito valido: {result.circuit_ok}")
    if result.circuit_ok:
        print(f"2. Prueba Schnorr : {result.proof_ok} "
              f"({result.proof_size} bytes)")
        if with_simulation:
            print(f"3. Simulador HVZK : {result.simulated_ok}")
    else:
        print("2. Prueba Schnorr : (no generada, circuito invalido)")
    print(f"Resultado         : "
          f"{'ACEPTAR' if result.accepted else 'RECHAZAR'}")

    if result.circuit_ok:
        constraints = build_r1cs(instance.public)
        print(f"R1CS              : {r1cs_stats(constraints)}")
    return 0 if result.accepted == instance.is_valid else 1


def cmd_demo(args: argparse.Namespace) -> int:
    return _run(demo_instance(), args.algoritmo, not args.sin_simulador)


def cmd_validar(args: argparse.Namespace) -> int:
    instances = load_instances(args.instancia)
    if not instances:
        print("El archivo no contiene instancias.", file=sys.stderr)
        return 2
    status = 0
    for instance in instances:
        status |= _run(instance, args.algoritmo, not args.sin_simulador)
        print()
        if args.comparar:
            print("Comparacion de alternativas:",
                  compare_algorithms(instance))
    return status


def cmd_generar(args: argparse.Namespace) -> int:
    dataset = generate_dataset(args.n, seed=args.semilla,
                               invalid_ratio=args.invalid_ratio)
    save_instances(args.salida, dataset)
    print(f"Generadas {len(dataset)} instancias en {args.salida}")
    return 0


def cmd_benchmark(args: argparse.Namespace) -> int:
    sizes = [int(value) for value in args.tamanos.split(",") if value.strip()]
    rows = run_all(sizes=sizes or DEFAULT_SIZES,
                   repetitions=args.repeticiones,
                   seed=args.semilla)
    path = save_csv(rows, args.salida)
    print_summary(rows)
    print(f"\nResultados guardados en {path}")
    return 0


def cmd_circom_input(args: argparse.Namespace) -> int:
    instance = demo_instance()
    if args.instancia:
        instance = load_instances(args.instancia)[0]
    path = Path(args.salida)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(circom_input(instance), indent=2),
                    encoding="utf-8")
    print(f"Entrada Circom escrita en {path}")
    return 0


def cmd_menu(args: argparse.Namespace) -> int:
    from main import menu
    menu(algoritmo=args.algoritmo)
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Prototipo educativo ZK para validacion de boletos turisticos")
    sub = parser.add_subparsers(dest="comando", required=True)

    p_demo = sub.add_parser("demo", help="ejecuta la instancia de demostracion")
    p_demo.add_argument("--algoritmo", choices=sorted(ALGORITHMS),
                        default="directo")
    p_demo.add_argument("--sin-simulador", action="store_true")
    p_demo.set_defaults(func=cmd_demo)

    p_val = sub.add_parser("validar", help="valida un archivo JSON de instancias")
    p_val.add_argument("--instancia", required=True)
    p_val.add_argument("--algoritmo", choices=sorted(ALGORITHMS),
                       default="directo")
    p_val.add_argument("--sin-simulador", action="store_true")
    p_val.add_argument("--comparar", action="store_true",
                       help="muestra el resultado de ambas alternativas")
    p_val.set_defaults(func=cmd_validar)

    p_gen = sub.add_parser("generar", help="genera instancias reproducibles")
    p_gen.add_argument("--n", type=int, default=100)
    p_gen.add_argument("--semilla", type=int, default=DEFAULT_SEED)
    p_gen.add_argument("--invalid-ratio", type=float, default=0.0)
    p_gen.add_argument("--salida", default="instancias/lote.json")
    p_gen.set_defaults(func=cmd_generar)

    p_bench = sub.add_parser("benchmark", help="ejecuta los experimentos")
    p_bench.add_argument("--tamanos", default=",".join(map(str, DEFAULT_SIZES)))
    p_bench.add_argument("--repeticiones", type=int, default=5)
    p_bench.add_argument("--semilla", type=int, default=DEFAULT_SEED)
    p_bench.add_argument("--salida", default="resultados/experimentos.csv")
    p_bench.set_defaults(func=cmd_benchmark)

    p_circom = sub.add_parser("circom-input",
                              help="genera input.json para el circuito Circom")
    p_circom.add_argument("--instancia", default=None)
    p_circom.add_argument("--salida", default="circom/input.json")
    p_circom.set_defaults(func=cmd_circom_input)

    p_menu = sub.add_parser("menu", help="abre el menu interactivo")
    p_menu.add_argument("--algoritmo", choices=sorted(ALGORITHMS),
                        default="directo")
    p_menu.set_defaults(func=cmd_menu)

    return parser


def main(argv=None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    return args.func(args)


if __name__ == "__main__":
    raise SystemExit(main())
