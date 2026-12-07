'use client'

import { useState } from 'react'
import { full, pageName } from '@/lib/admin/format'
import type { ClickRow, Overview } from '@/lib/admin/types'
import { External, Pointer } from './icons'
import s from './admin.module.css'

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'internal', label: 'On the site' },
  { key: 'outbound', label: 'Leaving' },
] as const

function where(row: ClickRow) {
  if (row.outbound && row.href) {
    try {
      return new URL(row.href).host
    } catch {
      return row.href
    }
  }
  if (row.href) return row.href
  return row.page_count > 1 ? `On ${row.page_count} pages, mostly ${pageName(row.top_path)}` : `On ${pageName(row.top_path)}`
}

export function ClicksCard({ overview }: { overview: Overview }) {
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>('all')
  const rows = overview.clicks.filter((r) => (tab === 'all' ? true : tab === 'outbound' ? r.outbound : !r.outbound)).slice(0, 10)
  const max = Math.max(1, ...rows.map((r) => r.clicks))

  return (
    <section className={`${s.card} ${s['area-clicks']}`}>
      <div className={s.cardHead}>
        <div>
          <h2 className={s.cardTitle}>What people click</h2>
          <p className={s.cardHint}>Buttons and links, by number of clicks</p>
        </div>
      </div>
      <div className={s.tabs} role="tablist" aria-label="Filter clicks" style={{ marginBottom: 8 }}>
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            className={`${s.tab} ${tab === t.key ? s.tabActive : ''}`}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>
      {rows.length === 0 ? (
        <p className={s.empty}>No clicks here in this period yet.</p>
      ) : (
        <ul className={s.list}>
          {rows.map((row, i) => (
            <li key={`${row.label}-${row.href}-${i}`} className={s.row} style={{ alignItems: 'flex-start' }}>
              <span className={s.rowIcon} aria-hidden="true" style={{ width: 32, height: 32, borderRadius: 10 }}>
                {row.outbound ? <External size={14} /> : <Pointer size={14} />}
              </span>
              <div className={s.rowMain}>
                <div className={s.rowLabel} title={row.label}>
                  {row.label || row.track_id || 'Unlabelled'}
                </div>
                <div className={s.rowSub} title={where(row)}>
                  {where(row)}
                </div>
                <div className={s.meter} aria-hidden="true">
                  <div className={s.meterFill} style={{ width: `${(row.clicks / max) * 100}%` }} />
                </div>
              </div>
              <div className={s.rowValue}>
                {full(row.clicks)}
                <span className={s.rowValueSub}>{full(row.visitors)} people</span>
              </div>
            </li>
          ))}
        </ul>
      )}
      {tab === 'outbound' && overview.outbound.length > 0 && (
        <>
          <h3 className={s.cardHint} style={{ margin: '16px 0 4px', color: 'var(--ink-2)' }}>
            Sites people leave to
          </h3>
          <ul className={s.list}>
            {overview.outbound.map((o) => (
              <li key={o.host} className={s.row} style={{ padding: '8px 0' }}>
                <div className={s.rowMain}>
                  <div className={s.rowLabel}>{o.host}</div>
                </div>
                <div className={s.rowValue}>{full(o.clicks)}</div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
