@echo off
chcp 65001 >nul
set "PATH=C:\Program Files\nodejs;%PATH%"
title OmniBot Studio - Sistema Inteligente de Atendimento
cd /d "%~dp0"
echo ========================================================
echo Iniciando Sistema de Atendimento Inteligente...
echo ========================================================
where node >nul 2>&1
if %errorlevel% neq 0 (
  echo [ATENCAO] Instale primeiro o Node.js LTS em: https://nodejs.org
  pause
  exit /b 1
)
if not exist "node_modules" (
  echo [Primeira Inicializacao] Instalando componentes no computador... Aguarde...
  call npm install --omit=dev
)
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":3001" ^| findstr "LISTENING"') do (
  taskkill /F /PID %%a >nul 2>&1
)
node desktop/launch-desktop.js
pause
