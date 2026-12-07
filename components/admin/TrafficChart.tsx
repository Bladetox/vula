'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { dayLabel, full, weekdayLabel } from '@/lib/admin/format'
import type { DailyRow } from '@/lib/admin/types'
import s from './admin.module.css'

// Fixed order: computers, phones, tablets always wear series 1, 2, 3.
const SERIES = [
  { key: 'desktop', label: 'Computers', color: 'var(--series-1)' },
  { key: 'mobile', label: 'Phones', color: 'var(--series-2)' },
  { key: 'tablet', label: 'Tablets', color: 'var(--series-3)' },
] as const

const HEIGHT = 232
const PAD = { top: 12, right: 4, bottom: 26, left: 40 }
const GAP = 2

function niceMax(value: number) {
  if (value <= 4) return 4
  const exp = Math.pow(10, Math.floor(Math.log10(value)))
  const n = value / exp
  const nice = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10
  return nice * exp
}

/** A bar segment whose top corners are rounded (the data end); the base stays square on the axis. */
function topRounded(x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h)
  return `M${x} ${y + h}V${y + rr}Q${x} ${y} ${x + rr} ${y}H${x + w - rr}Q${x + w} ${y} ${x + w} ${y + rr}V${y + h}Z`
}

export function TrafficChart({ daily, period }: { daily: DailyRow[]; period: string }) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(640)
  const [active, setActive] = useState<number | null>(null)
  const [view, setView] = useState<'chart' | 'table'>('chart')

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(280, entry.contentRect.width)))
    observer.observe(el)
    return () => observer.disconnect()
  }, [view])

  const totals = useMemo(
    () => Object.fromEntries(SERIES.map((x) => [x.key, daily.reduce((sum, d) => sum + d[x.key], 0)])) as Record<string, number>,
    [daily]
  )
  const grandTotal = daily.reduce((sum, d) => sum + d.pageviews, 0)

  const innerW = width - PAD.left - PAD.right
  const innerH = HEIGHT - PAD.top - PAD.bottom
  const maxY = niceMax(Math.max(1, ...daily.map((d) => d.desktop + d.mobile + d.tablet)))
  const band = innerW / Math.max(1, daily.length)
  const barW = Math.max(2, Math.min(24, band * 0.62))
  const y = (v: number) => (v / maxY) * innerH
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * maxY)
  const labelEvery = Math.max(1, Math.ceil(daily.length / Math.max(2, Math.floor(innerW / 64))))

  const activeRow = active === null ? null : daily[active]
  const tooltipLeft = active === null ? 0 : Math.min(width - 180, Math.max(0, PAD.left + band * active + band / 2 - 90))

  return (
    <section className={`${s.card} ${s['area-traffic']}`}>
      <div className={s.cardHead}>
        <div>
          <h2 className={s.cardTitle}>Traffic</h2>
          <p className={s.cardHint}>Page views per day, by device</p>
        </div>
        <button type="button" className={s.ghostBtn} onClick={() => setView(view === 'chart' ? 'table' : 'chart')}>
          {view === 'chart' ? 'Show as table' : 'Show as chart'}
        </button>
      </div>

      <div className={s.legend} style={{ marginBottom: 10 }}>
        {SERIES.map((x) => (
          <span key={x.key} className={s.legendItem}>
            <span className={s.swatch} style={{ background: x.color }} aria-hidden="true" />
            {x.label} <span style={{ color: 'var(--ink)' }}>{full(totals[x.key])}</span>
          </span>
        ))}
      </div>

      {grandTotal === 0 ? (
        <p className={s.empty}>No page views in the last {period} yet.</p>
      ) : view === 'table' ? (
        <div className={s.tableWrap} style={{ maxHeight: 300, overflowY: 'auto' }}>
          <table className={s.table}>
            <thead>
              <tr>
                <th scope="col">Day</th>
                {SERIES.map((x) => (
                  <th key={x.key} scope="col" className={s.num}>
                    {x.label}
                  </th>
                ))}
                <th scope="col" className={s.num}>Total</th>
              </tr>
            </thead>
            <tbody>
              {[...daily].reverse().map((d) => (
                <tr key={d.day}>
                  <td>{weekdayLabel(d.day)}</td>
                  {SERIES.map((x) => (
                    <td key={x.key} className={s.num}>
                      {full(d[x.key])}
                    </td>
                  ))}
                  <td className={s.num}>{full(d.pageviews)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div ref={wrapRef} className={s.chartWrap} onMouseLeave={() => setActive(null)}>
          <svg className={s.chartSvg} width={width} height={HEIGHT} viewBox={`0 0 ${width} ${HEIGHT}`} role="group" aria-label={`Page views per day, last ${period}`}>
            {ticks.map((t) => (
              <g key={t}>
                <line
                  x1={PAD.left}
                  x2={width - PAD.right}
                  y1={PAD.top + innerH - y(t)}
                  y2={PAD.top + innerH - y(t)}
                  stroke={t === 0 ? 'var(--axis)' : 'var(--grid)'}
                  strokeDasharray={t === 0 ? undefined : '2 4'}
                  strokeWidth="1"
                />
                <text className={s.axisText} x={PAD.left - 8} y={PAD.top + innerH - y(t) + 4} textAnchor="end">
                  {full(t)}
                </text>
              </g>
            ))}

            {daily.map((d, i) => {
              const x = PAD.left + band * i + (band - barW) / 2
              let base = PAD.top + innerH
              const parts = SERIES.map((series) => ({ series, v: d[series.key] })).filter((p) => p.v > 0)
              return (
                <g
                  key={d.day}
                  className={s.barGroup}
                  tabIndex={0}
                  role="img"
                  aria-label={`${weekdayLabel(d.day)}: ${full(d.pageviews)} page views. ${SERIES.map((x) => `${x.label} ${full(d[x.key])}`).join(', ')}`}
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                >
                  <rect className={s.barHit} x={PAD.left + band * i} y={PAD.top} width={band} height={innerH} />
                  {parts.map((p, j) => {
                    const h = Math.max(1, y(p.v) - (j > 0 ? GAP : 0))
                    const top = base - (j > 0 ? GAP : 0) - h
                    const isTop = j === parts.length - 1
                    const shape = isTop ? (
                      <path key={p.series.key} d={topRounded(x, top, barW, h, 4)} fill={p.series.color} />
                    ) : (
                      <rect key={p.series.key} x={x} y={top} width={barW} height={h} fill={p.series.color} />
                    )
                    base = top
                    return shape
                  })}
                  {(i % labelEvery === 0 || i === daily.length - 1) && (
                    <text className={s.axisText} x={PAD.left + band * i + band / 2} y={HEIGHT - 6} textAnchor="middle">
                      {dayLabel(d.day)}
                    </text>
                  )}
                </g>
              )
            })}
          </svg>

          {activeRow && (
            <div className={s.tooltip} style={{ left: tooltipLeft, top: 0 }} role="status">
              <div className={s.tooltipTitle}>{weekdayLabel(activeRow.day)}</div>
              {SERIES.map((x) => (
                <div key={x.key} className={s.tooltipRow}>
                  <span className={s.tooltipKey} style={{ background: x.color, height: 8, width: 8, borderRadius: 2 }} />
                  {x.label}
                  <span className={s.tooltipValue}>{full(activeRow[x.key])}</span>
                </div>
              ))}
              <div className={s.tooltipRow} style={{ borderTop: '1px solid rgba(255,255,255,0.08)', marginTop: 4, paddingTop: 6 }}>
                Total
                <span className={s.tooltipValue}>{full(activeRow.pageviews)}</span>
              </div>
              <div className={s.tooltipRow}>
                Visitors
                <span className={s.tooltipValue}>{full(activeRow.visitors)}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
