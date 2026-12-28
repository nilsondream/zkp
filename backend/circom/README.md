# Circom + snarkjs (Entrega 2)

Circuito `ticket.circom`: version Circom/Groth16 del circuito educativo de
validacion de boletos turisticos. Implementa la misma relacion algebraica y la
misma restriccion de rango que `../circuit.py`.

## Requisitos

- Node.js 18+ y `snarkjs` (`npm install -g snarkjs`)
- `circom` 2.x (binario de Rust: <https://docs.circom.io/getting-started/installation/>)
- Python 3.10+ (solo para generar `input.json`)

## Flujo reproducible

PowerShell (Windows):

```powershell
./build.ps1
```

Bash:

```bash
./build.sh
```

El script ejecuta:

1. `circom ticket.circom --r1cs --wasm --sym -o build`
2. Ceremonia local de powers of tau (`bn128`, 2^12 restricciones)
3. `snarkjs groth16 setup` y contribucion del zkey
4. Generacion del witness desde `input.json`
5. `snarkjs groth16 prove` y `snarkjs groth16 verify`

## Archivos generados

| Archivo | Contenido |
|---|---|
| `build/ticket.r1cs` | Sistema de restricciones compilado |
| `build/ticket.sym` | Mapa de senales |
| `build/ticket_js/ticket.wasm` | Testigo/maquina de generacion de witness |
| `build/witness.wtns` | Witness de la instancia de prueba |
| `build/proof.json` | Prueba Groth16 |
| `build/public.json` | Senales publicas |
| `build/verification_key.json` | Clave de verificacion |

## Entrada

`input.json` se genera desde la instancia de demostracion con:

```bash
python ../cli.py circom-input --salida input.json
```

o se copia desde `input.example.json`. Los valores son los mismos del ejemplo
manual de la Entrega 1 (`secret=73129`, `ticketId=20260081`, etc.).

## Observacion sobre el campo

El prototipo Python usa `p = 2^31 - 1`. Circom/Groth16 opera sobre el campo
BN254. Para que ambos circuitos coincidan, las instancias generadas mantienen
la etiqueta por debajo de `2^31 - 1`; asi la reduccion modular de Python no
altera el valor y la ecuacion lineal es identica en ambos campos. Esta es una
decision de compatibilidad educativa, no una propiedad criptografica.
