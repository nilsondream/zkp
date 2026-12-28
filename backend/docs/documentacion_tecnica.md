# Documentación técnica — Entrega 2

**Proyecto:** Circuitos aritméticos y pruebas educativas de conocimiento cero
aplicadas a la validación de boletos turísticos en Cusco.
**Grupo:** 8 — Algoritmos Avanzados, UNSAAC, semestre 2026-II.

## 1. Arquitectura

El sistema se organiza en capas con dependencias unidireccionales:

```
instances.py ──► circuit.py ──► pipeline.py ──► cli.py / main.py
      │              ▲                │
      └──────────────┘                └──► zk_schnorr.py
benchmark.py ──► circuit.py, instances.py, zk_schnorr.py

circom/ticket.circom ──► (circom) ──► ticket.r1cs ──► (snarkjs/Groth16)
          ▲
          └── input.json generado por cli.py circom-input
```

- `instances.py` genera boletos válidos y manipulados; no depende de la
  interfaz.
- `circuit.py` expone dos evaluadores con la misma firma lógica
  `(TicketPublic, TicketWitness) -> bool`.
- `pipeline.py` compone circuito + prueba + simulación; es la única capa que
  conoce el flujo completo.
- `cli.py` y `main.py` son adaptadores de presentación; no contienen lógica
  algorítmica.
- `benchmark.py` mide las alternativas sin modificarlas.

## 2. Módulos

### `circuit.py`
| Elemento | Rol | Complejidad |
|---|---|---|
| `ticket_tag` | Etiqueta lineal sobre el campo | $O(1)$ |
| `validate_direct` | Evalúa identidad, etiqueta y rango | $O(1)$ |
| `build_r1cs` | Construye 13 restricciones | $O(m)$ |
| `build_assignment` | Calcula señales auxiliares de rango | $O(m)$ |
| `evaluate_r1cs` | Comprueba cada fila $A\cdot B-C=0$ | $O(m\cdot\text{nnz})$ |
| `validate_r1cs` | Une construcción + asignación + evaluación | $O(m\cdot\text{nnz})$ |

Campo: $p=2^{31}-1$. Señales públicas: `ticket_id`, `attraction_code`,
`issue_day`, `validity_days`, `public_tag`. Señal privada: `secret`.
Auxiliares: `range_1..range_10` y la constante `one`.

### `zk_schnorr.py`
- Grupo multiplicativo módulo $P=2^{31}-1$, generador $G=5$, orden $Q=P-1$.
- `prove`: $u=G^r$, $c=H(u\|h\|\text{contexto})$, $z=r+cx \bmod Q$.
- `verify`: recalcula $c$ (Fiat–Shamir) y comprueba $G^z=u\cdot h^c$.
- `simulate` / `verify_interactive`: evidencia pedagógica de HVZK; el
  challenge no se deriva del compromiso, por lo que no se usa `verify`.
- `serialize_proof`: tres enteros de 32 bits = 12 bytes.

### `instances.py`
- `make_ticket`: deriva etiqueta y clave pública de forma coherente.
- `tamper_secret`, `tamper_validity`, `tamper_tag`: casos adversos.
- `generate_dataset(n, seed, invalid_ratio)`: reproducibilidad por semilla.
- `save_instances` / `load_instances`: JSON con campo, instancias y etiqueta.
- `circom_input`: traduce una instancia al formato de señales de Circom.

### `benchmark.py`
Experimentos E1–E4; escribe CSV con columnas:
`experimento, n, algoritmo, repeticion, tiempo_total_ms, tiempo_medio_ms,
memoria_pico_kb, exitos, total, tasa_exito, nota`.

### `cli.py`
| Comando | Uso |
|---|---|
| `demo` | Ejecuta la instancia fija con la alternativa elegida |
| `validar` | Procesa un JSON y puede comparar ambas alternativas |
| `generar` | Crea datasets reproducibles |
| `benchmark` | Ejecuta E1–E4 y exporta CSV |
| `circom-input` | Genera `input.json` para Circom |
| `menu` | Abre el menú interactivo |

## 3. Formatos

Entrada de instancia (JSON):

```json
{
  "field": 2147483647,
  "count": 2,
  "instances": [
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
  ]
}
```

Entrada Circom (`circom/input.example.json`):

```json
{
  "secret": 73129,
  "ticketId": 20260081,
  "attractionCode": 1,
  "issueDay": 280,
  "validityDays": 10,
  "publicTag": 141897517
}
```

## 4. Decisiones técnicas

1. **Dos alternativas reales, no dos nombres.** La alternativa R1CS construye
   y evalúa filas; además incluye el rango como restricciones, algo que la
   Entrega 1 no hacía.
2. **Producto cero para el rango.** Evita comparaciones no algebraicas y es
   directamente traducible a Circom.
3. **Etiqueta por debajo de $2^{31}-1$.** Los generadores acotan los datos para
   que no exista reducción modular en Python; así el circuito Circom (BN254)
   calcula el mismo valor. Es una decisión de compatibilidad educativa.
4. **La prueba solo se genera si el circuito pasa.** Replica el flujo de un
   punto de control y evita gastar exponenciaciones en instancias inválidas.
5. **Semillas explícitas.** Todo dataset y experimento es reproducible.
6. **Circom 2 + Groth16 con ceremonia local.** No se usan parámetros de
   producción ni se despliega un verificador en cadena.

## 5. Instalación y ejecución

### Python
```bash
cd zkp
python --version            # 3.10+
python -m unittest discover -s tests -v
python cli.py demo --algoritmo r1cs
python cli.py benchmark
```

### Circom + snarkjs
```bash
npm install -g snarkjs
# circom 2.x: binario oficial o compilación con Rust
cd zkp/circom
./build.sh                  # o build.ps1 en Windows
```

En Windows, el repositorio admite un binario local en `zkp/tools/circom.exe`;
`build.ps1` lo agrega al `PATH` automáticamente.

## 6. Complejidad

| Operación | Tiempo | Espacio |
|---|---|---|
| Etiqueta / validación directa | $O(1)$ | $O(1)$ |
| Construcción R1CS | $O(m)$ | $O(m)$ |
| Evaluación R1CS | $O(m\cdot \bar{k})$ | $O(m)$ para el detalle |
| Witness de rango | $O(10)$ | $O(10)$ |
| Schnorr prove/verify | $O(\log Q)$ | $O(1)$ |
| Generación de dataset | $O(n)$ | $O(n)$ |

$m=13$ restricciones en Python y $m=11$ en Circom; $\bar{k}$ es la cantidad
media de coeficientes no nulos por fila (4 en este circuito).

## 7. Limitaciones conocidas

- $Q=P-1$ no es primo; el orden del subgrupo generado por $G$ no está
  garantizado. Es aceptable solo con fines didácticos.
- `verify_interactive` no ata el challenge al compromiso; el simulador se
  acepta por diseño.
- La etiqueta es lineal; un atacante con acceso a varias etiquetas podría
  plantear ecuaciones. No hay seguridad real.
- Groth16 requiere una ceremonia de confianza; la del proyecto es local.
- El circuito Circom no incluye lógica de identidad ni revocación de boletos.
- El tiempo de `snarkjs` medido incluye el arranque de Node.js.
