// Privacy-first page and click tracking shared by Vula and JustStart.
//
// What it records: page views, clicks (which element, and where inside it),
// visible time on each page and how far down people scroll. What it never
// records: anything typed into a form, IP addresses, cookies or names. The
// visitor and session ids are random and live only in this browser's
// localStorage.
//
// Keep this file free of framework imports: JustStart (Vite) carries a copy.

export type TrackerOptions = {
  /** Where events are POSTed, e.g. '/api/track'. */
  endpoint: string
  /** Return true to stop recording (admin pages, previews in an iframe). */
  skip?: () => boolean
}

export type Tracker = {
  /** Start a page view for `path`, ending the previous one. Pass null to end it without starting another. */
  pageview: (path: string | null) => void
  stop: () => void
}

type WireEvent = Record<string, string | number | boolean | null | undefined>

const STORAGE_PREFIX = 'va:'
const OPT_OUT_KEY = `${STORAGE_PREFIX}optout`
const SESSION_TIMEOUT_MS = 30 * 60 * 1000
const SETTLE_MS = 400
const FLUSH_DELAY_MS = 4000
const MAX_BATCH = 20

const INTERACTIVE =
  'a[href], button, [role="button"], [role="link"], [role="tab"], [role="menuitem"], input, select, textarea, summary, label, [data-track]'

const noop: Tracker = { pageview: () => {}, stop: () => {} }

export function createTracker(options: TrackerOptions): Tracker {
  if (typeof window === 'undefined' || !trackingAllowed()) return noop

  const skip = () => (options.skip ? options.skip() : false)
  let queue: WireEvent[] = []
  let flushTimer: number | undefined
  let current: {
    id: string
    path: string
    visibleMs: number
    visibleSince: number | null
    maxScroll: number
    startedAt: number
  } | null = null

  const send = (events: WireEvent[]) => {
    if (events.length === 0) return
    const body = JSON.stringify({ v: 1, events })
    // text/plain keeps the request "simple", so a cross-site beacon needs no CORS preflight.
    const blob = new Blob([body], { type: 'text/plain;charset=UTF-8' })
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(options.endpoint, blob)) return
    } catch {
      // fall through to fetch
    }
    fetch(options.endpoint, {
      method: 'POST',
      body,
      keepalive: true,
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
    }).catch(() => {})
  }

  const flush = () => {
    if (flushTimer !== undefined) {
      window.clearTimeout(flushTimer)
      flushTimer = undefined
    }
    while (queue.length > 0) send(queue.splice(0, MAX_BATCH))
  }

  const enqueue = (event: WireEvent, flushNow = false) => {
    const session = touchSession()
    queue.push({
      ...event,
      vid: visitorId(),
      sid: session.id,
      vw: window.innerWidth,
      vh: window.innerHeight,
    })
    if (flushNow || queue.length >= MAX_BATCH) flush()
    else if (flushTimer === undefined) flushTimer = window.setTimeout(flush, FLUSH_DELAY_MS)
  }

  const scrollDepth = () => {
    const doc = document.documentElement
    const height = Math.max(doc.scrollHeight, document.body ? document.body.scrollHeight : 0)
    if (height <= 0) return 100
    return clamp(Math.round(((window.scrollY + window.innerHeight) / height) * 100), 0, 100)
  }

  const visibleTime = () => {
    if (!current) return 0
    const running = current.visibleSince === null ? 0 : performance.now() - current.visibleSince
    return Math.round(current.visibleMs + running)
  }

  // Sends the time seen since the last report. The database adds the pieces up per page view.
  const reportLeave = (flushNow: boolean) => {
    if (!current) return
    const duration = visibleTime()
    current.visibleMs = 0
    current.visibleSince = document.visibilityState === 'visible' ? performance.now() : null
    if (duration < 250 && current.maxScroll === 0) return
    enqueue(
      {
        type: 'pageleave',
        pvid: current.id,
        path: current.path,
        dur: Math.min(duration, 86_400_000),
        scroll: current.maxScroll,
      },
      flushNow
    )
  }

  const pageview = (path: string | null) => {
    if (current) {
      // The scroll listener has already recorded how far this page was read;
      // by now the next page's content is in place, so don't measure again.
      reportLeave(false)
      current = null
    }
    if (path === null || skip()) {
      flush()
      return
    }
    const fresh = touchSession().isNew
    current = {
      id: randomId(),
      path: cleanPath(path),
      visibleMs: 0,
      visibleSince: document.visibilityState === 'visible' ? performance.now() : null,
      maxScroll: 0,
      startedAt: performance.now(),
    }
    const event: WireEvent = { type: 'pageview', pvid: current.id, path: current.path }
    if (fresh) Object.assign(event, landingContext())
    enqueue(event)
    // Short pages never scroll: record what is visible once the page has
    // settled. After an in-site navigation the old page's scroll position
    // lingers for a moment before the router moves to the top, so wait.
    const view = current
    window.setTimeout(() => {
      if (current === view) view.maxScroll = Math.max(view.maxScroll, scrollDepth())
    }, SETTLE_MS)
  }

  const onScroll = () => {
    if (current && performance.now() - current.startedAt >= SETTLE_MS) {
      current.maxScroll = Math.max(current.maxScroll, scrollDepth())
    }
  }

  const onVisibility = () => {
    if (!current) return
    if (document.visibilityState === 'hidden') {
      if (performance.now() - current.startedAt >= SETTLE_MS) {
        current.maxScroll = Math.max(current.maxScroll, scrollDepth())
      }
      reportLeave(true)
    } else if (current.visibleSince === null) {
      current.visibleSince = performance.now()
    }
  }

  const onPageHide = () => {
    if (current && document.visibilityState === 'visible') reportLeave(false)
    flush()
  }

  const onClick = (e: MouseEvent) => {
    if (!current || skip()) return
    const raw = e.target instanceof Element ? e.target : e.target instanceof Node ? e.target.parentElement : null
    if (!raw) return
    const interactiveEl = raw.closest(INTERACTIVE)
    const target = interactiveEl ?? raw
    const rect = target.getBoundingClientRect()
    const doc = document.documentElement
    const fromPointer = e.detail > 0 && (e.clientX !== 0 || e.clientY !== 0)
    const trackEl = raw.closest('[data-track]')
    const anchor = raw.closest('a[href]') as HTMLAnchorElement | null
    const link = anchor ? describeHref(anchor) : null

    const event: WireEvent = {
      type: 'click',
      pvid: current.id,
      path: current.path,
      tag: target.tagName.toLowerCase(),
      label: interactiveEl ? labelFor(interactiveEl) : null,
      href: link ? link.href : null,
      sel: selectorFor(target),
      track: trackEl ? trackEl.getAttribute('data-track') : null,
      interactive: Boolean(interactiveEl),
      outbound: link ? link.outbound : false,
    }
    if (fromPointer) {
      event.ex = rect.width > 0 ? round(clamp((e.clientX - rect.left) / rect.width, 0, 1), 4) : 0.5
      event.ey = rect.height > 0 ? round(clamp((e.clientY - rect.top) / rect.height, 0, 1), 4) : 0.5
      event.px = round(clamp(e.pageX / Math.max(doc.scrollWidth, 1), 0, 1), 4)
      event.py = Math.round(e.pageY)
      event.dh = Math.round(doc.scrollHeight)
    }
    // Leaving the site: send now, the page may be gone before the timer fires.
    enqueue(event, Boolean(link && link.outbound))
  }

  document.addEventListener('click', onClick, { capture: true, passive: true })
  window.addEventListener('scroll', onScroll, { passive: true })
  document.addEventListener('visibilitychange', onVisibility)
  window.addEventListener('pagehide', onPageHide)

  return {
    pageview,
    stop: () => {
      pageview(null)
      document.removeEventListener('click', onClick, { capture: true })
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', onPageHide)
    },
  }
}

/** False when the visitor has opted out (Global Privacy Control, Do Not Track, or ?va_optout=1). */
export function trackingAllowed(): boolean {
  try {
    const params = new URLSearchParams(window.location.search)
    const optOut = params.get('va_optout')
    if (optOut === '1') localStorage.setItem(OPT_OUT_KEY, '1')
    if (optOut === '0') localStorage.removeItem(OPT_OUT_KEY)
    if (localStorage.getItem(OPT_OUT_KEY) === '1') return false
  } catch {
    // storage blocked: fall through to the browser signals
  }
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean }
  if (nav.globalPrivacyControl === true) return false
  if (navigator.doNotTrack === '1') return false
  return true
}

/** Stop counting this browser (the admin's own visits). */
export function optOutOfTracking() {
  try {
    localStorage.setItem(OPT_OUT_KEY, '1')
  } catch {
    // ignore
  }
}

function visitorId(): string {
  try {
    let id = localStorage.getItem(`${STORAGE_PREFIX}vid`)
    if (!id) {
      id = randomId()
      localStorage.setItem(`${STORAGE_PREFIX}vid`, id)
    }
    return id
  } catch {
    return memoryVisitor
  }
}
const memoryVisitor = typeof crypto !== 'undefined' ? safeRandomId() : '00000000-0000-4000-8000-000000000000'

let memorySession: { id: string; last: number } | null = null

function touchSession(): { id: string; isNew: boolean } {
  const now = Date.now()
  let stored: { id: string; last: number } | null = null
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}session`)
    stored = raw ? (JSON.parse(raw) as { id: string; last: number }) : null
  } catch {
    stored = memorySession
  }
  const isNew = !stored || typeof stored.id !== 'string' || now - stored.last > SESSION_TIMEOUT_MS
  const session = { id: isNew || !stored ? randomId() : stored.id, last: now }
  memorySession = session
  try {
    localStorage.setItem(`${STORAGE_PREFIX}session`, JSON.stringify(session))
  } catch {
    // keep the in-memory copy
  }
  return { id: session.id, isNew }
}

function landingContext(): WireEvent {
  const context: WireEvent = {}
  try {
    if (document.referrer) {
      const ref = new URL(document.referrer)
      if (ref.host && ref.host !== window.location.host) context.ref = ref.host
    }
  } catch {
    // unreadable referrer
  }
  const params = new URLSearchParams(window.location.search)
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign'] as const) {
    const value = params.get(key)
    if (value) context[key] = value.slice(0, 100)
  }
  return context
}

function labelFor(el: Element): string {
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) {
    // Never the value: only what the field is called.
    const name = el.getAttribute('aria-label') || el.getAttribute('name') || el.getAttribute('placeholder')
    if (el instanceof HTMLInputElement && (el.type === 'submit' || el.type === 'button')) {
      return (el.value || name || 'button').slice(0, 160)
    }
    return (name || el.tagName.toLowerCase()).slice(0, 160)
  }
  const named = el.getAttribute('aria-label') || el.getAttribute('title')
  const text = named || (el instanceof HTMLElement ? el.innerText : el.textContent) || ''
  const label = text.replace(/\s+/g, ' ').trim()
  if (label) return label.slice(0, 160)
  const img = el.querySelector('img[alt]')
  const alt = img ? img.getAttribute('alt') : null
  return (alt || el.tagName.toLowerCase()).slice(0, 160)
}

function describeHref(anchor: HTMLAnchorElement): { href: string; outbound: boolean } | null {
  const raw = anchor.getAttribute('href')
  if (!raw) return null
  let url: URL
  try {
    url = new URL(anchor.href, window.location.href)
  } catch {
    return null
  }
  if (url.protocol === 'mailto:' || url.protocol === 'tel:') {
    // The address itself stays out of analytics.
    return { href: url.protocol, outbound: true }
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
  if (url.host === window.location.host) {
    return { href: (url.pathname + url.search).slice(0, 1024), outbound: false }
  }
  url.hash = ''
  return { href: url.toString().slice(0, 1024), outbound: true }
}

/** A CSS path back to the nearest stable anchor, so the click can be found again on any screen size. */
function selectorFor(el: Element): string | null {
  const parts: string[] = []
  let node: Element | null = el
  while (node && node !== document.documentElement && parts.length < 30) {
    if (node === document.body) {
      parts.unshift('body')
      break
    }
    const id = node.getAttribute('id')
    if (id && !/[:\s]|\d{4,}/.test(id) && document.querySelectorAll(`#${cssEscape(id)}`).length === 1) {
      parts.unshift(`#${cssEscape(id)}`)
      break
    }
    const tag = node.tagName.toLowerCase()
    const parent: Element | null = node.parentElement
    if (!parent) {
      parts.unshift(tag)
      break
    }
    const sameTag = Array.from(parent.children).filter((child) => child.tagName === node!.tagName)
    parts.unshift(sameTag.length > 1 ? `${tag}:nth-of-type(${sameTag.indexOf(node) + 1})` : tag)
    node = parent
  }
  const selector = parts.join(' > ')
  return selector.length > 0 && selector.length <= 600 ? selector : null
}

function cssEscape(value: string): string {
  return typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(value) : value.replace(/[^a-zA-Z0-9_-]/g, '\\$&')
}

function cleanPath(path: string): string {
  const p = path.split(/[?#]/)[0] || '/'
  return (p.startsWith('/') ? p : `/${p}`).slice(0, 512)
}

function randomId(): string {
  return safeRandomId()
}

function safeRandomId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}

function round(n: number, digits: number) {
  const f = 10 ** digits
  return Math.round(n * f) / f
}
