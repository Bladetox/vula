'use client'

import { useState } from 'react'
import { clockTime, pageName, placeName, timeAgo } from '@/lib/admin/format'
import type { RecentRow } from '@/lib/admin/types'
import { DeviceIcon, External, Eye, Pointer } from './icons'
import s from './admin.module.css'

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'pageview', label: 'Views' },
  { key: 'click', label: 'Clicks' },
] as const

function describe(row: RecentRow) {
  if (row.event_type === 'pageview') return `Opened ${pageName(row.path)}`
  const what = row.label || row.track_id || 'an unlabelled spot'
  return `Clicked ${what}`
}

export function ActivityFeed({ recent }: { recent: RecentRow[] }) {
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>('all')
  const rows = tab === 'all' ? recent : recent.filter((r) => r.event_type === tab)

  return (
    <section className={`${s.card} ${s.feedCard} ${s['area-activity']}`}>
      <div className={s.cardHead}>
        <div>
          <h2 className={s.cardTitle}>Latest activity</h2>
          <p className={s.cardHint}>The most recent views and clicks</p>
        </div>
      </div>
      <div className={s.tabs} role="tablist" aria-label="Filter activity" style={{ marginBottom: 8, alignSelf: 'flex-start' }}>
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
        <p className={s.empty}>Nothing here yet. Visits show up a few seconds after they happen.</p>
      ) : (
        <ul className={`${s.list} ${s.feedList}`} tabIndex={0} aria-label="Latest views and clicks">
          {rows.map((row, i) => (
            <li key={`${row.occurred_at}-${i}`} className={s.row}>
              <span className={s.rowIcon} aria-hidden="true">
                {row.event_type === 'pageview' ? <Eye /> : row.outbound ? <External /> : <Pointer />}
              </span>
              <div className={s.rowMain}>
                <div className={s.rowLabel} title={describe(row)}>
                  {describe(row)}
                </div>
                <div className={s.rowSub} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <DeviceIcon device={row.device} size={12} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {row.event_type === 'click' ? `${row.path} · ` : ''}
                    {placeName(row.country, row.region)}
                  </span>
                </div>
              </div>
              <div className={s.rowValue} style={{ fontWeight: 500 }}>
                <span suppressHydrationWarning>{timeAgo(row.occurred_at)}</span>
                <span className={s.rowValueSub}>{clockTime(row.occurred_at)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
