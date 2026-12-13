// Teste rápido de SMTP (diagnóstico ao vivo).
// Uso: npm run smtp:test
//
// Credenciais SOMENTE via variáveis de ambiente (nunca hardcoded):
//   SMTP_HOST  (padrão: smtp-mail.outlook.com)
//   SMTP_PORT  (padrão: 587; use 465 para TLS direto)
//   SMTP_USER  (obrigatório para rodar; sem ele o teste é pulado)
//   SMTP_PASS  (obrigatório para rodar)
//
// Exemplo (PowerShell):
//   $env:SMTP_USER="voce@dominio.com"; $env:SMTP_PASS="sua-senha"; npm run smtp:test
//
// Saídas:
//   AUTH_OK + SEND_OK → envio funcionando
//   SKIP              → sem credenciais configuradas (não é falha)
//   FAIL              → erro de rede/auth (exit 1)

import nodemailer from 'nodemailer'

const USER = process.env.SMTP_USER
const PASS = process.env.SMTP_PASS

if (!USER || !PASS) {
  console.log('SKIP: SMTP_USER/SMTP_PASS não definidos — teste de SMTP ao vivo pulado.')
  console.log('      Para rodar: $env:SMTP_USER="..."; $env:SMTP_PASS="..."; npm run smtp:test')
  console.log('      Para e-mail local sem provedor externo: npm run smtp:capture + node scripts/test-smtp-local.mjs')
  process.exit(0)
}

const HOST = process.env.SMTP_HOST || 'smtp-mail.outlook.com'
const PORT = Number(process.env.SMTP_PORT ?? 587)

const transport = nodemailer.createTransport({
  host: HOST,
  port: PORT,
  secure: PORT === 465, // TLS direto em 465, STARTTLS nos demais
  auth: { user: USER, pass: PASS },
  connectionTimeout: 15000,
  greetingTimeout: 15000,
})

try {
  await transport.verify()
  console.log('AUTH_OK: autenticação SMTP aceita')
  const info = await transport.sendMail({
    from: `Pronto <${USER}>`,
    to: USER,
    subject: 'Pronto — teste de configuração de e-mail',
    html: '<p>Teste de configuração SMTP do app Pronto (salão). Se você recebeu este e-mail, o envio está funcionando.</p>',
  })
  console.log('SEND_OK:', info.messageId)
} catch (e) {
  const msg = String(e?.message ?? e)
  console.error('FAIL:', msg)
  if (/5\.7\.139|basic authentication is disabled/i.test(msg)) {
    console.error('')
    console.error('Diagnóstico: o provedor rejeitou autenticação básica (basic auth).')
    console.error('  - Outlook/Hotmail pessoal: a Microsoft desativou basic auth para contas pessoais.')
    console.error('    Use OAuth2 (app password não basta) ou um provedor de e-mail transacional')
    console.error('    (Resend, Mailkube, SES) — o app já suporta via RESEND_API_KEY / MAILKUBE_API_KEY.')
    console.error('  - Para desenvolvimento local sem provedor externo:')
    console.error('    npm run smtp:capture  (terminal 1)')
    console.error('    node scripts/test-smtp-local.mjs  (terminal 2)')
  }
  process.exit(1)
}
