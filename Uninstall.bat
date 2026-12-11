@echo off
setlocal
title Aegis Browser - Deinstallation
echo.
echo  Aegis Browser entfernen
echo  -----------------------
echo.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\uninstall.ps1" %*
set "RC=%ERRORLEVEL%"
echo.
if not "%RC%"=="0" (
  echo Die Deinstallation wurde nicht abgeschlossen. Code: %RC%
)
pause
exit /b %RC%
