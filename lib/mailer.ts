/**
 * lib/mailer.ts
 *
 * Единый транспортный слой для отправки email.
 * Приоритет выбора провайдера:
 *   1. SMTP     — если задан SMTP_HOST
 *   2. Mailkube — если задан MAILKUBE_API_KEY
 *   3. Resend   — если задан RESEND_API_KEY
 *   4. Console-log — fallback для локальной разработки (письмо не отправляется)
 */

import nodemailer from 'nodemailer'
import { Resend } from 'resend'
import { Mailkube } from '@mailkube/mailkube-node'
import pkg from '../package.json'

export interface MailMessage {
  from: string        // "Name <email@domain.com>"
  to: string          // адрес получателя
  subject: string
  html: string
}

// ─── SMTP transport ───────────────────────────────────────────────────────────

function createSmtpTransport() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST!,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: Number(process.env.SMTP_PORT ?? 587) === 465, // TLS на 465, STARTTLS на остальных
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      : undefined,
  })
}

// ─── Ошибка провайдера ────────────────────────────────────────────────────────

function providerError(provider: string, err: unknown): { error: string } {
  const message = err instanceof Error ? err.message : String(err)
  console.error(`[mailer/${provider}] Error:`, message)
  return { error: message }
}

// ─── Главная функция отправки ─────────────────────────────────────────────────

export async function sendMail(msg: MailMessage): Promise<{ id?: string; error?: string }> {
  // — SMTP —
  if (process.env.SMTP_HOST) {
    try {
      const transport = createSmtpTransport()
      const info = await transport.sendMail({
        from: msg.from,
        to: msg.to,
        subject: msg.subject,
        html: msg.html,
      })
      return { id: info.messageId }
    } catch (err: unknown) {
      return providerError('smtp', err)
    }
  }

  // — Mailkube —
  // Проверяется до Resend: .env.example задаёт RESEND_API_KEY заглушкой.
  if (process.env.MAILKUBE_API_KEY) {
    try {
      const mailkube = new Mailkube({
        apiKey: process.env.MAILKUBE_API_KEY,
        // Пустое значение из .env означает суффикс по умолчанию.
        userAgentSuffix: process.env.MAILKUBE_USER_AGENT_SUFFIX || `pronto/${pkg.version}`,
      })
      const email = await mailkube.emails.send({
        from: msg.from,
        to: msg.to,
        subject: msg.subject,
        html: msg.html,
      })
      return { id: email.id }
    } catch (err: unknown) {
      return providerError('mailkube', err)
    }
  }

  // — Resend —
  if (process.env.RESEND_API_KEY) {
    try {
      const resend = new Resend(process.env.RESEND_API_KEY)
      const { data, error } = await resend.emails.send({
        from: msg.from,
        to: msg.to,
        subject: msg.subject,
        html: msg.html,
      })
      if (error) return { error: error.message }
      return { id: data?.id }
    } catch (err: unknown) {
      return providerError('resend', err)
    }
  }

  // — Fallback: вывод в консоль (для разработки без настроенного провайдера) —
  console.warn('[mailer] No email provider configured. Email NOT sent.')
  console.log('[mailer] Would send:', {
    to: msg.to,
    subject: msg.subject,
  })
  return { id: 'dev-console-fallback' }
}

// ─── Хелперы ──────────────────────────────────────────────────────────────────

/** FROM-адрес из env, с разумным дефолтом.
 *  Если передан businessName — заменяет display name на имя бизнеса:
 *  "Pronto <noreply@...>" → "Ananda <noreply@...>"
 */
export function getFromAddress(businessName?: string): string {
  // MAILKUBE_FROM_EMAIL первым: RESEND_FROM_EMAIL в .env.example задан заглушкой.
  const base = process.env.MAILKUBE_FROM_EMAIL ?? process.env.RESEND_FROM_EMAIL ?? process.env.SMTP_FROM ?? 'Pronto <noreply@trypronto.app>'
  if (!businessName) return base
  // Заменяем всё до '<' на имя бизнеса, сохраняя email-адрес
  return base.replace(/^[^<]*</, `${businessName} <`)
}
