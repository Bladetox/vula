// Server-side helpers for /api/track: validate what the browser sent and add
// device, browser and region. Every field is length-checked here and again by
// the database's check constraints.

export type Site = 'vula' | 'juststart'

export type EventRow = {
  site: Site
  event_type: 'pageview' | 'click' | 'pageleave'
  visitor_id: string
  session_id: string
  pageview_id: string | null
  path: string
  referrer_host: string | null
  utm_source: string | null
  utm_medium: string | null
  utm_campaign: string | null
  device: 'desktop' | 'tablet' | 'mobile'
  browser: string | null
  os: string | null
  country: string | null
  region: string | null
  viewport_w: number | null
  viewport_h: number | null
  target_tag: string | null
  target_label: string | null
  target_href: string | null
  target_selector: string | null
  track_id: string | null
  interactive: boolean | null
  is_outbound: boolean | null
  el_x: number | null
  el_y: number | null
  page_x: number | null
  page_y: number | null
  doc_h: number | null
  duration_ms: number | null
  scroll_depth: number | null
}

export type RequestContext = {
  site: Site
  device: EventRow['device']
  browser: string | null
  os: string | null
  country: string | null
  region: string | null
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const EVENT_TYPES = new Set(['pageview', 'click', 'pageleave'])

export const BOT_PATTERN =
  /bot|crawl|spider|slurp|headless|lighthouse|pingdom|uptime|monitor|preview|facebookexternalhit|embedly|python-requests|curl|wget/i

export function parseUserAgent(ua: string, viewportWidth?: number | null) {
  let device: EventRow['device'] = 'desktop'
  if (/iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua)) device = 'tablet'
  else if (/Mobi|iPhone|iPod|Android|BlackBerry|IEMobile|Opera Mini/i.test(ua)) device = 'mobile'
  // iPadOS reports itself as a Mac; a touch-sized viewport settles it.
  if (device === 'desktop' && /Macintosh/.test(ua) && viewportWidth && viewportWidth <= 1366 && /Safari/.test(ua) && !/Chrome/.test(ua)) {
    device = viewportWidth <= 820 ? 'tablet' : device
  }

  let browser: string | null = null
  if (/Edg\//.test(ua)) browser = 'Edge'
  else if (/OPR\/|Opera/.test(ua)) browser = 'Opera'
  else if (/SamsungBrowser\//.test(ua)) browser = 'Samsung Internet'
  else if (/CriOS\/|Chrome\//.test(ua)) browser = 'Chrome'
  else if (/FxiOS\/|Firefox\//.test(ua)) browser = 'Firefox'
  else if (/Safari\//.test(ua)) browser = 'Safari'

  let os: string | null = null
  if (/Windows NT/.test(ua)) os = 'Windows'
  else if (/iPhone|iPad|iPod/.test(ua)) os = 'iOS'
  else if (/Android/.test(ua)) os = 'Android'
  else if (/CrOS/.test(ua)) os = 'ChromeOS'
  else if (/Mac OS X|Macintosh/.test(ua)) os = 'macOS'
  else if (/Linux/.test(ua)) os = 'Linux'

  return { device, browser, os }
}

function str(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.replace(/\s+/g, ' ').trim()
  return trimmed ? trimmed.slice(0, max) : null
}

function num(value: unknown, min: number, max: number, integer = false): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null
  if (value < min || value > max) return null
  return integer ? Math.round(value) : value
}

function bool(value: unknown): boolean | null {
  return typeof value === 'boolean' ? value : null
}

function uuid(value: unknown): string | null {
  return typeof value === 'string' && UUID.test(value) ? value.toLowerCase() : null
}

function path(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const p = value.split(/[?#]/)[0].slice(0, 512)
  // A real pathname: one leading slash, no backslashes, spaces or control
  // characters (browsers read '/\host' and '//host' as another site).
  if (!/^\/(?!\/)[^\\\s\x00-\x1f\x7f]*$/.test(p)) return null
  return p
}

function host(value: unknown): string | null {
  const h = str(value, 255)
  return h && /^[a-z0-9.-]+(:\d+)?$/i.test(h) ? h.toLowerCase() : null
}

/** Turns one browser event into a database row, or null when it is malformed. */
export function toRow(input: unknown, ctx: RequestContext): EventRow | null {
  if (!input || typeof input !== 'object') return null
  const e = input as Record<string, unknown>
  const type = typeof e.type === 'string' && EVENT_TYPES.has(e.type) ? (e.type as EventRow['event_type']) : null
  const visitor = uuid(e.vid)
  const session = uuid(e.sid)
  const eventPath = path(e.path)
  if (!type || !visitor || !session || !eventPath) return null

  const isClick = type === 'click'
  const isPageview = type === 'pageview'
  const isLeave = type === 'pageleave'

  return {
    site: ctx.site,
    event_type: type,
    visitor_id: visitor,
    session_id: session,
    pageview_id: uuid(e.pvid),
    path: eventPath,
    referrer_host: isPageview ? host(e.ref) : null,
    utm_source: isPageview ? str(e.utm_source, 100) : null,
    utm_medium: isPageview ? str(e.utm_medium, 100) : null,
    utm_campaign: isPageview ? str(e.utm_campaign, 100) : null,
    device: ctx.device,
    browser: ctx.browser,
    os: ctx.os,
    country: ctx.country,
    region: ctx.region,
    viewport_w: num(e.vw, 0, 20000, true),
    viewport_h: num(e.vh, 0, 20000, true),
    target_tag: isClick ? str(e.tag, 20) : null,
    target_label: isClick ? str(e.label, 160) : null,
    target_href: isClick ? str(e.href, 1024) : null,
    target_selector: isClick ? str(e.sel, 600) : null,
    track_id: isClick ? str(e.track, 60) : null,
    interactive: isClick ? bool(e.interactive) : null,
    is_outbound: isClick ? bool(e.outbound) : null,
    el_x: isClick ? num(e.ex, 0, 1) : null,
    el_y: isClick ? num(e.ey, 0, 1) : null,
    page_x: isClick ? num(e.px, 0, 1) : null,
    page_y: isClick ? num(e.py, 0, 500000, true) : null,
    doc_h: isClick ? num(e.dh, 0, 500000, true) : null,
    duration_ms: isLeave ? num(e.dur, 0, 86_400_000, true) : null,
    scroll_depth: isLeave ? num(e.scroll, 0, 100, true) : null,
  }
}

/** Vercel's geo headers: two-letter country, and the province code (e.g. WC, GP). */
export function geoFrom(headers: Headers) {
  const country = headers.get('x-vercel-ip-country')
  const region = headers.get('x-vercel-ip-country-region')
  return {
    country: country && /^[A-Z]{2}$/.test(country) ? country : null,
    region: region && /^[A-Z0-9]{1,10}$/i.test(region) ? region.toUpperCase() : null,
  }
}
