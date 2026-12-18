$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$py = Join-Path $root '.venv\Scripts\python.exe'
$pgReady = 'C:\Program Files\PostgreSQL\17\bin\pg_isready.exe'

function Test-Port([int]$port) {
    (Test-NetConnection localhost -Port $port -WarningAction SilentlyContinue).TcpTestSucceeded
}

function Wait-Until([scriptblock]$condition, [string]$what, [int]$seconds = 60) {
    for ($i = 0; $i -lt $seconds; $i++) {
        if (& $condition) { return $true }
        Start-Sleep -Seconds 1
    }
    Write-Host "ZAMAN ASIMI: $what hazir olmadi." -ForegroundColor Red
    return $false
}

if (-not (Test-Path $py)) { throw "Sanal ortam bulunamadi: $py  (README'deki kurulum adimlarini izleyin)" }

Write-Host '[1/4] PostgreSQL baslatiliyor...' -ForegroundColor Cyan
& (Join-Path $root 'scripts\start-db.ps1') | Out-Null
if (-not (Wait-Until { & $pgReady -h localhost -p 5432 *> $null; $LASTEXITCODE -eq 0 } 'PostgreSQL')) { exit 1 }

Write-Host '[2/4] Veritabani guncelleniyor (migrate + seed)...' -ForegroundColor Cyan
Push-Location $root
& $py manage.py migrate --noinput | Select-Object -Last 1
& $py manage.py seed | Out-Null
Pop-Location

Write-Host '[3/4] Sunucular aciliyor...' -ForegroundColor Cyan
if (Test-Port 8000) {
    Write-Host '      Django zaten calisiyor (8000).'
} else {
    $cmd = "`$Host.UI.RawUI.WindowTitle = 'RentGo - Backend (Django 8000)'; Set-Location '$root'; & '$py' manage.py runserver"
    Start-Process powershell -ArgumentList '-NoExit', '-Command', $cmd
}
if (Test-Port 5180) {
    Write-Host '      Vite zaten calisiyor (5180).'
} else {
    $cmd = "`$Host.UI.RawUI.WindowTitle = 'RentGo - Frontend (Vite 5180)'; Set-Location '$root\frontend'; npm run dev"
    Start-Process powershell -ArgumentList '-NoExit', '-Command', $cmd
}

Write-Host '[4/4] Sunucularin hazir olmasi bekleniyor...' -ForegroundColor Cyan
$apiOk = Wait-Until { Test-Port 8000 } 'Django' 60
$webOk = Wait-Until { Test-Port 5180 } 'Vite' 90
if ($apiOk -and $webOk) {
    Write-Host ''
    Write-Host 'HAZIR' -ForegroundColor Green
    Write-Host '  Site:        http://localhost:5180'
    Write-Host '  API dokuman: http://localhost:8000/api/docs'
    Start-Process 'http://localhost:5180'
}
