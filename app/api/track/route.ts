import { createClient } from '@supabase/supabase-js'
import type { NextRequest } from 'next/server'
import { BOT_PATTERN, geoFrom, parseUserAgent, toRow, type Site } from '@/lib/analytics/ingest'

// Receives page views and clicks from Vula itself and from JustStart, and
// stores them with the public (anon) key: the database only lets that key
// insert analytics rows, never read them.

const MAX_BODY_BYTES = 64_000
const MAX_EVENTS = 40

// JustStart posts here from its own domain. Add more origins (comma separated)
// with ANALYTICS_JUSTSTART_ORIGINS if it moves or gets a custom domain.
const JUSTSTART_ORIGINS = new Set(
  ['https://just-start-ruby.vercel.app', ...(process.env.ANALYTICS_JUSTSTART_ORIGINS ?? '').split(',')]
    .map((o) => o.trim().replace(/\/$/, ''))
    .filter(Boolean)
)
if (process.env.NODE_ENV !== 'production') {
  JUSTSTART_ORIGINS.add('http://localhost:5173')
}

/** Only production traffic is stored, so previews and local runs never mix test clicks into the numbers. */
function shouldStore() {
  if (process.env.ANALYTICS_STORE === '1') return true
  return process.env.VERCEL_ENV === 'production'
}

function siteFor(request: NextRequest): { site: Site; origin: string | null } | null {
  const origin = request.headers.get('origin')
  if (!origin) {
    // Browsers always send Origin on cross-site POSTs, so a missing one means same-site.
    const fetchSite = request.headers.get('sec-fetch-site')
    return !fetchSite || fetchSite === 'same-origin' ? { site: 'vula', origin: null } : null
  }
  const normalised = origin.replace(/\/$/, '')
  const ownHost = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  try {
    if (ownHost && new URL(normalised).host === ownHost) return { site: 'vula', origin: normalised }
  } catch {
    return null
  }
  if (JUSTSTART_ORIGINS.has(normalised)) return { site: 'juststart', origin: normalised }
  return null
}

function corsHeaders(origin: string | null): HeadersInit {
  if (!origin) return {}
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  }
}

export async function OPTIONS(request: NextRequest) {
  const source = siteFor(request)
  if (!source) return new Response(null, { status: 403 })
  return new Response(null, { status: 204, headers: corsHeaders(source.origin) })
}

export async function POST(request: NextRequest) {
  const source = siteFor(request)
  if (!source) return new Response(null, { status: 403 })
  const headers = corsHeaders(source.origin)

  const declared = Number(request.headers.get('content-length') ?? '0')
  if (declared > MAX_BODY_BYTES) return new Response(null, { status: 413, headers })
  const text = await request.text()
  if (text.length > MAX_BODY_BYTES) return new Response(null, { status: 413, headers })

  let payload: unknown
  try {
    payload = JSON.parse(text)
  } catch {
    return new Response(null, { status: 400, headers })
  }
  const events = (payload as { events?: unknown })?.events
  if (!Array.isArray(events)) return new Response(null, { status: 400, headers })

  const userAgent = request.headers.get('user-agent') ?? ''
  if (!userAgent || BOT_PATTERN.test(userAgent)) return new Response(null, { status: 204, headers })

  const firstViewport = events.find((e) => typeof e?.vw === 'number')?.vw as number | undefined
  const ua = parseUserAgent(userAgent, firstViewport)
  const ctx = { site: source.site, ...ua, ...geoFrom(request.headers) }
  const rows = events
    .slice(0, MAX_EVENTS)
    .map((event) => toRow(event, ctx))
    .filter((row): row is NonNullable<typeof row> => row !== null)

  if (rows.length === 0 || !shouldStore()) return new Response(null, { status: 204, headers })

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return new Response(null, { status: 204, headers })

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { error } = await supabase.from('analytics_events').insert(rows)
  if (error) console.error('[analytics] insert failed:', error.message)

  return new Response(null, { status: 204, headers })
}
