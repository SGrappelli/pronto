@echo off
setlocal EnableExtensions
chcp 65001 >nul
title Pronto - Desligar
cd /d "%~dp0"

echo.
echo ============================================================
echo    PRONTO  -  Desligar o sistema
echo ============================================================
echo.
echo  Isso para o sistema, mas NAO apaga nenhum dado.
echo  Para ligar de novo, de duplo clique em  ABRIR.bat
echo.

docker compose down
if errorlevel 1 (
    echo.
    echo  [AVISO] O sistema ja estava desligado.
    pause
    exit /b 0
)

echo.
echo  [OK] Sistema desligado.
echo.
pause
endlocal
exit /b 0
