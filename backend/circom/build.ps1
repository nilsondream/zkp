# Build reproducible del circuito Circom + prueba Groth16 (Windows PowerShell)
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

Write-Host "== 1. Verificando herramientas =="
# Permite usar un binario local en ../tools (util en Windows sin instalador).
$localCircom = Join-Path (Resolve-Path "..").Path "tools\circom.exe"
if (Test-Path $localCircom) {
    $env:PATH = (Split-Path $localCircom) + ";" + $env:PATH
}
if (-not (Get-Command circom -ErrorAction SilentlyContinue)) {
    throw "circom no esta en PATH. Instale Circom 2.x."
}
if (-not (Get-Command snarkjs -ErrorAction SilentlyContinue)) {
    throw "snarkjs no esta en PATH. Ejecute: npm install -g snarkjs"
}
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    throw "node no esta en PATH."
}

New-Item -ItemType Directory -Force -Path build | Out-Null

Write-Host "== 2. Generando input.json =="
$env:PYTHONPATH = (Resolve-Path "..").Path
python ../cli.py circom-input --salida input.json

Write-Host "== 3. Compilando circuito =="
circom ticket.circom --r1cs --wasm --sym -o build

Write-Host "== 4. Ceremonia local powers of tau =="
if (-not (Test-Path "build/pot12_final.ptau")) {
    snarkjs powersoftau new bn128 12 build/pot12_0000.ptau -v
    snarkjs powersoftau contribute build/pot12_0000.ptau build/pot12_0001.ptau `
        --name="grupo8-entrega2" -v -e="entropia-local-grupo8-2026"
    snarkjs powersoftau prepare phase2 build/pot12_0001.ptau build/pot12_final.ptau -v
}

Write-Host "== 5. Setup Groth16 =="
snarkjs groth16 setup build/ticket.r1cs build/pot12_final.ptau build/ticket_0000.zkey
snarkjs zkey contribute build/ticket_0000.zkey build/ticket_final.zkey `
    --name="grupo8-entrega2" -v -e="entropia-zkey-grupo8-2026"
snarkjs zkey export verificationkey build/ticket_final.zkey build/verification_key.json

Write-Host "== 6. Generando witness, prueba y verificacion =="
node build/ticket_js/generate_witness.js build/ticket_js/ticket.wasm input.json build/witness.wtns
snarkjs groth16 prove build/ticket_final.zkey build/witness.wtns build/proof.json build/public.json
snarkjs groth16 verify build/verification_key.json build/public.json build/proof.json

Write-Host "== Listo: build/proof.json y build/public.json =="
