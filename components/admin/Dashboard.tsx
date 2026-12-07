import { ActivityFeed } from './ActivityFeed'
import {
  FundsCard,
  FunnelCard,
  HandoffCard,
  HeroCard,
  PagesCard,
  PlacesCard,
  SourcesCard,
  StatTile,
  SubmissionsCard,
} from './cards'
import { ClicksCard } from './ClicksCard'
import { TrafficChart } from './TrafficChart'
import { delta, full, percent } from '@/lib/admin/format'
import { SITES, type RangeKey, type SiteKey } from '@/lib/admin/range'
import type { Overview } from '@/lib/admin/types'
import s from './admin.module.css'

export function Dashboard({ overview, site, range, period }: { overview: Overview; site: SiteKey; range: RangeKey; period: string }) {
  const { current, previous } = overview.summary
  const siteUrl = SITES[site].url
  const isVula = site === 'vula'

  return (
    <div className={s.grid}>
      <StatTile
        area="area-views"
        label="Visitors"
        value={full(current.visitors)}
        sub="Different people (browsers) who visited"
        d={delta(current.visitors, previous.visitors)}
        period={period}
      />
      <StatTile
        area="area-sessions"
        label="Visits"
        value={full(current.sessions)}
        sub={`${percent(current.bounce_rate)} left after one page`}
        d={delta(current.sessions, previous.sessions)}
        period={period}
      />
      <HeroCard overview={overview} period={period} siteLabel={SITES[site].label} siteUrl={siteUrl} />
      <ActivityFeed recent={overview.recent} />
      <SourcesCard overview={overview} />
      <div className={`${s.pair} ${s['area-kpis']}`}>
        <StatTile
          label="Clicks"
          value={full(current.clicks)}
          sub={`${full(current.dead_clicks)} on spots that are not links or buttons`}
          d={delta(current.clicks, previous.clicks)}
          period={period}
        />
        {isVula ? (
          <StatTile
            label="Apply clicks"
            value={full(current.apply_clicks)}
            sub="Sent on to a funder's application"
            d={delta(current.apply_clicks, previous.apply_clicks)}
            period={period}
          />
        ) : (
          <StatTile
            label="Doors opened"
            value={full(current.outbound_clicks)}
            sub="Clicks that left JustStart for a room's link"
            d={delta(current.outbound_clicks, previous.outbound_clicks)}
            period={period}
          />
        )}
      </div>
      <TrafficChart daily={overview.daily} period={period} />
      {isVula ? <SubmissionsCard overview={overview} period={period} /> : <HandoffCard overview={overview} period={period} />}
      <PagesCard
        pages={overview.pages}
        siteUrl={siteUrl}
        clickMapHref={isVula ? (path) => `/admin/clicks?path=${encodeURIComponent(path)}&range=${range}` : null}
      />
      <ClicksCard overview={overview} />
      {isVula ? <FundsCard funds={overview.funds} siteUrl={siteUrl} /> : <FunnelCard overview={overview} />}
      <PlacesCard overview={overview} />
      <p className={s.cardHint} style={{ gridColumn: '1 / -1' }}>
        Changes compare with the {period} before. Visitors are counted per browser with a random ID kept on their device:
        no accounts, names or form contents are recorded, and browsers that send Do Not Track or Global Privacy Control
        are not counted.
      </p>
    </div>
  )
}
