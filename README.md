# Boleto Cusco ZK — Grupo 8 (Algoritmos Avanzados, UNSAAC)

Prototipo académico de **circuitos aritméticos y pruebas educativas de
conocimiento cero** aplicado a la validación de boletos turísticos en Cusco.
Incluye:

- **Núcleo Python sin dependencias** (`backend/`): evaluación directa y R1CS
  del circuito, prueba Schnorr no interactiva con Fiat–Shamir, simulador HVZK,
  pipeline de validación, generador de instancias y benchmark E1–E4.
- **Circuito Circom + Groth16** (`backend/circom/`): `ticket.circom`, artefactos
  compilados y verificación real con `snarkjs`.
- **API REST FastAPI** (`backend/api/`): capa de presentación sobre el núcleo.
- **Interfaz web Next.js 16** (`frontend/`): nueve páginas que presentan y
  llaman a la API; ninguna contiene lógica criptográfica.

> **Advertencia:** los parámetros Schnorr son deliberadamente pequeños
> (`p = 2^31 - 1`, `Q = p - 1`, no primo), la etiqueta algebraica es lineal y
> la ceremonia Groth16 es local. No usar con boletos reales.

## Estructura

```
zkp/
├── backend/            Núcleo Python, API FastAPI, Circom y pruebas
│   ├── *.py            circuit.py, zk_schnorr.py, instances.py, pipeline.py, benchmark.py...
│   ├── api/            app.py, services.py, schemas.py
│   ├── circom/         ticket.circom, build.ps1/build.sh, build/ (artefactos)
│   ├── tests/          6 archivos de prueba (62 núcleo + 26 API = 88)
│   ├── docs/           documentacion_tecnica.md, bitacora.md
│   ├── instancias/     demo.json
│   ├── resultados/     experimentos.csv (línea base E1–E4)
│   └── requirements.txt / requirements-api.txt
├── frontend/           Next.js 16 + React 19 + Tailwind CSS 4
│   └── src/app/        /, /validar, /casos, /r1cs, /modelo, /lote, /benchmark, /circom, /acerca
├── run-dev.ps1         Backend con --reload + Next dev
└── run-prod.ps1        pnpm build + backend + next start
```

## Inicio rápido (Windows, ejecución local)

Requisitos: Python 3.10+ con las dependencias de `backend/requirements-api.txt`
(`fastapi`, `uvicorn`, `python-multipart`, `httpx`) y Node.js con `pnpm`.
`snarkjs` y `circom` solo son necesarios para verificar Groth16 en vivo o
reconstruir los artefactos; los artefactos ya están incluidos.

```powershell
cd zkp
# 1) Instalar dependencias (una sola vez)
python -m pip install -r backend/requirements-api.txt
cd frontend ; pnpm install ; cd ..

# 2) Levantar todo en desarrollo (backend :8000 + frontend :3000)
powershell -ExecutionPolicy Bypass -File .\run-dev.ps1

# ...o en modo producción local (compila y sirve next start)
powershell -ExecutionPolicy Bypass -File .\run-prod.ps1
```

También se pueden levantar por separado:

```powershell
# Terminal 1 — API
cd zkp/backend
python -m uvicorn api.app:app --host 127.0.0.1 --port 8000

# Terminal 2 — Frontend
cd zkp/frontend
pnpm dev        # o: pnpm build ; pnpm start
```

Abre <http://localhost:3000>. La documentación interactiva de la API está en
<http://127.0.0.1:8000/docs>. El frontend reenvía `/api/backend/*` a
`http://127.0.0.1:8000/api/*` mediante un rewrite de Next.js (configurable con
la variable de entorno `BACKEND_URL`).

## Rutas de la interfaz

| Ruta | Contenido |
|---|---|
| `/` | Inicio: flujo, ecuaciones, cifras y accesos |
| `/validar` | Laboratorio de validación con boletos coherentes o recibidos, presets y evidencia |
| `/casos` | Los cinco casos adversos ejecutados en vivo |
| `/r1cs` | Inspector de las 13 restricciones y las 17 señales |
| `/modelo` | Reglas, señales, restricciones, Schnorr, Circom y limitaciones |
| `/lote` | Carga de JSON, ejemplo reproducible y resultados por instancia |
| `/benchmark` | Línea base E1–E4, gráficos SVG, ejecución en vivo y CSV |
| `/circom` | Artefactos Circom/Groth16, código y verificación con snarkjs |
| `/acerca` | Alcance, arquitectura, API y honestidad académica |

## Pruebas y verificación

```powershell
# Backend: 88 pruebas (62 núcleo + 26 API); RUN_CIRCOM=1 añade la integración real con snarkjs
cd zkp/backend
$env:RUN_CIRCOM = "1"
python -m unittest discover -s tests -v

# Frontend: lint y compilación de producción
cd zkp/frontend
pnpm lint
pnpm build
```

## Modelo en una página

- Campo primo `p = 2^31 - 1 = 2 147 483 647`.
- Etiqueta pública lineal `tag = (ticket_id·a1 + attraction_code·a2 + issue_day·a3 + validity_days·a4 + secret) mod p`.
- Clave pública Schnorr `pk = g^secret mod p`, `g = 5`.
- R1CS didáctico: **13 filas** = identidad de witness, etiqueta del boleto,
  inicialización de rango y nueve pasos que verifican `1 ≤ validity_days ≤ 10`.
  17 señales (`one`, 5 públicas, `secret`, 10 auxiliares de rango).
- Schnorr no interactivo con Fiat–Shamir ligado al contexto del boleto;
  transcript de 3 enteros = **12 bytes**.
- Circom/Groth16: `ticket.circom` compila a 11 restricciones, 16 wires, 5
  entradas públicas y 1 privada; la prueba Groth16 se verifica con
  `snarkjs groth16 verify`.

La documentación ampliada está en [`backend/README.md`](backend/README.md),
[`backend/docs/documentacion_tecnica.md`](backend/docs/documentacion_tecnica.md)
y el informe final en [`../informe_entrega3.tex`](../informe_entrega3.tex).
