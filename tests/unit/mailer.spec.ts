import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { version as sdkVersion } from '@mailkube/mailkube-node'
import pkg from '@/package.json'
import { makeFakeSupabase, type FakeSupabase } from './helpers/fake-supabase'

let fake: FakeSupabase
const smtpSend = vi.fn()
const createTransport = vi.fn()
const resendSend = vi.fn()
const resendCtor = vi.fn()

vi.mock('@supabase/supabase-js', () => ({ createClient: () => fake }))
vi.mock('nodemailer', () => ({
  default: { createTransport: (...a: unknown[]) => createTransport(...a) },
}))
vi.mock('resend', () => ({
  Resend: class {
    emails = { send: (...a: unknown[]) => resendSend(...a) }
    constructor(key: string) { resendCtor(key) }
  },
}))

import { sendMail, getFromAddress, type MailMessage } from '@/lib/mailer'
import { sendBookingConfirmation } from '@/lib/email'
import { POST as confirmPOST } from '@/app/api/email/confirm/route'

const SEND_URL = 'https://api.mailkube.com/mta/v1/emails'
const MAILKUBE_ID = '8f6c5b9e-1d2a-4c3b-9e8f-7a6b5c4d3e2f'
const RESEND_PLACEHOLDER = 're_xxxxxxxxxxxx' // as shipped in .env.example
const DEFAULT_UA = `mailkube-node/${sdkVersion} pronto/${pkg.version}`

// Every variable the mailer or the SDK reads, so the developer's shell cannot leak into a case.
const MAIL_ENV = [
  'SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM',
  'RESEND_API_KEY', 'RESEND_FROM_EMAIL',
  'MAILKUBE_API_KEY', 'MAILKUBE_FROM_EMAIL', 'MAILKUBE_USER_AGENT_SUFFIX', 'MAILKUBE_BASE_URL', 'MAILKUBE_LOG',
  'INTERNAL_API_SECRET',
]

const msg: MailMessage = {
  from: 'Glow <noreply@salon.test>',
  to: 'jo@example.com',
  subject: 'Booking confirmed',
  html: '<p>See you soon!</p>',
}

// Stand-in for the Mailkube API: answers POST /emails with `reply`, 404 to anything else.
type Reply = { status: number; body: unknown }
let reply: Reply
let requests: { url: string; init: RequestInit }[]
const fakeFetch = vi.fn(async (input: string | URL | Request, init: RequestInit = {}) => {
  const url = String(input)
  requests.push({ url, init })
  const hit = url === SEND_URL && init.method === 'POST'
  return new Response(JSON.stringify(hit ? reply.body : {}), {
    status: hit ? reply.status : 404,
    headers: { 'content-type': 'application/json' },
  })
})

const headersOf = (i = 0) => new Headers(requests[i].init.headers)
const bodyOf = (i = 0) => JSON.parse(String(requests[i].init.body))

let errorLog: ReturnType<typeof vi.spyOn>
let warnLog: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  for (const name of MAIL_ENV) vi.stubEnv(name, undefined)
  reply = { status: 200, body: { id: MAILKUBE_ID, message_id: '<abc@mailkube>' } }
  requests = []
  vi.stubGlobal('fetch', fakeFetch)
  smtpSend.mockReset(); smtpSend.mockResolvedValue({ messageId: '<smtp-1@salon.test>' })
  createTransport.mockReset(); createTransport.mockImplementation(() => ({ sendMail: smtpSend }))
  resendSend.mockReset(); resendSend.mockResolvedValue({ data: { id: 'resend-1' }, error: null })
  errorLog = vi.spyOn(console, 'error').mockImplementation(() => {})
  warnLog = vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.spyOn(console, 'log').mockImplementation(() => {})
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('sendMail provider order (lib/mailer.ts)', () => {
  it('sends through SMTP when SMTP_HOST is set, even with Mailkube and Resend keys', async () => {
    vi.stubEnv('SMTP_HOST', 'smtp.salon.test')
    vi.stubEnv('MAILKUBE_API_KEY', 'mk_test')
    vi.stubEnv('RESEND_API_KEY', RESEND_PLACEHOLDER)
    expect(await sendMail(msg)).toEqual({ id: '<smtp-1@salon.test>' })
    expect(smtpSend).toHaveBeenCalledTimes(1)
    expect(fakeFetch).not.toHaveBeenCalled()
    expect(resendCtor).not.toHaveBeenCalled()
  })

  it('sends through Mailkube ahead of the .env.example Resend placeholder', async () => {
    vi.stubEnv('MAILKUBE_API_KEY', 'mk_test')
    vi.stubEnv('RESEND_API_KEY', RESEND_PLACEHOLDER)
    expect(await sendMail(msg)).toEqual({ id: MAILKUBE_ID })
    expect(requests).toHaveLength(1)
    expect(resendCtor).not.toHaveBeenCalled()
    expect(createTransport).not.toHaveBeenCalled()
  })

  it('sends through Resend when only RESEND_API_KEY is set', async () => {
    vi.stubEnv('RESEND_API_KEY', 're_live')
    expect(await sendMail(msg)).toEqual({ id: 'resend-1' })
    expect(resendCtor).toHaveBeenCalledWith('re_live')
    expect(resendSend).toHaveBeenCalledWith({ from: msg.from, to: msg.to, subject: msg.subject, html: msg.html })
    expect(fakeFetch).not.toHaveBeenCalled()
  })

  it('treats an empty MAILKUBE_API_KEY as unset', async () => {
    vi.stubEnv('MAILKUBE_API_KEY', '')
    vi.stubEnv('RESEND_API_KEY', 're_live')
    expect(await sendMail(msg)).toEqual({ id: 'resend-1' })
    expect(fakeFetch).not.toHaveBeenCalled()
  })

  it('falls back to the console when no provider is configured', async () => {
    expect(await sendMail(msg)).toEqual({ id: 'dev-console-fallback' })
    expect(warnLog).toHaveBeenCalledWith('[mailer] No email provider configured. Email NOT sent.')
    expect(fakeFetch).not.toHaveBeenCalled()
    expect(createTransport).not.toHaveBeenCalled()
    expect(resendCtor).not.toHaveBeenCalled()
  })
})

describe('Mailkube branch', () => {
  beforeEach(() => { vi.stubEnv('MAILKUBE_API_KEY', 'mk_test') })

  it('posts the message to the send endpoint with the key and the pronto User-Agent', async () => {
    expect(await sendMail(msg)).toEqual({ id: MAILKUBE_ID })
    expect(requests).toHaveLength(1)
    expect(requests[0].url).toBe(SEND_URL)
    expect(requests[0].init.method).toBe('POST')
    expect(headersOf().get('authorization')).toBe('Bearer mk_test')
    expect(headersOf().get('user-agent')).toBe(DEFAULT_UA)
    expect(bodyOf()).toEqual({ from: 'Glow <noreply@salon.test>', to: msg.to, subject: msg.subject, html: msg.html })
  })

  it('uses MAILKUBE_USER_AGENT_SUFFIX in place of pronto/<version>', async () => {
    vi.stubEnv('MAILKUBE_USER_AGENT_SUFFIX', 'acme-salon/2.0')
    await sendMail(msg)
    expect(headersOf().get('user-agent')).toBe(`mailkube-node/${sdkVersion} acme-salon/2.0`)
  })

  it('keeps the default suffix when MAILKUBE_USER_AGENT_SUFFIX is empty', async () => {
    vi.stubEnv('MAILKUBE_USER_AGENT_SUFFIX', '')
    await sendMail(msg)
    expect(headersOf().get('user-agent')).toBe(DEFAULT_UA)
  })

  it('returns the API message when the From domain is not allowed', async () => {
    reply = { status: 422, body: { name: 'from_domain_not_allowed', message: 'From domain salon.test is not allowed for this API key.' } }
    expect(await sendMail(msg)).toEqual({ error: 'From domain salon.test is not allowed for this API key.' })
    expect(errorLog).toHaveBeenCalledWith('[mailer/mailkube] Error:', 'From domain salon.test is not allowed for this API key.')
  })

  it('returns the API message when the key is rejected', async () => {
    reply = { status: 403, body: { name: 'invalid_api_key', message: 'Invalid API key.' } }
    expect(await sendMail(msg)).toEqual({ error: 'Invalid API key.' })
    expect(errorLog).toHaveBeenCalledWith('[mailer/mailkube] Error:', 'Invalid API key.')
  })

  it('returns an error when the API cannot be reached', async () => {
    fakeFetch.mockRejectedValueOnce(new TypeError('fetch failed'))
    expect(await sendMail(msg)).toEqual({ error: 'fetch failed' })
    expect(errorLog).toHaveBeenCalledWith('[mailer/mailkube] Error:', 'fetch failed')
  })

  it('returns an error naming apiKey for a key with a line break, without a request', async () => {
    vi.stubEnv('MAILKUBE_API_KEY', 'mk_test\n')
    const res = await sendMail(msg)
    expect(res.error).toMatch(/apiKey/)
    expect(fakeFetch).not.toHaveBeenCalled()
  })
})

describe('SMTP and Resend paths', () => {
  it('builds the SMTP transport on port 587 with STARTTLS and no auth by default', async () => {
    vi.stubEnv('SMTP_HOST', 'smtp.salon.test')
    expect(await sendMail(msg)).toEqual({ id: '<smtp-1@salon.test>' })
    expect(createTransport).toHaveBeenCalledWith({ host: 'smtp.salon.test', port: 587, secure: false, auth: undefined })
    expect(smtpSend).toHaveBeenCalledWith({ from: msg.from, to: msg.to, subject: msg.subject, html: msg.html })
  })

  it('uses TLS on port 465 and authenticates when SMTP_USER is set', async () => {
    vi.stubEnv('SMTP_HOST', 'smtp.salon.test')
    vi.stubEnv('SMTP_PORT', '465')
    vi.stubEnv('SMTP_USER', 'mailer')
    vi.stubEnv('SMTP_PASS', 'secret')
    await sendMail(msg)
    expect(createTransport).toHaveBeenCalledWith({ host: 'smtp.salon.test', port: 465, secure: true, auth: { user: 'mailer', pass: 'secret' } })
  })

  it('returns and logs an SMTP error', async () => {
    vi.stubEnv('SMTP_HOST', 'smtp.salon.test')
    smtpSend.mockRejectedValueOnce(new Error('connection refused'))
    expect(await sendMail(msg)).toEqual({ error: 'connection refused' })
    expect(errorLog).toHaveBeenCalledWith('[mailer/smtp] Error:', 'connection refused')
  })

  it('stringifies a thrown value that is not an Error', async () => {
    vi.stubEnv('SMTP_HOST', 'smtp.salon.test')
    smtpSend.mockRejectedValueOnce('socket hang up')
    expect(await sendMail(msg)).toEqual({ error: 'socket hang up' })
  })

  it('returns the error Resend reports', async () => {
    vi.stubEnv('RESEND_API_KEY', 're_live')
    resendSend.mockResolvedValueOnce({ data: null, error: { message: 'Domain not verified' } })
    expect(await sendMail(msg)).toEqual({ error: 'Domain not verified' })
  })

  it('returns and logs an error Resend throws', async () => {
    vi.stubEnv('RESEND_API_KEY', 're_live')
    resendSend.mockRejectedValueOnce(new Error('network down'))
    expect(await sendMail(msg)).toEqual({ error: 'network down' })
    expect(errorLog).toHaveBeenCalledWith('[mailer/resend] Error:', 'network down')
  })
})

describe('getFromAddress', () => {
  it('prefers MAILKUBE_FROM_EMAIL over RESEND_FROM_EMAIL and SMTP_FROM', () => {
    vi.stubEnv('MAILKUBE_FROM_EMAIL', 'Pronto <noreply@mk.test>')
    vi.stubEnv('RESEND_FROM_EMAIL', 'Pronto <noreply@yourdomain.com>')
    vi.stubEnv('SMTP_FROM', 'Pronto <noreply@smtp.test>')
    expect(getFromAddress()).toBe('Pronto <noreply@mk.test>')
  })

  it('falls back to RESEND_FROM_EMAIL, then SMTP_FROM, then the default', () => {
    vi.stubEnv('RESEND_FROM_EMAIL', 'Pronto <noreply@resend.test>')
    vi.stubEnv('SMTP_FROM', 'Pronto <noreply@smtp.test>')
    expect(getFromAddress()).toBe('Pronto <noreply@resend.test>')
    vi.stubEnv('RESEND_FROM_EMAIL', undefined)
    expect(getFromAddress()).toBe('Pronto <noreply@smtp.test>')
    vi.stubEnv('SMTP_FROM', undefined)
    expect(getFromAddress()).toBe('Pronto <noreply@trypronto.app>')
  })

  it('replaces the display name with the business name and keeps the address', () => {
    vi.stubEnv('MAILKUBE_FROM_EMAIL', 'Pronto <noreply@mk.test>')
    expect(getFromAddress('Glow')).toBe('Glow <noreply@mk.test>')
  })
})

describe('Mailkube through the booking confirmation', () => {
  const BIZ = '11111111-1111-1111-1111-111111111111'
  const APPT = '44444444-4444-4444-4444-444444444444'

  beforeEach(() => {
    vi.stubEnv('MAILKUBE_API_KEY', 'mk_test')
    vi.stubEnv('MAILKUBE_FROM_EMAIL', 'Pronto <noreply@salon.test>')
    vi.stubEnv('RESEND_API_KEY', RESEND_PLACEHOLDER)
    vi.stubEnv('RESEND_FROM_EMAIL', 'Pronto <noreply@yourdomain.com>')
    vi.stubEnv('INTERNAL_API_SECRET', 'internal-secret')
    fake = makeFakeSupabase({
      tables: {
        // The fake does not resolve embeds, so the appointment carries them as nested objects.
        appointments: [{
          id: APPT, business_id: BIZ, starts_at: '2026-12-01T10:00:00Z', source: 'online',
          services: { name: 'Haircut', duration_min: 45 },
          employees: { name: 'Ana' },
          clients: { name: 'Jo Smith', email: 'jo@example.com', whatsapp_number: null, telegram_id: null, viber_user_id: null },
        }],
        businesses: [{
          id: BIZ, name: 'Glow', address: null, slug: 'glow', timezone: 'UTC',
          telegram_bot_token: null, telegram_chat_id: null, viber_bot_token: null, viber_chat_id: null,
          meta_whatsapp_phone_number_id: null, meta_whatsapp_access_token: null,
        }],
        notification_log: [],
      },
    })
  })

  it('POST /api/email/confirm sends the confirmation through Mailkube and logs it', async () => {
    const res = await confirmPOST(new NextRequest('http://localhost/api/email/confirm', {
      method: 'POST',
      body: JSON.stringify({ appointmentId: APPT }),
      headers: { 'content-type': 'application/json', authorization: 'Bearer internal-secret' },
    }))
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ sent: true })
    expect(requests).toHaveLength(1)
    expect(requests[0].url).toBe(SEND_URL)
    const body = bodyOf()
    expect(body.to).toBe('jo@example.com')
    expect(body.from).toBe('Glow <noreply@salon.test>')
    expect(body.subject).toMatch(/^Booking confirmed/)
    expect(body.subject).toContain('Haircut')
    expect(body.html).toContain('Jo')
    expect(body.html).toContain('Haircut')
    expect(resendCtor).not.toHaveBeenCalled()
    expect(fake._inserts).toEqual([
      { table: 'notification_log', row: { business_id: BIZ, ref_id: APPT, type: 'confirm', channel: 'email' } },
    ])
  })

  it('sendBookingConfirmation returns the API error for a refused From domain', async () => {
    reply = { status: 422, body: { name: 'from_domain_not_allowed', message: 'From domain salon.test is not allowed for this API key.' } }
    const res = await sendBookingConfirmation({
      to: 'jo@example.com', clientName: 'Jo Smith', businessName: 'Glow',
      serviceName: 'Haircut', date: '1 Dec 2026', time: '10:00',
    })
    expect(res).toEqual({ error: 'From domain salon.test is not allowed for this API key.' })
    expect(requests).toHaveLength(1)
  })
})
