@echo off
title Panel del estudio
cd /d "%~dp0"
node panel\servidor.js --abrir
if errorlevel 1 pause
