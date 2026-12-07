const TZ = 'Africa/Johannesburg'

/** 1,284 · 12.9K · 4.2M */
export function compact(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return '—'
  if (Math.abs(n) < 10_000) return Math.round(n).toLocaleString('en-ZA').replace(/ /g, ' ')
  return new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n)
}

export function full(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return '—'
  return Math.round(n).toLocaleString('en-ZA').replace(/ /g, ' ')
}

export function percent(ratio: number | null | undefined, digits = 0): string {
  if (ratio === null || ratio === undefined || !Number.isFinite(ratio)) return '—'
  return `${(ratio * 100).toFixed(digits)}%`
}

/** 42s · 1m 24s · 1h 5m */
export function duration(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || !Number.isFinite(ms)) return '—'
  const s = Math.round(ms / 1000)
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m ${s % 60}s`
  return `${Math.floor(m / 60)}h ${m % 60}m`
}

export type Delta = { label: string; direction: 'up' | 'down' | 'flat'; good: boolean | null }

/** Change against the previous period of the same length. */
export function delta(current: number | null | undefined, previous: number | null | undefined, upIsGood = true): Delta {
  const c = current ?? 0
  const p = previous ?? 0
  if (c === 0 && p === 0) return { label: 'No data yet', direction: 'flat', good: null }
  if (p === 0) return { label: 'New', direction: 'up', good: upIsGood }
  const change = (c - p) / p
  if (Math.abs(change) < 0.005) return { label: '0%', direction: 'flat', good: null }
  const direction = change > 0 ? 'up' : 'down'
  const pct = Math.abs(change) >= 10 ? `${Math.round(Math.abs(change))}×` : `${Math.round(Math.abs(change) * 100)}%`
  return { label: pct, direction, good: direction === 'up' ? upIsGood : !upIsGood }
}

export function dayLabel(isoDay: string): string {
  return new Date(`${isoDay}T12:00:00Z`).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', timeZone: 'UTC' })
}

export function weekdayLabel(isoDay: string): string {
  return new Date(`${isoDay}T12:00:00Z`).toLocaleDateString('en-ZA', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
}

export function timeAgo(iso: string, now = Date.now()): string {
  const diff = Math.max(0, now - new Date(iso).getTime())
  const min = Math.round(diff / 60_000)
  if (min < 1) return 'just now'
  if (min < 60) return `${min} min ago`
  const h = Math.round(min / 60)
  if (h < 24) return `${h} h ago`
  return new Date(iso).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', timeZone: TZ })
}

export function clockTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit', timeZone: TZ })
}

const PROVINCES: Record<string, string> = {
  EC: 'Eastern Cape',
  FS: 'Free State',
  GP: 'Gauteng',
  GT: 'Gauteng',
  KZN: 'KwaZulu-Natal',
  NL: 'KwaZulu-Natal',
  LP: 'Limpopo',
  MP: 'Mpumalanga',
  NC: 'Northern Cape',
  NW: 'North West',
  WC: 'Western Cape',
}

export function placeName(country: string | null, region: string | null): string {
  if (country === 'ZA') return region && PROVINCES[region] ? PROVINCES[region] : 'South Africa'
  if (!country) return 'Unknown'
  try {
    const name = new Intl.DisplayNames(['en'], { type: 'region' }).of(country)
    return name ?? country
  } catch {
    return country
  }
}

/** '/' → 'Home', '/fund/…' → the fund title when known. */
export function pageName(path: string, title?: string | null): string {
  if (title) return title
  if (path === '/') return 'Home'
  if (path.startsWith('/rooms/')) return `Room: ${path.slice(7)}`
  if (/^\/fund\/[0-9a-f-]{36}$/i.test(path)) return 'Fund page'
  return path
}
