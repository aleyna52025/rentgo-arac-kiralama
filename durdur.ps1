foreach ($port in 5180, 8000) {
    $listeners = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    foreach ($l in $listeners) {
        $p = Get-Process -Id $l.OwningProcess -ErrorAction SilentlyContinue
        if ($p) {
            Write-Host "Port $port kapatiliyor ($($p.ProcessName), pid $($p.Id))"
            Stop-Process -Id $p.Id -Force
        }
    }
}

& (Join-Path $PSScriptRoot 'scripts\stop-db.ps1')
Write-Host 'Hepsi durduruldu. (Acik kalan PowerShell pencerelerini kapatabilirsiniz.)'
