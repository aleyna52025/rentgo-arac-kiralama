@echo off
title RentGo - Baslat
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0baslat.ps1"
if errorlevel 1 (
  echo.
  echo Baslatma sirasinda hata olustu. Yukaridaki mesaji kontrol edin.
)
echo.
pause
