$root = Split-Path $PSScriptRoot -Parent
$psql = 'C:\Program Files\PostgreSQL\17\bin\psql.exe'
$url = (Get-Content (Join-Path $root '.env') | Where-Object { $_ -match '^DATABASE_URL=' }) -replace '^DATABASE_URL=', ''
chcp 65001 | Out-Null
$env:PGCLIENTENCODING = 'UTF8'
$Host.UI.RawUI.WindowTitle = 'RentGo - Veritabani (PostgreSQL)'
Write-Host 'RentGo veritabanina baglaniliyor...' -ForegroundColor Cyan
Write-Host 'Ornek komutlar:  \dt   (tablolar)   \d reservations_reservation   (tablo yapisi)   \q   (cikis)' -ForegroundColor DarkGray
& $psql $url.Trim()
