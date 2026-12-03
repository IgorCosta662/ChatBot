@echo off
chcp 65001 >nul
set "PATH=C:\Program Files\nodejs;%PATH%"
title Painel Mestre de Licencas - Controle de Mensalidades (SEU PC)
cd /d "%~dp0"
echo ========================================================
echo Abrindo SEU Painel Mestre de Licencas e Mensalidades...
echo ========================================================
where node >nul 2>&1
if %errorlevel% neq 0 (
  echo [ERRO] Node.js nao encontrado! Instale em https://nodejs.org
  pause
  exit /b 1
)
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":4000" ^| findstr "LISTENING"') do (
  taskkill /F /PID %%a >nul 2>&1
)
node server.js --open
pause
