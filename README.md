# Prototipo — Circuitos aritméticos y pruebas educativas de conocimiento cero (Entrega 2)

Proyecto semestral de **Algoritmos Avanzados** (UNSAAC, Grupo 8).
Validación educativa de boletos turísticos en Cusco mediante un circuito
aritmético y pruebas de conocimiento cero.

> **Advertencia:** implementación académica. Los parámetros del prototipo
> Schnorr son deliberadamente pequeños y la etiqueta algebraica no es un hash
> criptográfico. No usar para boletos reales ni para proteger información real.

## Alternativas implementadas

| Alternativa | Módulo | Descripción |
|---|---|---|
| A. Evaluación directa | `circuit.validate_direct` | Evalúa las tres restricciones del circuito en tiempo constante. |
| B. Sistema R1CS | `circuit.build_r1cs` + `evaluate_r1cs` | Construye 13 restricciones $A\cdot B-C=0$ (incluye rango con variables auxiliares) y las evalúa. |
| Prueba de conocimiento | `zk_schnorr` | Schnorr no interactivo con Fiat–Shamir + simulador HVZK educativo. |
| Circuito ZK real | `circom/ticket.circom` | Circuito Circom 2 compilado a R1CS y probado con Groth16 (`snarkjs`). |

La restricción de vigencia $1 \le v \le 10$ se codifica en R1CS/Circom como
$\prod_{i=1}^{10}(v-i)=0$, válida porque el campo es un dominio de integridad.

## Estructura

```
zkp/
├── circuit.py             # circuito directo + R1CS (construcción y evaluación)
├── zk_schnorr.py          # prueba Schnorr, verificador y simulador HVZK
├── instances.py           # generación/persistencia de instancias y dataset
├── pipeline.py            # flujo integrado circuito -> prueba -> decisión
├── benchmark.py           # experimentos E1..E4 y exportación CSV
├── cli.py                 # interfaz común de línea de comandos
├── main.py                # menú interactivo (casos fijos + entrada manual)
├── tests/                 # 62 pruebas unitarias, integración y aleatorias
├── circom/                # circuito Circom, scripts y artefactos Groth16
├── instancias/            # datasets JSON reproducibles
├── resultados/            # resultados experimentales CSV
└── docs/                  # documentación técnica y bitácora
```

## Requisitos

- Python 3.10+ (probado con 3.12.10). Sin dependencias externas.
- Opcional para la parte ZK real: Node.js 18+, `snarkjs` 0.7+ y `circom` 2.2+.

## Ejecución

```bash
# Menú interactivo (alternativa directa)
python main.py

# Menú con la alternativa R1CS
python main.py --algoritmo r1cs

# Demostración por CLI
python cli.py demo --algoritmo r1cs

# Generar y validar un lote reproducible
python cli.py generar --n 100 --semilla 42 --salida instancias/lote.json
python cli.py validar --instancia instancias/lote.json --algoritmo r1cs --comparar

# Experimento completo -> resultados/experimentos.csv
python cli.py benchmark --tamanos 10,50,100,500,1000,5000 --repeticiones 5
```

## Pruebas

```bash
python -m unittest discover -s tests -v
```

Resultado de referencia: **62 pruebas OK** (la prueba de disponibilidad de
Circom se ejecuta definiendo `RUN_CIRCOM=1`).

## Circuito Circom + Groth16

```powershell
cd circom
powershell -ExecutionPolicy Bypass -File .\build.ps1
```

En Linux/macOS/WSL: `./build.sh`.

El script compila el circuito, ejecuta una ceremonia local de powers of tau,
genera la prueba Groth16 y la verifica. Artefactos en `circom/build/`.

## Resultados preliminares (resumen)

- Equivalencia directa vs R1CS: 400/400 instancias coinciden con el resultado esperado.
- Detección de casos adversos: 4/4 en ambas alternativas.
- R1CS: 13 restricciones, 17 señales, 52 coeficientes no nulos.
- Costo por boleto: ~0,57 µs (directo) frente a ~30 µs (R1CS) en Python.
- Groth16: prueba de 803 bytes, verificación con `snarkjs` en ~385 ms
  (incluye arranque de Node.js), 11 restricciones y 5 entradas públicas.

Detalle completo en `resultados/experimentos.csv` y en el informe
`../informe_entrega2.tex`.
