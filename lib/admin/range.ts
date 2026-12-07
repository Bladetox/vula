// Date ranges for the dashboard, counted in South African days (UTC+2, no DST).

export const RANGES = {
  '7d': { days: 7, label: '7 days' },
  '30d': { days: 30, label: '30 days' },
  '90d': { days: 90, label: '90 days' },
} as const

export type RangeKey = keyof typeof RANGES
export type SiteKey = 'vula' | 'juststart'

export const SITES: Record<SiteKey, { label: string; url: string }> = {
  vula: { label: 'Vula', url: 'https://vula-lac.vercel.app' },
  juststart: { label: 'JustStart', url: 'https://just-start-ruby.vercel.app' },
}

export function parseRange(value: string | undefined): RangeKey {
  return value && value in RANGES ? (value as RangeKey) : '30d'
}

export function parseSite(value: string | undefined): SiteKey {
  return value === 'juststart' ? 'juststart' : 'vula'
}

/** From midnight (SA time) `days - 1` days ago, up to now. */
export function rangeBounds(key: RangeKey, now = new Date()) {
  const days = RANGES[key].days
  const saToday = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Johannesburg' }).format(now)
  const start = new Date(`${saToday}T00:00:00+02:00`)
  start.setUTCDate(start.getUTCDate() - (days - 1))
  return { from: start.toISOString(), to: now.toISOString() }
}
