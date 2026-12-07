import Link from 'next/link'
import {
  delta as makeDelta,
  duration,
  full,
  pageName,
  percent,
  placeName,
  timeAgo,
  type Delta,
} from '@/lib/admin/format'
import { JUSTSTART_ROOMS } from '@/lib/admin/juststart'
import type { DailyRow, FundRow, Overview, PageRow, SourceKey } from '@/lib/admin/types'
import { ArrowUpRight, Door, Inbox, Leaf } from './icons'
import s from './admin.module.css'

/* ---------- Small pieces ---------- */

function Arrow({ direction }: { direction: Delta['direction'] }) {
  if (direction === 'flat') {
    return (
      <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
        <path d="M2 5h6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    )
  }
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
      <path
        d={direction === 'up' ? 'M5 8.5V1.8M2 4.5l3-3 3 3' : 'M5 1.5v6.7M2 5.5l3 3 3-3'}
        stroke="currentColor"
        strokeWidth="1.6"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** Change against the previous period: an arrow and a label, so it never relies on colour alone. */
export function DeltaChip({ d, period, onHero = false }: { d: Delta; period: string; onHero?: boolean }) {
  const tone = d.good === null ? '' : d.good ? s.chipUp : s.chipDown
  const spoken =
    d.direction === 'flat' ? `${d.label} against the previous ${period}` : `${d.direction} ${d.label} on the previous ${period}`
  return (
    <span className={onHero ? s.heroChip : `${s.chip} ${tone}`} title={spoken} aria-label={spoken}>
      <Arrow direction={d.direction} />
      {d.label}
    </span>
  )
}

function CardHead({
  title,
  hint,
  action,
}: {
  title: string
  hint?: React.ReactNode
  action?: { href: string; label: string; external?: boolean }
}) {
  return (
    <div className={s.cardHead}>
      <div>
        <h2 className={s.cardTitle}>{title}</h2>
        {hint && <p className={s.cardHint}>{hint}</p>}
      </div>
      {action &&
        (action.external ? (
          <a className={s.cardAction} href={action.href} target="_blank" rel="noopener noreferrer" aria-label={action.label} title={action.label}>
            <ArrowUpRight />
          </a>
        ) : (
          <Link className={s.cardAction} href={action.href} aria-label={action.label} title={action.label}>
            <ArrowUpRight />
          </Link>
        ))}
    </div>
  )
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className={s.empty}>{children}</p>
}

/* ---------- Stat tiles ---------- */

export function StatTile({
  area,
  label,
  value,
  unit,
  sub,
  d,
  period,
}: {
  area?: string
  label: string
  value: string
  unit?: string
  sub?: React.ReactNode
  d?: Delta
  period: string
}) {
  return (
    <section className={`${s.card} ${s.tile} ${area ? s[area] : ''}`} aria-label={label}>
      <div className={s.tileTop}>
        <h2 className={s.tileLabel}>{label}</h2>
        {d && <DeltaChip d={d} period={period} />}
      </div>
      <div>
        <div className={s.tileValue}>
          {value}
          {unit && <span className={s.tileUnit}>{unit}</span>}
        </div>
        {sub && <p className={s.tileSub}>{sub}</p>}
      </div>
    </section>
  )
}

/* ---------- Hero ---------- */

function Sparkline({ daily }: { daily: DailyRow[] }) {
  const width = 168
  const height = 56
  if (daily.length < 2) return null
  const max = Math.max(1, ...daily.map((d) => d.pageviews))
  const step = width / (daily.length - 1)
  const points = daily.map((d, i) => [i * step, height - 3 - (d.pageviews / max) * (height - 8)] as const)
  const line = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
  const area = `${line} L${width} ${height} L0 ${height} Z`
  const [lx, ly] = points[points.length - 1]
  return (
    <svg className={s.spark} width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <path d={area} fill="rgba(11, 26, 18, 0.1)" />
      <path d={line} fill="none" stroke="#0b1a12" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={lx} cy={ly} r="4" fill="#0b1a12" stroke="#cdeedb" strokeWidth="2" />
    </svg>
  )
}

export function HeroCard({
  overview,
  period,
  siteLabel,
  siteUrl,
}: {
  overview: Overview
  period: string
  siteLabel: string
  siteUrl: string
}) {
  const { current, previous } = overview.summary
  const d = makeDelta(current.pageviews, previous.pageviews)
  return (
    <section className={`${s.card} ${s.hero} ${s['area-hero']}`} aria-label="Page views">
      <div className={s.cardHead} style={{ marginBottom: 0 }}>
        <div>
          <h2 className={s.cardTitle}>Page views</h2>
          <p className={s.heroSub} style={{ marginTop: 2 }}>
            {siteLabel}, last {period}
          </p>
        </div>
        <a
          className={`${s.cardAction} ${s.heroAction}`}
          href={siteUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${siteLabel}`}
          title={`Open ${siteLabel}`}
        >
          <ArrowUpRight />
        </a>
      </div>
      <div className={s.heroBottom}>
        <div>
          <div className={s.heroValue}>{full(current.pageviews)}</div>
          <p className={s.heroSub}>
            {full(previous.pageviews)} in the {period} before
          </p>
          <div className={s.heroChips}>
            <DeltaChip d={d} period={period} onHero />
            <span className={s.heroChip}>Avg. time {duration(current.avg_time_ms)}</span>
            <span className={s.heroChip}>Read {percent((current.avg_scroll ?? NaN) / 100)} of the page</span>
          </div>
        </div>
        <Sparkline daily={overview.daily} />
      </div>
    </section>
  )
}

/* ---------- Where visits come from ---------- */

const SOURCES: { key: SourceKey; label: string; color: string; hint: string }[] = [
  { key: 'direct', label: 'Direct', color: 'var(--series-1)', hint: 'Typed the address or used a bookmark' },
  { key: 'search', label: 'Search', color: 'var(--series-2)', hint: 'Google, Bing and other search engines' },
  { key: 'social', label: 'Social', color: 'var(--series-3)', hint: 'Facebook, WhatsApp, LinkedIn, X and others' },
  { key: 'referral', label: 'Other sites', color: 'var(--series-4)', hint: 'Links on other websites' },
  { key: 'campaign', label: 'Campaigns', color: 'var(--series-5)', hint: 'Links tagged with utm_ parameters' },
]

export function SourcesCard({ overview }: { overview: Overview }) {
  const counts = new Map(overview.sources.map((r) => [r.source, r.sessions]))
  const total = overview.sources.reduce((sum, r) => sum + r.sessions, 0)
  return (
    <section className={`${s.card} ${s['area-sources']}`}>
      <CardHead title="Where visits come from" hint="Share of visits, by how people arrived" />
      {total === 0 ? (
        <Empty>No visits in this period yet.</Empty>
      ) : (
        <>
          <div className={s.segBar} role="img" aria-label={SOURCES.map((x) => `${x.label} ${percent((counts.get(x.key) ?? 0) / total)}`).join(', ')}>
            {SOURCES.filter((x) => (counts.get(x.key) ?? 0) > 0).map((x) => (
              <span
                key={x.key}
                className={s.seg}
                style={{ flexGrow: counts.get(x.key) ?? 0, flexBasis: 0, background: x.color }}
                title={`${x.label}: ${full(counts.get(x.key))} visits`}
              />
            ))}
          </div>
          <ul className={s.list}>
            {SOURCES.map((x) => {
              const n = counts.get(x.key) ?? 0
              return (
                <li key={x.key} className={s.row} style={{ padding: '9px 0' }}>
                  <span className={s.swatch} style={{ background: x.color }} aria-hidden="true" />
                  <div className={s.rowMain}>
                    <div className={s.rowLabel}>{x.label}</div>
                    <div className={s.rowSub}>{x.hint}</div>
                  </div>
                  <div className={s.rowValue}>
                    {percent(n / total)}
                    <span className={s.rowValueSub}>{full(n)} visits</span>
                  </div>
                </li>
              )
            })}
          </ul>
        </>
      )}
      {overview.referrers.length > 0 && (
        <>
          <h3 className={s.cardHint} style={{ margin: '16px 0 4px', color: 'var(--ink-2)' }}>
            Top referring sites
          </h3>
          <ul className={s.list}>
            {overview.referrers.slice(0, 5).map((r) => (
              <li key={r.host} className={s.row} style={{ padding: '8px 0' }}>
                <div className={s.rowMain}>
                  <div className={s.rowLabel}>{r.host}</div>
                </div>
                <div className={s.rowValue}>{full(r.sessions)}</div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

/* ---------- Pages ---------- */

export function PagesCard({
  pages,
  siteUrl,
  clickMapHref,
}: {
  pages: PageRow[]
  siteUrl: string
  clickMapHref: ((path: string) => string) | null
}) {
  const max = Math.max(1, ...pages.map((p) => p.views))
  return (
    <section className={`${s.card} ${s['area-pages']}`}>
      <CardHead title="Most visited pages" hint="Time is how long the page was on screen; read is how far down people scrolled" />
      {pages.length === 0 ? (
        <Empty>No page views in this period yet.</Empty>
      ) : (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th scope="col">Page</th>
                <th scope="col" className={s.num}>Views</th>
                <th scope="col" className={s.num}>Visitors</th>
                <th scope="col" className={s.num}>Avg. time</th>
                <th scope="col" className={s.num}>Read</th>
                <th scope="col" className={s.num}>Clicks</th>
                {clickMapHref && <th scope="col"><span className="sr-only">Click map</span></th>}
              </tr>
            </thead>
            <tbody>
              {pages.map((p) => (
                <tr key={p.path}>
                  <td style={{ minWidth: 200 }}>
                    <a
                      href={`${siteUrl}${p.path.startsWith('/rooms/') ? '/' : p.path}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: 'var(--ink)', textDecoration: 'none', fontWeight: 500 }}
                    >
                      {pageName(p.path)}
                    </a>
                    {pageName(p.path) !== p.path && <div className={s.rowSub}>{p.path}</div>}
                    <div className={s.meter} aria-hidden="true">
                      <div className={s.meterFill} style={{ width: `${(p.views / max) * 100}%` }} />
                    </div>
                  </td>
                  <td className={s.num}>{full(p.views)}</td>
                  <td className={s.num}>{full(p.visitors)}</td>
                  <td className={s.num}>{duration(p.avg_time_ms)}</td>
                  <td className={s.num}>{p.avg_scroll === null ? '—' : `${Math.round(p.avg_scroll)}%`}</td>
                  <td className={s.num}>{full(p.clicks)}</td>
                  {clickMapHref && (
                    <td className={s.num}>
                      <Link className={s.ghostBtn} href={clickMapHref(p.path)} style={{ textDecoration: 'none' }}>
                        Click map
                      </Link>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

/* ---------- Fund pages (Vula) ---------- */

export function FundsCard({ funds, siteUrl }: { funds: FundRow[]; siteUrl: string }) {
  return (
    <section className={`${s.card} ${s['area-detail']}`}>
      <CardHead
        title="Funding opportunities people look at"
        hint="Apply clicks are clicks on the apply buttons, which leave Vula for the funder's site"
      />
      {funds.length === 0 ? (
        <Empty>No one has opened a funding page in this period yet.</Empty>
      ) : (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th scope="col">Opportunity</th>
                <th scope="col" className={s.num}>Views</th>
                <th scope="col" className={s.num}>Visitors</th>
                <th scope="col" className={s.num}>Apply clicks</th>
                <th scope="col" className={s.num}>Other links</th>
              </tr>
            </thead>
            <tbody>
              {funds.map((f) => (
                <tr key={f.id}>
                  <td style={{ minWidth: 220 }}>
                    <a
                      href={`${siteUrl}/fund/${f.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: 'var(--ink)', textDecoration: 'none', fontWeight: 500 }}
                    >
                      {f.title ?? 'Removed opportunity'}
                    </a>
                    {f.funder && <div className={s.rowSub}>{f.funder}</div>}
                  </td>
                  <td className={s.num}>{full(f.views)}</td>
                  <td className={s.num}>{full(f.visitors)}</td>
                  <td className={s.num}>{full(f.apply_clicks)}</td>
                  <td className={s.num}>{full(Math.max(0, f.outbound_clicks - f.apply_clicks))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

/* ---------- Places ---------- */

export function PlacesCard({ overview }: { overview: Overview }) {
  const regions = overview.regions
  const max = Math.max(1, ...regions.map((r) => r.visitors))
  const devices = overview.devices
  const deviceTotal = devices.reduce((sum, d) => sum + d.sessions, 0)
  const deviceShare = (key: string) => (deviceTotal ? (devices.find((d) => d.device === key)?.sessions ?? 0) / deviceTotal : 0)
  return (
    <section className={`${s.card} ${s['area-places']}`}>
      <CardHead title="Where visitors are" hint="Province or country, from the visitor's connection" />
      {regions.length === 0 ? (
        <Empty>No locations yet.</Empty>
      ) : (
        <ul className={s.list}>
          {regions.map((r) => (
            <li key={`${r.country}-${r.region ?? ''}`} className={s.row} style={{ display: 'block', padding: '9px 0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                <span className={s.rowLabel}>{placeName(r.country, r.region)}</span>
                <span className={s.rowValue}>{full(r.visitors)}</span>
              </div>
              <div className={s.meter} aria-hidden="true">
                <div className={s.meterFill} style={{ width: `${(r.visitors / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
      {deviceTotal > 0 && (
        <p className={s.cardHint} style={{ marginTop: 14 }}>
          Visits on phones {percent(deviceShare('mobile'))} · computers {percent(deviceShare('desktop'))} · tablets{' '}
          {percent(deviceShare('tablet'))}
        </p>
      )}
    </section>
  )
}

/* ---------- Submissions (Vula) ---------- */

const STATUS: Record<string, { label: string; color: string }> = {
  pending: { label: 'Waiting', color: '#e3a008' },
  approved: { label: 'Approved', color: '#53c556' },
  published: { label: 'Published', color: '#53c556' },
  rejected: { label: 'Declined', color: '#eb6263' },
}

export function SubmissionsCard({ overview, period }: { overview: Overview; period: string }) {
  const sub = overview.submissions
  if (!sub) return null
  const d = makeDelta(sub.current, sub.previous)
  return (
    <section className={`${s.card} ${s.glowCard} ${s['area-side']}`}>
      <CardHead
        title="Submitted opportunities"
        hint="Added by visitors through the submit form"
        action={{
          href: 'https://supabase.com/dashboard/project/cafryjzkjrhvftklalas/editor',
          label: 'Review submissions in Supabase',
          external: true,
        }}
      />
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <div className={s.glowValue}>{full(sub.pending)}</div>
          <p className={s.cardHint}>waiting for your review</p>
        </div>
        <div style={{ textAlign: 'right' }}>
          <span className={s.tag}>
            <Inbox size={13} /> {full(sub.current)} in the last {period}
          </span>
          <div style={{ marginTop: 6 }}>
            <DeltaChip d={d} period={period} />
          </div>
        </div>
      </div>
      {sub.recent.length > 0 && (
        <ul className={s.list} style={{ marginTop: 14 }}>
          {sub.recent.slice(0, 4).map((r) => {
            const st = STATUS[r.status] ?? { label: r.status, color: '#9c9c9c' }
            return (
              <li key={r.id} className={s.row} style={{ padding: '9px 0' }}>
                <div className={s.rowMain}>
                  <div className={s.rowLabel}>{r.title}</div>
                  <div className={s.rowSub}>
                    {r.funder} · <span suppressHydrationWarning>{timeAgo(r.submitted_at)}</span>
                  </div>
                </div>
                <span className={s.tag}>
                  <span className={s.statusDot} style={{ background: st.color }} aria-hidden="true" />
                  {st.label}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

/* ---------- JustStart ---------- */

export function HandoffCard({ overview, period }: { overview: Overview; period: string }) {
  const funnel = overview.funnel
  if (!funnel) return null
  const vulaDoor = funnel.doors.find((d) => d.track_id === 'door-funding')
  return (
    <section className={`${s.card} ${s.glowCard} ${s['area-side']}`}>
      <CardHead title="Sent on to Vula" hint={`Visits to Vula that started in JustStart's capital room, last ${period}`} />
      <div className={s.glowValue}>{full(funnel.vula_sessions)}</div>
      <p className={s.cardHint}>visits arrived on Vula</p>
      <ul className={s.list} style={{ marginTop: 14 }}>
        <li className={s.row} style={{ padding: '9px 0' }}>
          <span className={s.rowIcon}>
            <Door />
          </span>
          <div className={s.rowMain}>
            <div className={s.rowLabel}>&ldquo;Explore Funding&rdquo; clicks</div>
            <div className={s.rowSub}>{full(vulaDoor?.visitors ?? 0)} people</div>
          </div>
          <div className={s.rowValue}>{full(vulaDoor?.clicks ?? 0)}</div>
        </li>
        <li className={s.row} style={{ padding: '9px 0' }}>
          <span className={s.rowIcon}>
            <Leaf />
          </span>
          <div className={s.rowMain}>
            <div className={s.rowLabel}>Opened any door</div>
            <div className={s.rowSub}>Quiz, setup guide, NextSlot or Vula</div>
          </div>
          <div className={s.rowValue}>{full(funnel.door_visitors)}</div>
        </li>
      </ul>
    </section>
  )
}

export function FunnelCard({ overview }: { overview: Overview }) {
  const funnel = overview.funnel
  if (!funnel) return null
  const roomVisitors = (id: string) => funnel.rooms.find((r) => r.path === `/rooms/${id}`)
  const door = (id: string) => funnel.doors.find((d) => d.track_id === `door-${id}`)
  const steps = [
    { label: 'Opened JustStart', value: funnel.landed },
    { label: 'Pressed Enter', value: funnel.entered },
    ...JUSTSTART_ROOMS.map((room) => ({ label: `Reached ${room.no} ${room.name}`, value: roomVisitors(room.id)?.visitors ?? 0 })),
    { label: 'Clicked Explore Funding', value: door('funding')?.visitors ?? 0 },
  ]
  const base = Math.max(1, funnel.landed, ...steps.map((x) => x.value))
  return (
    <section className={`${s.card} ${s['area-detail']}`}>
      <CardHead title="How far people get" hint="People at each step, as a share of everyone who opened JustStart" />
      {funnel.landed === 0 && funnel.entered === 0 ? (
        <Empty>No visits in this period yet.</Empty>
      ) : (
        <>
          <div role="list">
            {steps.map((step) => (
              <div key={step.label} className={s.funnelRow} role="listitem">
                <span className={s.rowLabel}>{step.label}</span>
                <div aria-hidden="true">
                  <div className={s.funnelBar} style={{ width: `${(step.value / base) * 100}%` }} />
                </div>
                <span className={s.rowValue}>
                  {full(step.value)}
                  <span className={s.rowValueSub}>{funnel.landed ? percent(step.value / funnel.landed) : '—'}</span>
                </span>
              </div>
            ))}
          </div>
          <div className={s.tableWrap} style={{ marginTop: 18 }}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th scope="col">Room</th>
                  <th scope="col" className={s.num}>Visitors</th>
                  <th scope="col" className={s.num}>Avg. time</th>
                  <th scope="col">Door</th>
                  <th scope="col" className={s.num}>Door clicks</th>
                </tr>
              </thead>
              <tbody>
                {JUSTSTART_ROOMS.map((room) => (
                  <tr key={room.id}>
                    <td>
                      {room.no} {room.name}
                    </td>
                    <td className={s.num}>{full(roomVisitors(room.id)?.visitors ?? 0)}</td>
                    <td className={s.num}>{duration(roomVisitors(room.id)?.avg_time_ms ?? null)}</td>
                    <td style={{ color: 'var(--ink-2)' }}>{room.door}</td>
                    <td className={s.num}>{full(door(room.id)?.clicks ?? 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  )
}

