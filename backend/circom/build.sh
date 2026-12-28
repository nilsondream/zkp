#!/usr/bin/env bash
# Build reproducible del circuito Circom + prueba Groth16 (Linux/macOS/WSL)
set -euo pipefail
cd "$(dirname "$0")"

# Permite usar un binario local en ../tools.
if [ -x "../tools/circom" ]; then
  PATH="$(cd .. && pwd)/tools:$PATH"
fi

command -v circom >/dev/null || { echo "Falta circom en PATH"; exit 1; }
command -v snarkjs >/dev/null || { echo "Falta snarkjs (npm i -g snarkjs)"; exit 1; }
command -v node >/dev/null || { echo "Falta node"; exit 1; }

mkdir -p build

echo "== Generando input.json =="
PYTHONPATH=.. python ../cli.py circom-input --salida input.json

echo "== Compilando circuito =="
circom ticket.circom --r1cs --wasm --sym -o build

echo "== Ceremonia local powers of tau =="
if [ ! -f build/pot12_final.ptau ]; then
  snarkjs powersoftau new bn128 12 build/pot12_0000.ptau -v
  snarkjs powersoftau contribute build/pot12_0000.ptau build/pot12_0001.ptau \
    --name="grupo8-entrega2" -v -e="entropia-local-grupo8-2026"
  snarkjs powersoftau prepare phase2 build/pot12_0001.ptau build/pot12_final.ptau -v
fi

echo "== Setup Groth16 =="
snarkjs groth16 setup build/ticket.r1cs build/pot12_final.ptau build/ticket_0000.zkey
snarkjs zkey contribute build/ticket_0000.zkey build/ticket_final.zkey \
  --name="grupo8-entrega2" -v -e="entropia-zkey-grupo8-2026"
snarkjs zkey export verificationkey build/ticket_final.zkey build/verification_key.json

echo "== Generando witness, prueba y verificacion =="
node build/ticket_js/generate_witness.js build/ticket_js/ticket.wasm input.json build/witness.wtns
snarkjs groth16 prove build/ticket_final.zkey build/witness.wtns build/proof.json build/public.json
snarkjs groth16 verify build/verification_key.json build/public.json build/proof.json

echo "== Listo: build/proof.json y build/public.json =="
