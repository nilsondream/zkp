"""
Prototipo Entrega 2 - Menu interactivo

Circuitos aritmeticos (evaluacion directa y R1CS) + prueba educativa de
conocimiento cero para validacion de boletos turisticos en Cusco.

Ejecucion:
    py -3 main.py
    py -3 main.py --algoritmo r1cs
    py -3 cli.py demo --algoritmo r1cs
"""

from __future__ import annotations

import argparse

from circuit import ALGORITHMS, build_r1cs, r1cs_stats
from instances import (
    TicketInstance,
    demo_instance,
    make_ticket,
    tamper_secret,
    tamper_validity,
)
from pipeline import validate_instance
from zk_schnorr import prove, verify


DEMO = demo_instance()


# ---------------------------------------------------------------------------
# Presentacion
# ---------------------------------------------------------------------------
def print_instance(instance: TicketInstance) -> None:
    pub = instance.public
    print(f"Ticket publico : {pub.ticket_id}")
    print(f"Atractivo      : {pub.attraction_code}")
    print(f"Dia emision    : {pub.issue_day}")
    print(f"Vigencia       : {pub.validity_days} dias")
    print(f"Tag publico    : {pub.public_tag}")
    print(f"Clave publica  : {pub.public_key}")
    print(f"Contexto       : {instance.context}")


def run_validation(instance: TicketInstance, label: str = "Caso",
                   algorithm: str = "directo") -> bool:
    """Ejecuta el flujo completo y muestra el resultado. Nunca imprime el secreto."""
    print(f"\n--- {label} ---")
    print_instance(instance)
    print(f"Algoritmo      : {algorithm}")

    result = validate_instance(instance, algorithm=algorithm)
    print(f"\n1. Circuito aritmetico valido: {result.circuit_ok}")

    if result.circuit_ok:
        print(f"2. Prueba Schnorr valida:      {result.proof_ok}")
        print(f"3. Transcript HVZK simulado:   {result.simulated_ok}")
        constraints = build_r1cs(instance.public)
        print(f"   R1CS: {r1cs_stats(constraints)}")
    else:
        print("2. Prueba Schnorr:              (no generada, circuito invalido)")
        print("3. Transcript HVZK:             (omitido)")

    print(f"\nResultado: {'ACEPTAR' if result.accepted else 'RECHAZAR'}")
    return result.accepted


# ---------------------------------------------------------------------------
# Casos fijos
# ---------------------------------------------------------------------------
def caso_aceptar(algorithm: str = "directo"):
    run_validation(DEMO, "CASO 1: boleto VALIDO -> debe ACEPTAR", algorithm)


def caso_rechazo_secreto(algorithm: str = "directo"):
    """Witness con secret+1: el tag ya no coincide."""
    run_validation(tamper_secret(DEMO),
                   "CASO 2: secreto INCORRECTO (secret+1) -> debe RECHAZAR",
                   algorithm)


def caso_rechazo_vigencia(algorithm: str = "directo"):
    """Vigencia fuera de rango 1-10 con tag recalculado."""
    run_validation(tamper_validity(DEMO, validity_days=11),
                   "CASO 3: vigencia FUERA DE RANGO (11 dias) -> debe RECHAZAR",
                   algorithm)


def caso_rechazo_prueba_alterada(algorithm: str = "directo"):
    """Prueba valida pero con response alterado (+1)."""
    print("\n--- CASO 4: prueba ALTERADA (response+1) -> debe RECHAZAR ---")
    print(f"Ticket publico : {DEMO.public.ticket_id}")
    print(f"Algoritmo      : {algorithm}")

    circuit_ok = validate_instance(DEMO, algorithm=algorithm,
                                   with_simulation=False).circuit_ok
    print(f"\n1. Circuito aritmetico valido: {circuit_ok}")

    proof = prove(DEMO.witness.secret, DEMO.public.public_key, DEMO.context)
    tampered = type(proof)(proof.commitment, proof.challenge,
                           proof.response + 1)
    proof_ok = verify(DEMO.public.public_key, DEMO.context, tampered)
    print(f"2. Prueba Schnorr valida (alterada): {proof_ok}")
    print(f"\nResultado: {'ACEPTAR' if (circuit_ok and proof_ok) else 'RECHAZAR'}")


def caso_rechazo_contexto(algorithm: str = "directo"):
    """Prueba valida para un contexto, verificada en otro contexto."""
    context = DEMO.context
    other_context = context + "|day=999"
    print("\n--- CASO 5: contexto ALTERADO -> debe RECHAZAR ---")
    print(f"Contexto original : {context}")
    print(f"Contexto alterado : {other_context}")

    proof = prove(DEMO.witness.secret, DEMO.public.public_key, context)
    proof_ok = verify(DEMO.public.public_key, other_context, proof)
    circuit_ok = validate_instance(DEMO, algorithm=algorithm,
                                   with_simulation=False).circuit_ok
    print(f"\n1. Circuito aritmetico valido: {circuit_ok}")
    print(f"2. Prueba Schnorr con otro contexto: {proof_ok}")
    print(f"\nResultado: {'ACEPTAR' if proof_ok else 'RECHAZAR'}")


# ---------------------------------------------------------------------------
# Modo interactivo con inputs
# ---------------------------------------------------------------------------
def pedir_entero(mensaje: str, minimo: int, maximo: int, defecto: int) -> int:
    while True:
        raw = input(f"{mensaje} [{defecto}]: ").strip()
        if raw == "":
            return defecto
        try:
            valor = int(raw)
        except ValueError:
            print("  Ingrese un numero entero.")
            continue
        if not (minimo <= valor <= maximo):
            print(f"  Debe estar entre {minimo} y {maximo}.")
            continue
        return valor


def modo_interactivo(algorithm: str = "directo"):
    print("\n=== MODO INTERACTIVO ===")
    print("Ingrese los datos del boleto (Enter = valor por defecto).")
    ticket_id = pedir_entero("ticket_id (1-99999999)", 1, 99999999,
                             DEMO.public.ticket_id)
    attraction = pedir_entero("attraction_code (1-99)", 1, 99,
                              DEMO.public.attraction_code)
    issue_day = pedir_entero("issue_day, dia del anio (1-365)", 1, 365,
                             DEMO.public.issue_day)
    validity = pedir_entero("validity_days (1-10)", 1, 10,
                            DEMO.public.validity_days)
    secret = pedir_entero("secret del titular (1-2000000)", 1, 2_000_000,
                          DEMO.witness.secret)

    instance = make_ticket(secret, ticket_id, attraction, issue_day, validity)
    run_validation(instance, "BOLETO INGRESADO POR USUARIO", algorithm)


def menu(algoritmo: str = "directo") -> None:
    while True:
        algorithm = algoritmo
        opciones = {
            "1": ("Boleto valido -> ACEPTAR (datos fijos)",
                  lambda: caso_aceptar(algorithm)),
            "2": ("Secreto incorrecto -> RECHAZAR (datos fijos)",
                  lambda: caso_rechazo_secreto(algorithm)),
            "3": ("Vigencia fuera de rango -> RECHAZAR (datos fijos)",
                  lambda: caso_rechazo_vigencia(algorithm)),
            "4": ("Prueba alterada -> RECHAZAR (datos fijos)",
                  lambda: caso_rechazo_prueba_alterada(algorithm)),
            "5": ("Contexto alterado -> RECHAZAR (datos fijos)",
                  lambda: caso_rechazo_contexto(algorithm)),
            "6": ("Modo interactivo (ingresar datos por teclado)",
                  lambda: modo_interactivo(algorithm)),
        }
        print("\n===============================================")
        print(" PROTOTIPO EDUCATIVO ZK - VALIDACION DE BOLETOS")
        print("===============================================")
        print(f" Algoritmo actual: {algoritmo}")
        for key in ["1", "2", "3", "4", "5", "6"]:
            print(f"  {key}. {opciones[key][0]}")
        print("  7. Cambiar algoritmo (directo / r1cs)")
        print("  0. Salir")
        try:
            eleccion = input("\nElija una opcion: ").strip()
        except (EOFError, KeyboardInterrupt):
            print("\nSaliendo.")
            break
        if eleccion == "0":
            print("Saliendo.")
            break
        if eleccion == "7":
            nuevo = "r1cs" if algorithm == "directo" else "directo"
            algoritmo = nuevo
            print(f"Algoritmo cambiado a: {nuevo}")
            continue
        accion = opciones.get(eleccion)
        if accion is None:
            print("Opcion invalida. Intente de nuevo.")
            continue
        try:
            accion[1]()
        except (EOFError, KeyboardInterrupt):
            print("\nOperacion cancelada. Volviendo al menu.")
            continue
        input("\nPresione Enter para volver al menu...")


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description="Menu del prototipo ZK")
    parser.add_argument("--algoritmo", choices=sorted(ALGORITHMS),
                        default="directo")
    args = parser.parse_args(argv)
    menu(args.algoritmo)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
