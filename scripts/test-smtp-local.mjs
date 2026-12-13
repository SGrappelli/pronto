// Teste do servidor de captura local (127.0.0.1:2525)
// Uso: node scripts/test-smtp-local.mjs
// Pré-requisito: npm run smtp:capture rodando em outro terminal.
import nodemailer from 'nodemailer'

const transport = nodemailer.createTransport({
  host: '127.0.0.1',
  port: 2525,
  secure: false,
  auth: { user: 'pronto', pass: 'local' },
  connectionTimeout: 10000,
})

try {
  await transport.verify()
  console.log('AUTH_OK: captura local aceitou a conexão')
  const info = await transport.sendMail({
    from: 'Pronto <noreply@localhost>',
    to: 'cliente@teste.com',
    subject: 'Pronto — teste de captura local',
    html: '<p>Se este e-mail apareceu em scripts/smtp-inbox.json, o fluxo local está funcionando de ponta a ponta.</p>',
  })
  console.log('SEND_OK:', info.messageId)
} catch (e) {
  console.error('FAIL:', e.message)
  process.exit(1)
}
