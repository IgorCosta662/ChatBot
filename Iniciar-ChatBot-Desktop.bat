@echo off
chcp 65001 >nul
set "PATH=C:\Program Files\nodejs;%PATH%"
title OmniBot Studio Multi-Empresas - Aplicativo Desktop Windows
cd /d "%~dp0"
echo ========================================================
echo Abrindo OmniBot Studio Multi-Empresas (Modo Desktop)
echo ========================================================
where node >nul 2>&1
if %errorlevel% neq 0 (
  echo [ERRO] O Node.js ainda nao esta instalado neste PC!
  echo Baixe e instale o Node.js LTS em: https://nodejs.org
  pause
  exit /b 1
)
if not exist "node_modules" (
  echo [1/2] Instalando dependencias do sistema... Aguarde...
  call npm install
)
if not exist "dist\index.html" (
  echo [2/2] Gerando interface Desktop atualizada... Aguarde...
  call npm run build
)
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":3001" ^| findstr "LISTENING"') do (
  taskkill /F /PID %%a >nul 2>&1
)
node desktop/launch-desktop.js
pause
