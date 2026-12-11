@echo off
setlocal
title Aegis Browser - Installation
echo.
echo  Aegis Browser - Installation und Update
echo  ---------------------------------------
echo.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\install.ps1" %*
set "RC=%ERRORLEVEL%"
echo.
if not "%RC%"=="0" (
  echo Die Installation wurde nicht abgeschlossen. Code: %RC%
) else (
  echo Fertig.
)
echo.
pause
exit /b %RC%
