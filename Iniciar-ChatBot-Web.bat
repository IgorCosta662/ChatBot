@echo off
chcp 65001 >nul
set "PATH=C:\Program Files\nodejs;%PATH%"
title OmniBot Studio Multi-Empresas - Modo Web
cd /d "%~dp0"
echo ========================================================
echo Iniciando OmniBot Studio Multi-Empresas (Modo Web)
echo ========================================================
where node >nul 2>&1
if %errorlevel% neq 0 (
  echo [ERRO] O Node.js ainda nao esta instalado neste PC!
  echo Baixe e instale o Node.js LTS em: https://nodejs.org
  pause
  exit /b 1
)
if not exist "node_modules" (
  echo [1/2] Instalando dependencias na primeira execucao... Aguarde...
  call npm install
)
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":3001" ^| findstr "LISTENING"') do (
  taskkill /F /PID %%a >nul 2>&1
)
start "" http://localhost:5173
call npm run dev
pause
