# Backend - Circuitos aritméticos y pruebas ZK educativas (Grupo 8, UNSAAC)

Núcleo algorítmico en Python sin dependencias externas y API FastAPI que lo
expone como JSON. El frontend Next.js consume esta API; **ninguna** operación
criptográfica o aritmética vive en la interfaz.

> **Advertencia:** prototipo académico. Los parámetros Schnorr son
> deliberadamente pequeños (`p = 2^31 - 1`, `Q = p - 1` no primo), la etiqueta
> algebraica es lineal y la ceremonia Groth16 es local. No usar con boletos
> reales ni para proteger información real.

## Módulos del núcleo (sin dependencias)

| Módulo | Rol |
|---|---|
| `circuit.py` | `ticket_tag`, `validate_direct`, `build_r1cs` (13 restricciones), `build_assignment`, `evaluate_r1cs`, `validate_r1cs`, `validate_with` |
| `zk_schnorr.py` | Schnorr no interactivo con Fiat–Shamir (`prove`, `verify`), simulador HVZK (`simulate`, `verify_interactive`), serialización de 12 bytes |
| `instances.py` | `TicketInstance`, `make_ticket`, `demo_instance`, `tamper_*`, `generate_dataset`, `load_instances`, `save_instances` |
| `pipeline.py` | `validate_instance`: circuito → prueba (solo si el circuito pasa) → decisión + simulador opcional |
| `benchmark.py` | Experimentos E1–E4 y exportación CSV |
| `cli.py`, `main.py` | Adaptadores de línea de comandos y menú interactivo |
| `circom/` | `ticket.circom`, scripts de compilación y artefactos Groth16 en `circom/build/` |
| `instancias/`, `resultados/`, `docs/` | Datasets JSON, CSV experimental y documentación técnica |

## API FastAPI

La capa `api/` solo adapta y serializa; reutiliza los módulos anteriores.

- `api/app.py`: rutas, CORS local y manejo de errores HTTP.
- `api/services.py`: construcción de respuestas, casos adversos, R1CS
  detallado, benchmark, Circom y lotes.
- `api/schemas.py`: modelos Pydantic de entrada y límites.
- `requirements-api.txt`: FastAPI, Uvicorn, python-multipart y httpx.

### Endpoints

| Método | Ruta | Uso |
|---|---|---|
| GET | `/api/health` | Estado, campo y algoritmos |
| GET | `/api/demo` | Instancia demo sin secreto |
| POST | `/api/tickets/preview` | Tag/clave derivados, contexto y validez de rango |
| POST | `/api/tickets/validate` | Pipeline completo + comparación directo/R1CS |
| POST | `/api/r1cs/inspect` | 13 filas R1CS evaluadas y asignación de 17 señales |
| GET | `/api/cases` | Catálogo de los 5 casos adversos |
| POST | `/api/cases/run-all` | Ejecuta los 5 casos (`algorithm`, `with_simulation`) |
| POST | `/api/cases/{case_id}` | Ejecuta un caso individual |
| GET | `/api/benchmark/baseline` | Resumen y filas de `resultados/experimentos.csv` |
| POST | `/api/benchmark/run` | Re-ejecuta E1–E4 con `sizes`, `repetitions`, `seed` |
| GET | `/api/circom/status` | Artefactos, herramientas, prueba y clave de verificación |
| POST | `/api/circom/verify` | Ejecuta `snarkjs groth16 verify` sobre los artefactos |
| GET | `/api/batch/example` | Genera un lote JSON reproducible (`n`, `seed`, `invalid_ratio`) |
| POST | `/api/batch/validate` | Valida un lote multipart (máx. 5 MB y 2 000 instancias) |

`GET /` redirige a `/docs` (Swagger UI). Los errores de esquema devuelven 422,
los lotes mal formados 400 y un caso inexistente 404. Las respuestas de
validación e inspección incluyen la traza R1CS didáctica (la asignación contiene
`secret`) porque el backend simula prover y verificador; el secreto no se
escribe en logs ni se persiste, y el transcript Schnorr (12 B) no lo contiene.

### Levantar la API

```powershell
cd zkp/backend
python -m pip install -r requirements-api.txt
python -m uvicorn api.app:app --host 127.0.0.1 --port 8000 --reload
```

Documentación interactiva: <http://127.0.0.1:8000/docs>.

Desde `zkp/` también puedes usar `run-dev.ps1` (backend + frontend en
desarrollo) o `run-prod.ps1` (build + producción local).

## Pruebas

```powershell
cd zkp/backend
$env:RUN_CIRCOM = "1"   # incluye la integración real con snarkjs
python -m unittest discover -s tests -v
```

- 62 pruebas del núcleo (circuito, R1CS, Schnorr, pipeline, instancias,
  benchmark y Circom si `RUN_CIRCOM=1`).
- 26 pruebas de la API con `TestClient` en `tests/test_api.py`.
- Total: **88 pruebas OK** en el entorno de referencia (Python 3.12,
  Circom 2.2.3, snarkjs 0.7.6, Node.js 26).

## CLI original

```powershell
python cli.py demo --algoritmo r1cs
python cli.py generar --n 100 --semilla 42 --salida instancias/lote.json
python cli.py validar --instancia instancias/lote.json --algoritmo r1cs --comparar
python cli.py benchmark --tamanos 10,50,100,500,1000,5000 --repeticiones 5
```

## Formato de instancia para lotes

`POST /api/batch/validate` acepta una lista o un objeto con `instances`:

```json
{
  "label": "valida",
  "public": {
    "ticket_id": 20260081,
    "attraction_code": 1,
    "issue_day": 280,
    "validity_days": 10,
    "public_tag": 141897517,
    "public_key": 1178774112
  },
  "witness": { "secret": 73129 },
  "context": "CUSCO|ticket=20260081|attraction=1|day=280"
}
```

La etiqueta esperada es `instance.is_valid`, es decir, `label == "valida"`
significa ACEPTAR; cualquier otra etiqueta significa RECHAZAR.

## Circom + Groth16

```powershell
cd circom
powershell -ExecutionPolicy Bypass -File .\build.ps1
```

Los artefactos ya generados están en `circom/build/`. Resumen verificado:
circuito compilado con 11 restricciones, 16 wires, 5 entradas públicas y 1
privada; `snarkjs groth16 verify verification_key.json public.json proof.json`
responde `OK`. La prueba Groth16 ocupa cientos de bytes, frente a los 12 bytes
del transcript Schnorr educativo.

## Evidencia experimental incluida

`resultados/experimentos.csv` contiene la línea base (semilla 2026):

- E1 equivalencia directo vs R1CS: 400/400.
- E2 tiempos y memoria por tamaño y algoritmo (5 repeticiones).
- E3 Schnorr: 200 pruebas, media ≈ 0,0196 ms, prueba de 12 B.
- E4 detección: 4/4 por algoritmo; aceptación: 100/100 por algoritmo.

La documentación ampliada está en `docs/documentacion_tecnica.md` y el
informe final en `../../informe_entrega3.tex`.
