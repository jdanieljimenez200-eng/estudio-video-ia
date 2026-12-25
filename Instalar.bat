@echo off
title Instalar el estudio
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0instalador\instalar.ps1" %*
set codigo=%errorlevel%
if not "%codigo%"=="0" if "%~1"=="" pause
exit /b %codigo%
