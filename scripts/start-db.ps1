$bin = 'C:\Program Files\PostgreSQL\17\bin'
$data = "$env:USERPROFILE\pgdata"
if ((Test-NetConnection localhost -Port 5432 -WarningAction SilentlyContinue).TcpTestSucceeded) {
    Write-Host 'PostgreSQL zaten çalışıyor (port 5432).'; exit 0
}
Start-Process -FilePath "$bin\pg_ctl.exe" -ArgumentList @('start', '-D', $data, '-l', "$data\server.log", '-w') -WindowStyle Hidden
Start-Sleep -Seconds 4
if ((Test-NetConnection localhost -Port 5432 -WarningAction SilentlyContinue).TcpTestSucceeded) {
    Write-Host 'PostgreSQL başlatıldı (port 5432).'
} else {
    Write-Host "Başlatılamadı. Günlük: $data\server.log"; exit 1
}
