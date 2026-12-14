@echo off
setlocal EnableExtensions
chcp 65001 >nul
title Pronto - Abrir
cd /d "%~dp0"

echo.
echo ============================================================
echo    PRONTO  -  Abrir o sistema
echo ============================================================
echo.

REM ── Verifica se o sistema esta no ar ─────────────────────────
docker compose ps --status running 2>nul | findstr /i "app" >nul
if errorlevel 1 (
    echo  [AVISO] O sistema nao esta rodando agora.
    echo  Iniciando... (pode demorar alguns segundos)
    echo.
    docker compose up -d
    if errorlevel 1 (
        echo.
        echo  [ERRO] Nao consegui iniciar. Veja:  docker compose logs
        pause
        exit /b 1
    )
    echo  [OK] Sistema iniciado.
    echo.
)

REM ── Descobre a URL do .env ────────────────────────────────────
set "APP_URL=http://localhost:3000"
if exist .env (
    for /f "tokens=1,* delims==" %%a in ('findstr /b /c:"NEXT_PUBLIC_APP_URL" .env 2^>nul') do (
        set "APP_URL=%%b"
    )
)

start "" "%APP_URL%"

echo  [OK] Abrindo o navegador em:  %APP_URL%
echo.
pause
endlocal
exit /b 0
