@echo off
chcp 65001 >nul
title OmniBot Studio - Aplicativo Desktop Windows
cd /d "%~dp0"
echo ========================================================
echo Abrindo OmniBot Studio Atualizado (Modo Desktop)
echo ========================================================
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":3001" ^| findstr "LISTENING"') do (
  taskkill /F /PID %%a >nul 2>&1
)
node desktop/launch-desktop.js
pause
