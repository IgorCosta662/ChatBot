@echo off
chcp 65001 >nul
title OmniBot Studio - Servidor Web Completo
cd /d "%~dp0"
echo ========================================================
echo Iniciando OmniBot Studio Atualizado (Modo Web)
echo Acesse no navegador: http://localhost:5173
echo ========================================================
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":3001" ^| findstr "LISTENING"') do (
  taskkill /F /PID %%a >nul 2>&1
)
start "" http://localhost:5173
npm run dev
pause
