// Servidor SMTP local de captura (dev) — recebe e-mails do app Pronto e os salva em disco.
// Uso: node scripts/smtp-capture.mjs
// Porta: 2525 (padrão local, sem TLS). Configure no .env:
//   SMTP_HOST=127.0.0.1
//   SMTP_PORT=2525
//   SMTP_USER=
//   SMTP_PASS=
//   SMTP_FROM=Pronto <noreply@localhost>
//
// Cada e-mail recebido é salvo em:
//   - scripts/smtp-inbox.json  (array, mais recente no fim)
//   - scripts/smtp-inbox/<timestamp>-<to>.eml  (formato raw)
//
// O servidor responde 250 a tudo (aceita qualquer remetente/destinatário),
// então o fluxo de confirmação/lembrete do app funciona de ponta a ponta.

import { SMTPServer } from 'smtp-server'
import { mkdirSync, writeFileSync, appendFileSync, existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const INBOX_JSON = join(__dirname, 'smtp-inbox.json')
const INBOX_DIR = join(__dirname, 'smtp-inbox')
const PORT = Number(process.env.SMTP_CAPTURE_PORT ?? 2525)
const HOST = process.env.SMTP_CAPTURE_HOST ?? '127.0.0.1'

mkdirSync(INBOX_DIR, { recursive: true })

function loadInbox() {
  try {
    return JSON.parse(readFileSync(INBOX_JSON, 'utf8'))
  } catch {
    return []
  }
}

function saveInbox(list) {
  writeFileSync(INBOX_JSON, JSON.stringify(list, null, 2))
}

const server = new SMTPServer({
  banner: 'Pronto local SMTP capture server',
  authOptional: true,
  authRequireTLS: false,
  // Captura local: sem STARTTLS (o certificado padrão embutido do smtp-server
  // expirou e quebraria o handshake). Comunicação em texto puro em 127.0.0.1.
  hideSTARTTLS: true,
  onAuth(auth, session, callback) {
    // Aceita qualquer credencial (captura local).
    callback(null, { user: auth.username })
  },
  onMailFrom(address, session, callback) {
    callback()
  },
  onRcptTo(address, session, callback) {
    callback()
  },
  onData(stream, session, callback) {
    const chunks = []
    stream.on('data', (c) => chunks.push(c))
    stream.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8')
      const ts = new Date().toISOString().replace(/[:.]/g, '-')
      const to = (session.envelope?.rcptTo?.[0]?.address ?? 'unknown').replace(/[^a-z0-9@._-]/gi, '_')
      const emlPath = join(INBOX_DIR, `${ts}-${to}.eml`)
      writeFileSync(emlPath, raw)

      const inbox = loadInbox()
      inbox.push({
        receivedAt: new Date().toISOString(),
        from: session.envelope?.mailFrom?.address ?? null,
        to: session.envelope?.rcptTo?.map((r) => r.address) ?? [],
        subject: raw.match(/^Subject:.*$/m)?.[0]?.replace(/^Subject:\s*/i, '') ?? null,
        eml: emlPath,
        size: raw.length,
      })
      saveInbox(inbox)

      const fromAddr = session.envelope?.mailFrom?.address ?? '?'
      console.log(`[smtp-capture] +1 e-mail de ${fromAddr} para ${to} (total ${inbox.length})`)
      console.log(`[smtp-capture]   assunto: ${inbox[inbox.length - 1].subject ?? '(sem assunto)'}`)
      console.log(`[smtp-capture]   salvo em: ${emlPath}`)
      callback()
    })
  },
})

server.on('error', (err) => {
  console.error('[smtp-capture] erro:', err.message)
})

server.listen({ port: PORT, host: HOST }, () => {
  console.log(`[smtp-capture] ouvindo em ${HOST}:${PORT}`)
  console.log(`[smtp-capture] caixa de entrada: ${INBOX_JSON}`)
  console.log('[smtp-capture] Ctrl+C para sair')
})
