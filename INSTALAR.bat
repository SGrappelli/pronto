@echo off
setlocal EnableExtensions EnableDelayedExpansion
chcp 65001 >nul
title Pronto - Instalador Automatico
cd /d "%~dp0"

echo.
echo ============================================================
echo    PRONTO  -  Instalador Automatico
echo    Sistema de gestao para saloes e comercios
echo ============================================================
echo.

REM ─────────────────────────────────────────────────────────────
REM  1) VERIFICAR DOCKER
REM ─────────────────────────────────────────────────────────────
where docker >nul 2>nul
if errorlevel 1 (
    echo.
    echo  [ERRO] O Docker nao foi encontrado neste computador.
    echo.
    echo  O Docker e necessario para rodar o sistema.
    echo  1. Baixe em:  https://www.docker.com/products/docker-desktop/
    echo  2. Instale (aceite os padroes) e REINICIE o computador.
    echo  3. Depois, de duplo clique neste arquivo de novo.
    echo.
    pause
    exit /b 1
)

docker compose version >nul 2>nul
if errorlevel 1 (
    echo.
    echo  [ERRO] O comando "docker compose" nao esta disponivel.
    echo  Verifique se o Docker Desktop esta instalado e aberto.
    echo.
    pause
    exit /b 1
)

echo  [OK] Docker encontrado.
echo.

REM ─────────────────────────────────────────────────────────────
REM  2) COLETAR OS DADOS DO CLIENTE
REM ─────────────────────────────────────────────────────────────
echo ============================================================
echo    PREENCHA OS SEUS DADOS
echo    (se deixar em branco, usamos o valor entre colchetes)
echo ============================================================
echo.
echo  Onde encontrar cada dado:
echo    - URL, chaves e DATABASE_URL  -^>  painel do Supabase
echo      (https://supabase.com  -^>  seu projeto  -^>  Settings)
echo.

set "SUPA_URL="
set /p SUPA_URL="  1^) URL do Supabase  [https://xxxx.supabase.co]: "
if not defined SUPA_URL set "SUPA_URL=https://SEU-PROJETO.supabase.co"

set "SUPA_ANON="
set /p SUPA_ANON="  2^) Chave anon (anon key): "
if not defined SUPA_ANON (
    echo.
    echo  [ERRO] A chave anon e obrigatoria.
    echo  Painel Supabase -^> Settings -^> API -^> anon key.
    pause
    exit /b 1
)

set "SUPA_SERVICE="
set /p SUPA_SERVICE="  3^) Chave service_role (service key): "
if not defined SUPA_SERVICE (
    echo.
    echo  [ERRO] A chave service_role e obrigatoria.
    echo  Painel Supabase -^> Settings -^> API -^> service_role key.
    pause
    exit /b 1
)

set "DB_URL="
set /p DB_URL="  4^) DATABASE_URL (conexao direta, porta 5432): "
if not defined DB_URL (
    echo.
    echo  [ERRO] A DATABASE_URL e obrigatoria.
    echo  Painel Supabase -^> Settings -^> Database -^> Connection string -^> URI
    echo  (use a porta 5432, NAO a 6543).
    pause
    exit /b 1
)

set "APP_URL="
set /p APP_URL="  5^) Endereco do sistema  [http://localhost:3000]: "
if not defined APP_URL set "APP_URL=http://localhost:3000"

echo.
echo ============================================================
echo    E-MAIL (opcional - pode configurar depois no painel)
echo ============================================================
set "QUER_EMAIL=n"
set /p QUER_EMAIL="  Deseja configurar e-mail agora? (s/n)  [n]: "
if /i not "!QUER_EMAIL!"=="s" goto :email_ok

set "EMAIL_TIPO="
set /p EMAIL_TIPO="  Tipo de e-mail - 1) Resend  2) SMTP  [1]: "
if "!EMAIL_TIPO!"=="2" goto :email_smtp

REM --- Resend ---
set "RESEND_KEY="
set /p RESEND_KEY="  Resend API key (re_xxxxx): "
set "RESEND_FROM="
set /p RESEND_FROM="  Remetente  [Pronto ^<noreply@seudominio.com^>]: "
if not defined RESEND_FROM set "RESEND_FROM=Pronto <noreply@seudominio.com>"
goto :email_ok

REM --- SMTP ---
:email_smtp
set "SMTP_HOST="
set /p SMTP_HOST="  SMTP host  [smtp.seudominio.com]: "
if not defined SMTP_HOST set "SMTP_HOST=smtp.seudominio.com"
set "SMTP_PORT="
set /p SMTP_PORT="  SMTP porta  [587]: "
if not defined SMTP_PORT set "SMTP_PORT=587"
set "SMTP_USER="
set /p SMTP_USER="  SMTP usuario (e-mail): "
set "SMTP_PASS="
set /p SMTP_PASS="  SMTP senha: "
set "SMTP_FROM="
set /p SMTP_FROM="  Remetente  [Pronto ^<noreply@seudominio.com^>]: "
if not defined SMTP_FROM set "SMTP_FROM=Pronto <noreply@seudominio.com>"
goto :email_ok

:email_ok
echo.

REM ─────────────────────────────────────────────────────────────
REM  3) GERAR CRON_SECRET ALEATORIO
REM ─────────────────────────────────────────────────────────────
set "CRON_SECRET=pronto-%RANDOM%%RANDOM%%RANDOM%%RANDOM%"

REM ─────────────────────────────────────────────────────────────
REM  4) ESCREVER O ARQUIVO .env
REM ─────────────────────────────────────────────────────────────
if exist .env (
    set "BAK=.env.bak-%date:~-4%%date:~-10,-7%%time:~-11,2%%time:~-8,2%%time:~-5,2%"
    copy /y .env "!BAK!" >nul 2>nul
    echo  [OK] .env antigo salvo como backup.
)

> .env echo # Pronto - ambiente gerado pelo INSTALAR.bat
>> .env echo NEXT_PUBLIC_DEPLOYMENT_MODE=selfhosted
>> .env echo.
>> .env echo # --- Supabase ---
>> .env echo NEXT_PUBLIC_SUPABASE_URL=%SUPA_URL%
>> .env echo NEXT_PUBLIC_SUPABASE_ANON_KEY=%SUPA_ANON%
>> .env echo SUPABASE_SERVICE_ROLE_KEY=%SUPA_SERVICE%
>> .env echo DATABASE_URL=%DB_URL%
>> .env echo.
>> .env echo # --- Endereco do sistema ---
>> .env echo NEXT_PUBLIC_SITE_URL=%APP_URL%
>> .env echo NEXT_PUBLIC_APP_URL=%APP_URL%
>> .env echo.
>> .env echo # --- E-mail ---
if /i "!QUER_EMAIL!"=="s" (
    if "!EMAIL_TIPO!"=="2" (
        >> .env echo SMTP_HOST=%SMTP_HOST%
        >> .env echo SMTP_PORT=%SMTP_PORT%
        >> .env echo SMTP_USER=%SMTP_USER%
        >> .env echo SMTP_PASS=%SMTP_PASS%
        >> .env echo SMTP_FROM=%SMTP_FROM%
    ) else (
        >> .env echo RESEND_API_KEY=%RESEND_KEY%
        >> .env echo RESEND_FROM_EMAIL=%RESEND_FROM%
    )
) else (
    >> .env echo # (e-mail nao configurado - configure depois no painel)
)
>> .env echo.
>> .env echo # --- Cron ---
>> .env echo CRON_SECRET=%CRON_SECRET%

echo  [OK] Arquivo .env criado com seus dados.
echo.

REM ─────────────────────────────────────────────────────────────
REM  5) SUBIR O SISTEMA
REM ─────────────────────────────────────────────────────────────
echo ============================================================
echo    INICIANDO O SISTEMA...
echo    (primeira vez demora 3 a 8 minutos - esta baixando tudo)
echo ============================================================
echo.
docker compose up -d --build
if errorlevel 1 (
    echo.
    echo  [ERRO] Falha ao iniciar. Veja as mensagens acima.
    echo  Para ver os detalhes:  docker compose logs
    echo.
    pause
    exit /b 1
)

echo.
echo  [OK] Sistema iniciado!
echo.

REM ─────────────────────────────────────────────────────────────
REM  6) ABRIR O NAVEGADOR
REM ─────────────────────────────────────────────────────────────
start "" "%APP_URL%"

echo ============================================================
echo    TUDO PRONTO!
echo.
echo    O sistema esta no ar em:  %APP_URL%
echo.
echo    - Para abrir de novo:      duplo clique em  ABRIR.bat
echo    - Para desligar:           duplo clique em  DESLIGAR.bat
echo    - Para atualizar:          duplo clique em  ATUALIZAR.bat
echo.
echo    IMPORTANTE: no painel do Supabase, desmarque
echo    "Confirm email"  (Authentication -^> Providers -^> Email)
echo    para o cadastro funcionar sem verificacao.
echo ============================================================
echo.
pause
endlocal
exit /b 0
