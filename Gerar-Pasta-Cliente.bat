@echo off
chcp 65001 >nul
set "PATH=C:\Program Files\nodejs;%PATH%"
title Gerador da Pasta Versao-Cliente (Pronta para Entregar)
cd /d "%~dp0"
echo ========================================================
echo 1/2 Compilando interface visual atualizada...
echo ========================================================
call npm run build
if %errorlevel% neq 0 (
  echo [ERRO] Falha ao compilar interface.
  pause
  exit /b 1
)
echo ========================================================
echo 2/2 Gerando pasta Versao-Cliente protegida e minificada...
echo ========================================================
node scripts/build-client-package.js
echo.
echo PRONTO! Agora basta copiar a pasta "Versao-Cliente" para o PC do seu cliente!
pause
