@echo off
setlocal EnableExtensions
chcp 65001 >nul
title Pronto - Atualizar
cd /d "%~dp0"

echo.
echo ============================================================
echo    PRONTO  -  Atualizar o sistema
echo ============================================================
echo.
echo  Baixa as ultimas mudancas e reinicia. Nao apaga dados.
echo.

git rev-parse --is-inside-work-tree >nul 2>nul
if not errorlevel 1 (
    echo  Baixando atualizacoes...
    git pull
) else (
    echo  (sem git - pulando download)
)

echo  Reconstruindo...
docker compose build
if errorlevel 1 (
    echo  [ERRO] Falha ao reconstruir. Veja:  docker compose logs
    pause
    exit /b 1
)

echo  Reiniciando...
docker compose up -d
if errorlevel 1 (
    echo  [ERRO] Falha ao reiniciar. Veja:  docker compose logs
    pause
    exit /b 1
)

echo.
echo  [OK] Sistema atualizado e no ar!
echo.
pause
endlocal
exit /b 0
