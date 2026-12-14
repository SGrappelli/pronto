// Check that every next-intl key used by the new feature pages exists in all locales.
// Resolves keys relative to each file's useTranslations('ns') namespace.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = process.cwd()
const LOCALES = ['en', 'pt', 'es', 'it']
const dirs = [
  'app/(dashboard)/commissions',
  'app/(dashboard)/occupancy',
  'app/(dashboard)/revenue',
  'app/(dashboard)/time-off',
  'components/layout',
]

function walk(dir, out = []) {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (/\.(tsx|ts)$/.test(e)) out.push(p)
  }
  return out
}

const files = dirs.flatMap((d) => {
  try { return walk(join(ROOT, d)) } catch { return [] }
})

function get(obj, path) {
  return path.split('.').reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), obj)
}

const missing = []
let totalKeys = 0
for (const f of files) {
  const src = readFileSync(f, 'utf8')
  const rel = f.slice(ROOT.length + 1)
  // namespace per useTranslations call; default to top-level when no arg
  const namespaces = [...src.matchAll(/(?:use|get)Translations\(\s*(?:'([^']+)'|"([^"]+)"|`([^`]+)`)?\s*\)/g)]
    .map((m) => m[1] ?? m[2] ?? m[3] ?? '')
  if (!namespaces.length) namespaces.push('')
  for (const m of src.matchAll(/\bt\(\s*[`'"]([A-Za-z0-9_.]+)[`'"]/g)) {
    const key = m[1]
    totalKeys++
    for (const loc of LOCALES) {
      const msgs = JSON.parse(readFileSync(join(ROOT, 'messages', `${loc}.json`), 'utf8'))
      const ns = namespaces[0]
      const full = ns ? `${ns}.${key}` : key
      if (get(msgs, full) === undefined) missing.push(`${loc}: ${rel} -> ${full}`)
    }
  }
}

if (missing.length) {
  console.log(`MISSING KEYS (${missing.length}):`)
  for (const m of missing) console.log(' -', m)
  process.exit(1)
}
console.log(`OK: ${totalKeys} t() call sites across ${files.length} files resolve in all ${LOCALES.length} locales`)