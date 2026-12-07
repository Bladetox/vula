// Shapes returned by the admin_analytics_* database functions.

export type PeriodSummary = {
  pageviews: number
  visitors: number
  sessions: number
  avg_time_ms: number | null
  avg_scroll: number | null
  bounce_rate: number | null
  clicks: number
  outbound_clicks: number
  apply_clicks: number
  dead_clicks: number
}

export type DailyRow = {
  day: string
  desktop: number
  mobile: number
  tablet: number
  pageviews: number
  visitors: number
}

export type PageRow = {
  path: string
  views: number
  visitors: number
  avg_time_ms: number | null
  avg_scroll: number | null
  clicks: number
}

export type ClickRow = {
  label: string
  href: string | null
  track_id: string | null
  outbound: boolean
  clicks: number
  visitors: number
  page_count: number
  top_path: string
}

export type FundRow = {
  id: string
  title: string | null
  funder: string | null
  views: number
  visitors: number
  apply_clicks: number
  outbound_clicks: number
}

export type RecentRow = {
  occurred_at: string
  event_type: 'pageview' | 'click'
  path: string
  label: string | null
  track_id: string | null
  outbound: boolean | null
  device: 'desktop' | 'tablet' | 'mobile'
  country: string | null
  region: string | null
}

export type SourceKey = 'direct' | 'search' | 'social' | 'referral' | 'campaign'

export type Overview = {
  site: 'vula' | 'juststart'
  from: string
  to: string
  summary: { current: PeriodSummary; previous: PeriodSummary }
  daily: DailyRow[]
  pages: PageRow[]
  clicks: ClickRow[]
  outbound: { host: string; clicks: number; visitors: number }[]
  funds: FundRow[]
  sources: { source: SourceKey; sessions: number }[]
  referrers: { host: string; sessions: number }[]
  devices: { device: 'desktop' | 'tablet' | 'mobile'; sessions: number }[]
  regions: { country: string; region: string | null; visitors: number }[]
  recent: RecentRow[]
  funnel: {
    landed: number
    entered: number
    rooms: { path: string; visitors: number; avg_time_ms: number | null }[]
    doors: { track_id: string; clicks: number; visitors: number }[]
    door_visitors: number
    vula_sessions: number
  } | null
  submissions: {
    pending: number
    current: number
    previous: number
    recent: { id: string; title: string; funder: string; status: string; submitted_at: string }[]
  } | null
}

export type ClickmapPage = {
  path: string
  title: string | null
  views: number
  clicks: number
  desktop_clicks: number
  tablet_clicks: number
  mobile_clicks: number
}

export type ClickPoint = { selector: string | null; ex: number | null; ey: number | null; px: number | null; py: number | null; n: number }

export type ClickTarget = {
  selector: string | null
  label: string | null
  href: string | null
  track_id: string | null
  interactive: boolean
  outbound: boolean
  clicks: number
  visitors: number
}

export type Clickmap = {
  path: string
  device: 'desktop' | 'tablet' | 'mobile'
  sample_path: string | null
  views: number
  total_clicks: number
  points: ClickPoint[]
  targets: ClickTarget[]
  scroll: {
    pageviews_with_scroll: number
    reached_25: number
    reached_50: number
    reached_75: number
    reached_90: number
  }
}
