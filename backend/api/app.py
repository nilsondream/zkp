"""API FastAPI del prototipo educativo ZK para boletos turisticos (Cusco).

Ejecucion local:
    cd zkp/backend
    python -m uvicorn api.app:app --reload --port 8000

Documentacion interactiva: http://127.0.0.1:8000/docs
"""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Any, Dict, Literal

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from fastapi import FastAPI, File, Form, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse

from api import services
from api.schemas import BenchmarkRequest, TicketInput
from circuit import ALGORITHMS, FIELD
from instances import demo_instance

DESCRIPTION = """
API del prototipo academico **Circuitos aritmeticos y pruebas educativas de
conocimiento cero** aplicado a la validacion de boletos turisticos en Cusco
(Algoritmos Avanzados, Grupo 8, UNSAAC).

> **Advertencia:** implementacion educativa. Los parametros Schnorr son
> deliberadamente pequenos y la etiqueta algebraica es lineal. No usar para
> boletos reales ni para proteger informacion real.

La API es una capa de presentacion: toda la logica vive en ``circuit.py``,
``instances.py``, ``zk_schnorr.py``, ``pipeline.py`` y ``benchmark.py``.
"""

app = FastAPI(
    title="ZK Tickets Cusco - API educativa",
    description=DESCRIPTION,
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    contact={"name": "Grupo 8 - Algoritmos Avanzados - UNSAAC"},
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/", include_in_schema=False)
def root() -> RedirectResponse:
    return RedirectResponse(url="/docs")


@app.get("/api/health", tags=["sistema"])
def health() -> Dict[str, Any]:
    return {
        "status": "ok",
        "service": "zkp-ticket-api",
        "version": "1.0.0",
        "field": FIELD,
        "algorithms": list(ALGORITHMS),
        "educational": True,
    }


@app.get("/api/demo", tags=["boletos"])
def demo() -> Dict[str, Any]:
    instance = demo_instance()
    return {
        "public": services.public_dict(instance.public),
        "context": instance.context,
        "label": instance.label,
        "witness_hidden": True,
        "note": (
            "Instancia fija de demostracion. El secreto (witness) no se "
            "devuelve; use el valor 73129 en el laboratorio para recrearla."
        ),
    }


@app.post("/api/tickets/preview", tags=["boletos"])
def preview(payload: TicketInput) -> Dict[str, Any]:
    """Vista previa de datos publicos, etiqueta derivada y clave publica."""
    return services.preview_ticket(payload)


@app.post("/api/tickets/validate", tags=["boletos"])
def validate(payload: TicketInput) -> Dict[str, Any]:
    """Ejecuta circuito -> prueba Schnorr -> decision (y simulador HVZK)."""
    return services.validate_request(payload)


@app.post("/api/r1cs/inspect", tags=["r1cs"])
def r1cs_inspect(payload: TicketInput) -> Dict[str, Any]:
    """Construye el sistema R1CS y lo evalua fila por fila."""
    return services.inspect_request(payload)


@app.get("/api/cases", tags=["casos"])
def cases_list() -> Dict[str, Any]:
    return services.list_cases()


@app.post("/api/cases/run-all", tags=["casos"])
def cases_run_all(
    algorithm: Literal["directo", "r1cs"] = Query(default="r1cs"),
    with_simulation: bool = Query(default=True),
) -> Dict[str, Any]:
    results = services.run_all_cases(algorithm, with_simulation)
    return {"count": len(results), "results": results}


@app.post("/api/cases/{case_id}", tags=["casos"])
def case_run(
    case_id: str,
    algorithm: Literal["directo", "r1cs"] = Query(default="r1cs"),
    with_simulation: bool = Query(default=True),
) -> Dict[str, Any]:
    try:
        return services.run_case(case_id, algorithm, with_simulation)
    except KeyError as exc:
        raise HTTPException(
            status_code=404,
            detail=f"caso desconocido: {case_id!r}",
        ) from exc


@app.get("/api/benchmark/baseline", tags=["experimentos"])
def benchmark_baseline() -> Dict[str, Any]:
    """Resumen reproducible del CSV experimental incluido en el repositorio."""
    return services.load_baseline()


@app.post("/api/benchmark/run", tags=["experimentos"])
def benchmark_run(payload: BenchmarkRequest) -> Dict[str, Any]:
    """Ejecuta E1-E4 con los parametros indicados y devuelve filas + resumen."""
    return services.run_benchmark(payload)


@app.get("/api/circom/status", tags=["circom"])
def circom_status() -> Dict[str, Any]:
    return services.circom_status()


@app.post("/api/circom/verify", tags=["circom"])
def circom_verify() -> Dict[str, Any]:
    """Ejecuta ``snarkjs groth16 verify`` sobre los artefactos del repositorio."""
    return services.circom_verify()


@app.get("/api/batch/example", tags=["lotes"])
def batch_example(
    n: int = Query(default=20, ge=1, le=200),
    seed: int = Query(default=42, ge=0, le=2_147_483_647),
    invalid_ratio: float = Query(default=0.35, ge=0.0, le=1.0),
) -> Dict[str, Any]:
    return services.batch_example(n=n, seed=seed, invalid_ratio=invalid_ratio)


@app.post("/api/batch/validate", tags=["lotes"])
async def batch_validate(
    file: UploadFile = File(..., description="JSON con formato de instances.py"),
    algorithm: str = Form(default="r1cs"),
    with_simulation: bool = Form(default=False),
    compare: bool = Form(default=True),
) -> Dict[str, Any]:
    raw = await file.read(services.MAX_BATCH_BYTES + 1)
    try:
        return services.validate_batch(
            raw,
            algorithm=algorithm,
            with_simulation=with_simulation,
            compare=compare,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
