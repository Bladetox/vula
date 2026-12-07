'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { full, percent } from '@/lib/admin/format'
import type { Clickmap, ClickTarget } from '@/lib/admin/types'
import { External, Pointer } from './icons'
import s from './admin.module.css'

// The page is drawn at the width visitors on each kind of device would see it.
const FRAME_WIDTH = { desktop: 1280, tablet: 820, mobile: 390 } as const
const VIEWPORT_HEIGHT = { desktop: 800, tablet: 1180, mobile: 844 } as const
const MAX_DOC_HEIGHT = 12_000

// Sequential yellow → orange → red: light means few clicks, dark red means many.
const HEAT_STOPS: [number, string][] = [
  [0, 'rgba(255,255,178,0)'],
  [0.15, '#ffffb2'],
  [0.35, '#fed976'],
  [0.55, '#feb24c'],
  [0.7, '#fd8d3c'],
  [0.85, '#f03b20'],
  [1, '#bd0026'],
]

type Box = { x: number; y: number; w: number; h: number }
type Spot = { x: number; y: number; n: number }

function query(doc: Document, selector: string | null): Element | null {
  if (!selector) return null
  try {
    return doc.querySelector(selector)
  } catch {
    return null
  }
}

function boxOf(doc: Document, el: Element): Box | null {
  const r = el.getBoundingClientRect()
  if (r.width === 0 && r.height === 0) return null
  const win = doc.defaultView
  return { x: r.left + (win?.scrollX ?? 0), y: r.top + (win?.scrollY ?? 0), w: r.width, h: r.height }
}

let paletteCache: Uint8ClampedArray | null = null
function palette() {
  if (paletteCache) return paletteCache
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 1
  const ctx = canvas.getContext('2d')!
  const gradient = ctx.createLinearGradient(0, 0, 256, 0)
  HEAT_STOPS.forEach(([at, color]) => gradient.addColorStop(at, color))
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 256, 1)
  paletteCache = ctx.getImageData(0, 0, 256, 1).data
  return paletteCache
}

function drawHeat(canvas: HTMLCanvasElement, spots: Spot[], scale: number, width: number, height: number) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2, 16_000 / Math.max(1, height * scale))
  const cw = Math.max(1, Math.round(width * scale * dpr))
  const ch = Math.max(1, Math.round(height * scale * dpr))
  canvas.width = cw
  canvas.height = ch
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return
  ctx.clearRect(0, 0, cw, ch)
  if (spots.length === 0) return

  const max = Math.max(...spots.map((p) => p.n))
  const radius = Math.max(12, 28 * scale) * dpr
  for (const spot of spots) {
    const x = spot.x * scale * dpr
    const y = spot.y * scale * dpr
    const strength = 0.18 + 0.82 * Math.sqrt(spot.n / max)
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius)
    g.addColorStop(0, `rgba(0,0,0,${strength})`)
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  }

  const image = ctx.getImageData(0, 0, cw, ch)
  const px = image.data
  const colors = palette()
  for (let i = 3; i < px.length; i += 4) {
    const a = px[i]
    if (a < 6) {
      px[i] = 0
      continue
    }
    const at = a * 4
    px[i - 3] = colors[at]
    px[i - 2] = colors[at + 1]
    px[i - 1] = colors[at + 2]
    px[i] = Math.min(225, 70 + a)
  }
  ctx.putImageData(image, 0, 0)
}

const ELEMENT_NAMES: Record<string, string> = {
  h1: 'Main heading',
  h2: 'Heading',
  h3: 'Heading',
  h4: 'Heading',
  p: 'Paragraph text',
  span: 'Text',
  strong: 'Bold text',
  li: 'List item',
  img: 'Image',
  svg: 'Icon',
  path: 'Icon',
  td: 'Table cell',
  th: 'Table heading',
  blockquote: 'Quote',
}

/** Names a clicked spot: its label when it has one, otherwise the kind of element it is. */
function targetName(t: ClickTarget) {
  if (t.label || t.track_id || t.href) return t.label || t.track_id || t.href!
  const last = t.selector?.split('>').pop()?.trim().split(/[:.#[]/)[0].toLowerCase() ?? ''
  return ELEMENT_NAMES[last] ?? 'Empty space'
}

/** Only pages of this site are loaded into the preview; recorded paths come from visitors. */
function sameOriginPath(path: string | null): string | null {
  if (!path || typeof window === 'undefined') return null
  try {
    const url = new URL(path, window.location.origin)
    return url.origin === window.location.origin ? `${url.pathname}${url.search}` : null
  } catch {
    return null
  }
}

export function ClickMap({ map, pageUrl: requestedUrl }: { map: Clickmap; pageUrl: string | null }) {
  // undefined until the browser has checked the address (it needs window).
  const [pageUrl, setPageUrl] = useState<string | null | undefined>(undefined)
  useEffect(() => setPageUrl(sameOriginPath(requestedUrl)), [requestedUrl])
  const device = map.device
  const frameWidth = FRAME_WIDTH[device]
  const wrapRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLIFrameElement>(null)
  const heatRef = useRef<HTMLCanvasElement>(null)

  const [available, setAvailable] = useState(800)
  const [docHeight, setDocHeight] = useState<number>(VIEWPORT_HEIGHT[device])
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [spots, setSpots] = useState<Spot[]>([])
  const [placedShare, setPlacedShare] = useState(1)
  const [highlight, setHighlight] = useState<Box | null>(null)
  const [showHeat, setShowHeat] = useState(true)

  const scale = Math.min(1, available / frameWidth)

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setAvailable(Math.max(240, entry.contentRect.width)))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const doc = useCallback(() => {
    try {
      return frameRef.current?.contentDocument ?? null
    } catch {
      return null
    }
  }, [])

  const measure = useCallback(() => {
    const d = doc()
    if (!d?.documentElement) return
    const h = Math.min(MAX_DOC_HEIGHT, Math.max(VIEWPORT_HEIGHT[device], d.documentElement.scrollHeight))
    setDocHeight((prev) => (Math.abs(prev - h) > 2 ? h : prev))
  }, [doc, device])

  const onLoad = useCallback(() => {
    const d = doc()
    if (!d || !d.head) {
      setFailed(true)
      return
    }
    // Let the page take its natural height inside the frame (no full-screen
    // minimums, which would grow with the frame) and stop smooth scrolling.
    const style = d.createElement('style')
    style.textContent =
      '#main,body{min-height:0!important}html{scroll-behavior:auto!important}*,*::before,*::after{animation:none!important;transition:none!important}'
    d.head.appendChild(style)
    measure()
    d.fonts?.ready.then(measure).catch(() => {})
    window.setTimeout(measure, 1200)
    setReady(true)
  }, [doc, measure])

  // Place each recorded click on the element it hit, at the same spot inside it.
  useEffect(() => {
    if (!ready) return
    const raf = requestAnimationFrame(() => {
      const d = doc()
      if (!d) return
      const boxes = new Map<string, Box | null>()
      const placed: Spot[] = []
      let total = 0
      let onElement = 0
      for (const p of map.points) {
        total += p.n
        let box: Box | null | undefined = p.selector ? boxes.get(p.selector) : null
        if (p.selector && box === undefined) {
          const el = query(d, p.selector)
          box = el ? boxOf(d, el) : null
          boxes.set(p.selector, box)
        }
        if (box && p.ex !== null && p.ey !== null) {
          placed.push({ x: box.x + p.ex * box.w, y: box.y + p.ey * box.h, n: p.n })
          onElement += p.n
        } else if (p.px !== null && p.py !== null) {
          placed.push({ x: p.px * frameWidth, y: p.py, n: p.n })
        }
      }
      setSpots(placed)
      setPlacedShare(total ? onElement / total : 1)
    })
    return () => cancelAnimationFrame(raf)
  }, [ready, docHeight, map.points, frameWidth, doc])

  useEffect(() => {
    if (heatRef.current) drawHeat(heatRef.current, showHeat ? spots : [], scale, frameWidth, docHeight)
  }, [spots, scale, frameWidth, docHeight, showHeat])

  const locate = (t: ClickTarget) => {
    const d = doc()
    const el = d ? query(d, t.selector) : null
    const box = el && d ? boxOf(d, el) : null
    setHighlight(box)
    return box
  }

  const jumpTo = (t: ClickTarget) => {
    const box = locate(t)
    const viewport = wrapRef.current
    if (!box || !viewport) return
    viewport.scrollTo({ top: Math.max(0, box.y * scale - 120), behavior: 'smooth' })
    viewport.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }

  const scrollLines = useMemo(() => {
    const sc = map.scroll
    if (!sc || !sc.pageviews_with_scroll) return []
    return ([25, 50, 75, 90] as const).map((depth) => ({
      depth,
      share: sc[`reached_${depth}`] / sc.pageviews_with_scroll,
    }))
  }, [map.scroll])

  const maxTarget = Math.max(1, ...map.targets.map((t) => t.clicks))
  const deadClicks = map.targets.filter((t) => !t.interactive).reduce((sum, t) => sum + t.clicks, 0)

  return (
    <div className={s.mapGrid}>
      <section className={s.card}>
        <div className={s.mapToolbar}>
          <span className={s.cardHint} style={{ marginTop: 0 }}>
            {full(map.total_clicks)} clicks on {full(map.views)} views
            {placedShare < 0.95 && map.total_clicks > 0 && ` · ${percent(1 - placedShare)} placed by position because the element has changed`}
          </span>
          <button type="button" className={s.ghostBtn} onClick={() => setShowHeat((v) => !v)} aria-pressed={!showHeat}>
            {showHeat ? 'Hide heat' : 'Show heat'}
          </button>
          <span className={s.heatLegend}>
            Fewer
            <span className={s.heatScale} aria-hidden="true" />
            More clicks
          </span>
        </div>

        <div ref={wrapRef} className={pageUrl && !failed ? s.mapViewport : undefined}>
          {pageUrl === undefined ? null : pageUrl === null ? (
            <p className={s.notice}>There are no views of this page in this period, so there is nothing to draw yet.</p>
          ) : failed ? (
            <p className={s.notice}>The page could not be loaded into the preview. The list of clicked elements still works.</p>
          ) : (
            <div
              className={s.mapStage}
              style={{ width: frameWidth * scale, height: docHeight * scale }}
            >
              <div className={s.mapScaler} style={{ width: frameWidth, height: docHeight, transform: `scale(${scale})` }}>
                <iframe
                  ref={frameRef}
                  className={s.mapFrame}
                  src={pageUrl}
                  title="Page preview for the click map"
                  width={frameWidth}
                  height={docHeight}
                  onLoad={onLoad}
                  sandbox="allow-same-origin allow-scripts"
                  tabIndex={-1}
                  style={{ pointerEvents: 'none' }}
                />
              </div>
              <canvas
                ref={heatRef}
                aria-hidden="true"
                style={{ position: 'absolute', inset: 0, width: frameWidth * scale, height: docHeight * scale, pointerEvents: 'none' }}
              />
              {scrollLines.map((line) => (
                <div
                  key={line.depth}
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: (line.depth / 100) * docHeight * scale,
                    borderTop: '1px dashed rgba(17,17,17,0.45)',
                    pointerEvents: 'none',
                  }}
                >
                  <span
                    style={{
                      position: 'absolute',
                      right: 8,
                      top: -11,
                      padding: '2px 8px',
                      borderRadius: 999,
                      background: '#111',
                      color: '#efefef',
                      fontSize: 11,
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {percent(line.share)} of views got this far
                  </span>
                </div>
              ))}
              {highlight && (
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: highlight.x * scale - 4,
                    top: highlight.y * scale - 4,
                    width: highlight.w * scale + 8,
                    height: highlight.h * scale + 8,
                    border: '2px solid #338ced',
                    borderRadius: 8,
                    boxShadow: '0 0 0 4000px rgba(0,0,0,0.25)',
                    pointerEvents: 'none',
                  }}
                />
              )}
              {!ready && (
                <div className={s.notice} style={{ position: 'absolute', inset: 16, height: 'fit-content' }}>
                  Loading the page…
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      <aside className={s.card} style={{ position: 'sticky', top: 16 }}>
        <div className={s.cardHead}>
          <div>
            <h2 className={s.cardTitle}>Most clicked here</h2>
            <p className={s.cardHint}>Point at one to see it on the page; select it to scroll there</p>
          </div>
        </div>
        {map.targets.length === 0 ? (
          <p className={s.empty}>No clicks on this page from this kind of device yet.</p>
        ) : (
          <ol className={s.list} onMouseLeave={() => setHighlight(null)}>
            {map.targets.map((t, i) => (
              <li key={`${t.selector}-${i}`}>
                <button
                  type="button"
                  className={s.targetBtn}
                  onMouseEnter={() => locate(t)}
                  onFocus={() => locate(t)}
                  onBlur={() => setHighlight(null)}
                  onClick={() => jumpTo(t)}
                >
                  <span className={s.rank}>{i + 1}</span>
                  <span className={s.rowMain}>
                    <span className={s.rowLabel} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {t.outbound ? <External size={12} /> : <Pointer size={12} />}
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{targetName(t)}</span>
                    </span>
                    <span className={s.rowSub} style={{ display: 'block' }}>
                      {!t.interactive ? 'Not a link or button' : t.href ?? 'Button'}
                    </span>
                    <span className={s.meter} style={{ display: 'block' }} aria-hidden="true">
                      <span className={s.meterFill} style={{ display: 'block', width: `${(t.clicks / maxTarget) * 100}%` }} />
                    </span>
                  </span>
                  <span className={s.rowValue}>
                    {full(t.clicks)}
                    <span className={s.rowValueSub}>{full(t.visitors)} people</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        )}
        {deadClicks > 0 && (
          <p className={s.cardHint} style={{ marginTop: 12 }}>
            {full(deadClicks)} clicks landed on text or images that do nothing. People may expect those to be links.
          </p>
        )}
      </aside>
    </div>
  )
}
