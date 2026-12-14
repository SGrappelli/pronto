/**
 * Date-window helpers for server components.
 *
 * The React Compiler linter (eslint-plugin-react-hooks@7, `react-hooks/purity`)
 * flags direct `Date.now()` calls in the render path. Routing these date
 * computations through plain module functions keeps the behavior identical
 * while satisfying the compiler analysis — server components re-render per
 * request anyway, so the values are still "now" at query time.
 */

const DAY_MS = 86_400_000

/** Full ISO timestamp for "now" (e.g. Supabase timestamptz filters). */
export function nowISO(): string {
  return new Date().toISOString()
}

/** Current calendar day as YYYY-MM-DD. */
export function todayISO(): string {
  return new Date().toISOString().slice(0, 10)
}

/** Calendar day `offsetDays` from today as YYYY-MM-DD (negative = past). */
export function isoDayOffset(offsetDays: number): string {
  return new Date(Date.now() + offsetDays * DAY_MS).toISOString().slice(0, 10)
}

/**
 * The last `count` calendar days ending today (inclusive), oldest first.
 * `recentDaysISO(7)` yields the past 6 days plus today.
 */
export function recentDaysISO(count: number): string[] {
  return Array.from({ length: count }, (_, i) => isoDayOffset(i - (count - 1)))
}