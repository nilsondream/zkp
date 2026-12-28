# Compila el frontend (next build) y levanta backend FastAPI + frontend Next.js
# en modo produccion local. Uso:  cd zkp ;  powershell -ExecutionPolicy Bypass -File .\run-prod.ps1
param(
    [switch]$NoBrowser,
    [switch]$SkipBuild
)

$ErrorActionPreference = "Stop"

$root = $PSScriptRoot
$backendDir = Join-Path $root "backend"
$frontendDir = Join-Path $root "frontend"

function Resolve-Command([string]$name, [string]$fallback) {
    $cmd = Get-Command $name -ErrorAction SilentlyContinue
    if ($null -eq $cmd) { return $fallback }
    return $cmd.Source
}

function Stop-ProcessTree($process) {
    if ($null -eq $process) { return }
    try {
        if (-not $process.HasExited) {
            & taskkill /PID $process.Id /T /F 2>$null | Out-Null
        }
    } catch {
        # El proceso ya termino.
    }
}

function Wait-Http([string]$url, [int]$timeoutSec, $process, [string]$label) {
    $deadline = (Get-Date).AddSeconds($timeoutSec)
    while ((Get-Date) -lt $deadline) {
        if ($process -and $process.HasExited) { return $false }
        try {
            $response = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 2
            if ($response.StatusCode -ge 200 -and $response.StatusCode -lt 500) { return $true }
        } catch {
            # Aun no responde.
        }
        Start-Sleep -Milliseconds 500
    }
    Write-Host "[run-prod] Tiempo de espera agotado para $label ($url)." -ForegroundColor Yellow
    return $false
}

$python = Resolve-Command "python" "python"
$pnpm = Resolve-Command "pnpm.cmd" "pnpm.cmd"

if (-not (Test-Path $backendDir)) { throw "No existe la carpeta $backendDir" }
if (-not (Test-Path $frontendDir)) { throw "No existe la carpeta $frontendDir" }
if (-not (Test-Path (Join-Path $frontendDir "node_modules"))) {
    Write-Host "[run-prod] Faltan dependencias del frontend. Ejecutando pnpm install..." -ForegroundColor Yellow
    Push-Location $frontendDir
    try {
        & $pnpm install
        if ($LASTEXITCODE -ne 0) { throw "pnpm install fallo con codigo $LASTEXITCODE" }
    } finally {
        Pop-Location
    }
}

if (-not $SkipBuild) {
    Write-Host ""
    Write-Host "[run-prod] Compilando frontend con pnpm build..." -ForegroundColor Cyan
    Push-Location $frontendDir
    try {
        & $pnpm build
        if ($LASTEXITCODE -ne 0) { throw "pnpm build fallo con codigo $LASTEXITCODE" }
    } finally {
        Pop-Location
    }
}

Write-Host ""
Write-Host "  Boleto Cusco ZK - produccion local" -ForegroundColor Cyan
Write-Host "  Backend : http://127.0.0.1:8000  (docs: /docs)"
Write-Host "  Frontend: http://localhost:3000"
Write-Host ""

$backend = $null
$frontend = $null

try {
    $backend = Start-Process -FilePath $python `
        -ArgumentList @("-m", "uvicorn", "api.app:app", "--host", "127.0.0.1", "--port", "8000") `
        -WorkingDirectory $backendDir -PassThru -NoNewWindow

    $frontend = Start-Process -FilePath $pnpm `
        -ArgumentList @("start") `
        -WorkingDirectory $frontendDir -PassThru -NoNewWindow

    $backendReady = Wait-Http "http://127.0.0.1:8000/api/health" 45 $backend "backend"
    $frontendReady = Wait-Http "http://127.0.0.1:3000/" 60 $frontend "frontend"

    if (-not $backendReady) {
        throw "El backend no respondio en http://127.0.0.1:8000/api/health. Revisa que el puerto 8000 este libre y que las dependencias de requirements-api.txt esten instaladas."
    }
    if (-not $frontendReady) {
        throw "El frontend no respondio en http://localhost:3000. Revisa que exista la compilacion (.next) y la salida de Next.js."
    }

    Write-Host ""
    Write-Host "[run-prod] Servidores listos en modo produccion local." -ForegroundColor Green
    Write-Host "[run-prod] Abre http://localhost:3000  (Ctrl+C para detener ambos)." -ForegroundColor Green
    Write-Host ""

    if (-not $NoBrowser) {
        try { Start-Process "http://localhost:3000" | Out-Null } catch { }
    }

    while ($true) {
        Start-Sleep -Seconds 2
        if ($backend.HasExited) {
            throw "El backend se detuvo (codigo $($backend.ExitCode)). Revisa los mensajes anteriores."
        }
        if ($frontend.HasExited) {
            throw "El frontend se detuvo (codigo $($frontend.ExitCode)). Revisa los mensajes anteriores."
        }
    }
} finally {
    Stop-ProcessTree $frontend
    Stop-ProcessTree $backend
    Write-Host ""
    Write-Host "[run-prod] Servidores detenidos." -ForegroundColor Cyan
}
