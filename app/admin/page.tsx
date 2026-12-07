import { AdminHeader } from '@/components/admin/AdminHeader'
import { Dashboard } from '@/components/admin/Dashboard'
import { LoadError, NotAdmin } from '@/components/admin/NotAdmin'
import { PendingFrame, Segmented } from '@/components/admin/Pending'
import { getAdmin } from '@/lib/admin/auth'
import { adminRpc } from '@/lib/admin/rpc'
import { clockTime } from '@/lib/admin/format'
import { parseRange, parseSite, RANGES, rangeBounds, SITES, type RangeKey, type SiteKey } from '@/lib/admin/range'
import type { Overview } from '@/lib/admin/types'
import s from '@/components/admin/admin.module.css'

export const dynamic = 'force-dynamic'

type SearchParams = Promise<{ site?: string; range?: string }>

const href = (site: SiteKey, range: RangeKey) => `/admin?site=${site}&range=${range}`

export default async function AdminOverviewPage({ searchParams }: { searchParams: SearchParams }) {
  const { supabase, isAdmin, initial } = await getAdmin()
  if (!isAdmin) return <NotAdmin />

  const params = await searchParams
  const site = parseSite(params.site)
  const range = parseRange(params.range)
  const { from, to } = rangeBounds(range)
  const period = RANGES[range].label

  const { data: overview, error } = await adminRpc<Overview>(supabase, 'admin_analytics_overview', {
    p_site: site,
    p_from: from,
    p_to: to,
  })

  const filters = (
    <div className={s.filters}>
      <span className={s.filterLabel}>Site</span>
      <Segmented
        label="Site"
        value={site}
        options={(Object.keys(SITES) as SiteKey[]).map((key) => ({ value: key, label: SITES[key].label, href: href(key, range) }))}
      />
      <span className={s.filterLabel} style={{ marginLeft: 8 }}>
        Period
      </span>
      <Segmented
        label="Period"
        value={range}
        options={(Object.keys(RANGES) as RangeKey[]).map((key) => ({ value: key, label: RANGES[key].label, href: href(site, key) }))}
      />
      <span className={s.meta}>Updated {clockTime(to)} · South African time</span>
    </div>
  )

  return (
    <div className={s.frame}>
      <AdminHeader active="overview" site={site} range={range} initial={initial} />
      <PendingFrame filters={filters}>
        {error || !overview ? (
          <LoadError message={error?.message ?? 'no data came back'} />
        ) : (
          <Dashboard overview={overview} site={site} range={range} period={period} />
        )}
      </PendingFrame>
    </div>
  )
}
