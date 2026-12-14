'use client'

import { useEffect, useState } from 'react'

type ZoneItem = {
  client: string
  service: string
  employee: string
  startsAt: string
  endsAt: string
}

type SignageData = {
  business: { name: string; logoUrl: string | null; brandColor: string | null }
  serverTime: string
  zones: { inService: ZoneItem[]; waiting: ZoneItem[]; upcoming: ZoneItem[] }
}

const REFRESH_MS = 30_000

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

function Zone({
  title,
  accent,
  items,
  emptyLabel,
}: {
  title: string
  accent: string
  items: ZoneItem[]
  emptyLabel: string
}) {
  return (
    <div className="flex-1 min-w-0 rounded-2xl bg-white/5 border border-white/10 flex flex-col overflow-hidden">
      <div
        className="px-6 py-4 flex items-center gap-3"
        style={{ backgroundColor: `${accent}22`, borderBottom: `2px solid ${accent}` }}
      >
        <span
          className="w-3 h-3 rounded-full animate-pulse"
          style={{ backgroundColor: accent }}
        />
        <h2 className="text-2xl font-bold tracking-wide" style={{ color: accent }}>
          {title}
        </h2>
        <span className="ml-auto text-xl font-semibold text-white/70">
          {items.length}
        </span>
      </div>
      <div className="flex-1 p-4 space-y-3 overflow-hidden">
        {items.length === 0 && (
          <div className="h-full flex items-center justify-center text-white/30 text-xl">
            {emptyLabel}
          </div>
        )}
        {items.slice(0, 6).map((it, i) => (
          <div
            key={i}
            className="rounded-xl bg-white/5 border border-white/10 px-5 py-4"
          >
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-3xl font-bold text-white truncate">
                {it.client}
              </span>
              <span className="text-2xl font-semibold tabular-nums" style={{ color: accent }}>
                {fmtTime(it.startsAt)}
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between gap-3 text-white/60">
              <span className="text-lg truncate">{it.service}</span>
              <span className="text-lg truncate">{it.employee}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function SignageBoard({
  businessName,
  logoUrl,
  brandColor,
  slug,
}: {
  businessName: string
  logoUrl: string | null
  brandColor: string | null
  slug: string
}) {
  const [data, setData] = useState<SignageData | null>(null)
  const [now, setNow] = useState(() => new Date())
  const [error, setError] = useState(false)

  const accent = brandColor || '#a855f7'

  useEffect(() => {
    const tick = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(tick)
  }, [])

  useEffect(() => {
    let alive = true
    const load = async () => {
      try {
        const res = await fetch(`/api/signage/${slug}`, { cache: 'no-store' })
        if (!res.ok) throw new Error(String(res.status))
        const json = (await res.json()) as SignageData
        if (alive) {
          setData(json)
          setError(false)
        }
      } catch {
        if (alive) setError(true)
      }
    }
    load()
    const id = setInterval(load, REFRESH_MS)
    return () => {
      alive = false
      clearInterval(id)
    }
  }, [slug])

  return (
    <div
      className="min-h-screen w-full flex flex-col p-8"
      style={{
        background: `radial-gradient(1200px 600px at 50% -10%, ${accent}33, transparent), #0b0f1a`,
      }}
    >
      {/* Header */}
      <header className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-5">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoUrl}
              alt=""
              className="w-16 h-16 rounded-2xl object-cover border border-white/20"
            />
          ) : (
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl font-black"
              style={{ backgroundColor: `${accent}33`, color: accent }}
            >
              {businessName.charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="text-4xl font-black text-white tracking-tight">
              {businessName}
            </h1>
            <p className="text-lg text-white/50">Painel de atendimento · ao vivo</p>
          </div>
        </div>
        <div className="text-right">
          <div className="text-6xl font-black tabular-nums text-white">
            {now.toLocaleTimeString('pt-BR', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            })}
          </div>
          <div className="text-lg text-white/50 capitalize">
            {now.toLocaleDateString('pt-BR', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          </div>
        </div>
      </header>

      {/* Zones */}
      <main className="flex-1 flex gap-6 min-h-0">
        {error && !data ? (
          <div className="flex-1 flex items-center justify-center text-white/40 text-2xl">
            Carregando painel…
          </div>
        ) : (
          <>
            <Zone
              title="Em atendimento"
              accent="#22c55e"
              items={data?.zones.inService ?? []}
              emptyLabel="Ninguém em atendimento"
            />
            <Zone
              title="Aguardando"
              accent="#f59e0b"
              items={data?.zones.waiting ?? []}
              emptyLabel="Ninguém aguardando"
            />
            <Zone
              title="Próximos"
              accent="#3b82f6"
              items={data?.zones.upcoming ?? []}
              emptyLabel="Sem agendamentos"
            />
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-6 flex items-center justify-between text-white/30 text-base">
        <span>Atualiza automaticamente a cada 30s</span>
        <span>
          {data
            ? `Última atualização: ${fmtTime(data.serverTime)}`
            : 'Aguardando dados…'}
        </span>
      </footer>
    </div>
  )
}
