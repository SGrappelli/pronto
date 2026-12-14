/**
 * tests/unit/mailer-smtp-integration.spec.ts
 *
 * Integration test for the SMTP branch of lib/mailer.ts.
 *
 * Unlike mailer.spec.ts (which mocks nodemailer and asserts provider ordering),
 * this test exercises the app's REAL send path end-to-end:
 *
 *   sendMail() → real nodemailer → real SMTP wire → local capture server
 *
 * The capture server is started in-process on an ephemeral port (127.0.0.1),
 * so the test is self-contained: no external `npm run smtp:capture` needed.
 * It mirrors scripts/smtp-capture.mjs (authOptional, hideSTARTTLS on loopback).
 */
import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach } from 'vitest'
import net from 'node:net'
import { SMTPServer, type SMTPServerAddress } from 'smtp-server'
import { sendMail, type MailMessage } from '@/lib/mailer'

interface Captured {
  from: string | null
  to: string[]
  raw: string
  auth: { user: string; pass: string } | null
}

let server: SMTPServer
let port: number
const captured: Captured[] = []
let lastAuth: { user: string; pass: string } | null = null

// ─── env snapshot/restore ─────────────────────────────────────────────────────
const ENV_KEYS = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'MAILKUBE_API_KEY', 'RESEND_API_KEY'] as const
const savedEnv: Record<string, string | undefined> = {}

function setSmtpEnv(p: number, user?: string, pass?: string) {
  process.env.SMTP_HOST = '127.0.0.1'
  process.env.SMTP_PORT = String(p)
  if (user) {
    process.env.SMTP_USER = user
    process.env.SMTP_PASS = pass ?? ''
  } else {
    delete process.env.SMTP_USER
    delete process.env.SMTP_PASS
  }
  // SMTP has top priority in mailer.ts, but keep the test deterministic anyway.
  delete process.env.MAILKUBE_API_KEY
  delete process.env.RESEND_API_KEY
}

// ─── helpers ──────────────────────────────────────────────────────────────────

function startCaptureServer(): Promise<{ server: SMTPServer; port: number }> {
  return new Promise((resolve, reject) => {
    const s = new SMTPServer({
      banner: 'Pronto test SMTP capture',
      authOptional: true,
      allowInsecureAuth: true,
      // Loopback capture: no STARTTLS (same rationale as scripts/smtp-capture.mjs).
      hideSTARTTLS: true,
      onAuth(auth, _session, cb) {
        lastAuth = { user: auth.username ?? '', pass: auth.password ?? '' }
        cb(null, { user: auth.username ?? '' })
      },
      onMailFrom(_address: SMTPServerAddress, _session, cb) {
        cb()
      },
      onRcptTo(_address: SMTPServerAddress, _session, cb) {
        cb()
      },
      onData(stream, session, cb) {
        const chunks: Buffer[] = []
        stream.on('data', (c: Buffer) => chunks.push(c))
        stream.on('end', () => {
          captured.push({
            from: session.envelope && session.envelope.mailFrom !== false ? session.envelope.mailFrom.address : null,
            to: session.envelope?.rcptTo?.map((r) => r.address) ?? [],
            raw: Buffer.concat(chunks).toString('utf8'),
            auth: lastAuth,
          })
          cb()
        })
      },
    })
    s.on('error', reject)
    s.listen({ port: 0, host: '127.0.0.1' }, () => {
      // smtp-server exposes the underlying net.Server as `server`.
      const addr = s.server.address() as net.AddressInfo
      resolve({ server: s, port: addr.port })
    })
  })
}

/**
 * Decode quoted-printable (the encoding nodemailer uses for non-ASCII text).
 * Handles soft line breaks (= at EOL) and =XX hex escapes, decoding the
 * resulting byte sequence as UTF-8 so multi-byte characters (e.g. á = C3 A1)
 * are reconstructed correctly.
 */
function decodeQP(s: string): string {
  // Remove soft line breaks first
  const stripped = s.replace(/=\r?\n/g, '')
  // Collect bytes: plain ASCII chars pass through, =XX becomes a raw byte
  const bytes: number[] = []
  for (let i = 0; i < stripped.length; i++) {
    if (stripped[i] === '=' && /[0-9A-Fa-f]{2}/.test(stripped.slice(i + 1, i + 3))) {
      bytes.push(parseInt(stripped.slice(i + 1, i + 3), 16))
      i += 2
    } else {
      bytes.push(stripped.charCodeAt(i))
    }
  }
  return Buffer.from(bytes).toString('utf-8')
}

/** Bind a port then release it, so we have a port that is (almost certainly) closed. */
function closedPort(): Promise<number> {
  return new Promise((resolve) => {
    const s = net.createServer()
    s.listen(0, '127.0.0.1', () => {
      const p = (s.address() as net.AddressInfo).port
      s.close(() => resolve(p))
    })
  })
}

// ─── lifecycle ────────────────────────────────────────────────────────────────

beforeAll(async () => {
  for (const k of ENV_KEYS) savedEnv[k] = process.env[k]
  const started = await startCaptureServer()
  server = started.server
  port = started.port
})

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()))
  for (const k of ENV_KEYS) {
    if (savedEnv[k] === undefined) delete process.env[k]
    else process.env[k] = savedEnv[k]
  }
})

beforeEach(() => {
  captured.length = 0
  lastAuth = null
})

afterEach(() => {
  setSmtpEnv(port) // reset to the no-auth baseline between tests
})

// ─── tests ────────────────────────────────────────────────────────────────────

describe('sendMail → real nodemailer → SMTP wire (integration)', () => {
  it('delivers a message and returns the SMTP messageId', async () => {
    setSmtpEnv(port)
    const msg: MailMessage = {
      from: 'Pronto <noreply@localhost>',
      to: 'cliente@teste.com',
      subject: 'Booking confirmation (integration test)',
      html: '<h1>Olá</h1><p>Seu horário foi confirmado.</p>',
    }

    const result = await sendMail(msg)

    expect(result.error).toBeUndefined()
    expect(result.id).toBeTruthy() // messageId returned by the server

    // Envelope on the wire
    expect(captured).toHaveLength(1)
    expect(captured[0].from).toBe('noreply@localhost')
    expect(captured[0].to).toEqual(['cliente@teste.com'])

    // Message content on the wire (nodemailer QP-encodes non-ASCII text)
    const raw = captured[0].raw
    expect(raw).toContain('Booking confirmation (integration test)')
    const body = decodeQP(raw)
    expect(body).toContain('<h1>Olá</h1>')
    expect(body).toContain('Seu horário foi confirmado.')
  })

  it('sends AUTH when SMTP_USER is configured', async () => {
    setSmtpEnv(port, 'app@pronto.test', 's3cret')

    const result = await sendMail({
      from: 'Pronto <noreply@localhost>',
      to: 'cliente@teste.com',
      subject: 'Auth check',
      html: '<p>auth</p>',
    })

    expect(result.error).toBeUndefined()
    expect(captured).toHaveLength(1)
    expect(captured[0].auth).toEqual({ user: 'app@pronto.test', pass: 's3cret' })
  })

  it('returns { error } (no throw) when the SMTP server is unreachable', async () => {
    const deadPort = await closedPort()
    setSmtpEnv(deadPort)

    const result = await sendMail({
      from: 'Pronto <noreply@localhost>',
      to: 'cliente@teste.com',
      subject: 'Should fail',
      html: '<p>never delivered</p>',
    })

    expect(result.id).toBeUndefined()
    expect(result.error).toBeTruthy()
    expect(captured).toHaveLength(0)
  })
})
