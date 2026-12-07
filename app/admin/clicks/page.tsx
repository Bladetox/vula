import { AdminHeader } from '@/components/admin/AdminHeader'
import { ClickMap } from '@/components/admin/ClickMap'
import { LoadError, NotAdmin } from '@/components/admin/NotAdmin'
import { NavSelect, PendingFrame, Segmented } from '@/components/admin/Pending'
import { getAdmin } from '@/lib/admin/auth'
import { adminRpc } from '@/lib/admin/rpc'
import { full, pageName } from '@/lib/admin/format'
import { parseRange, RANGES, rangeBounds, type RangeKey } from '@/lib/admin/range'
import type { Clickmap, ClickmapPage } from '@/lib/admin/types'
import s from '@/components/admin/admin.module.css'

export const dynamic = 'force-dynamic'

type Device = 'desktop' | 'tablet' | 'mobile'
type SearchParams = Promise<{ path?: string; device?: string; range?: string }>

const DEVICES: { key: Device; label: string }[] = [
  { key: 'desktop', label: 'Computer' },
  { key: 'tablet', label: 'Tablet' },
  { key: 'mobile', label: 'Phone' },
]

const FUND_PAGES = '/fund/*'

function hrefFor(path: string, device: Device | null, range: RangeKey) {
  const params = new URLSearchParams({ path, range })
  if (device) params.set('device', device)
  return `/admin/clicks?${params.toString()}`
}

export default async function ClickMapPage({ searchParams }: { searchParams: SearchParams }) {
  const { supabase, isAdmin, initial } = await getAdmin()
  if (!isAdmin) return <NotAdmin />

  const params = await searchParams
  const range = parseRange(params.range)
  const { from, to } = rangeBounds(range)

  const pagesResult = await adminRpc<ClickmapPage[]>(supabase, 'admin_analytics_clickmap_pages', { p_from: from, p_to: to })
  const pages = pagesResult.data ?? []

  // Every funding page has the same layout, so they can also be read together.
  const fundPages = pages.filter((p) => p.path.startsWith('/fund/'))
  const options: ClickmapPage[] = [...pages]
  if (fundPages.length > 1) {
    const sum = (key: keyof ClickmapPage) => fundPages.reduce((total, p) => total + Number(p[key] ?? 0), 0)
    options.push({
      path: FUND_PAGES,
      title: 'All funding pages',
      views: sum('views'),
      clicks: sum('clicks'),
      desktop_clicks: sum('desktop_clicks'),
      tablet_clicks: sum('tablet_clicks'),
      mobile_clicks: sum('mobile_clicks'),
    })
  }

  const requested = typeof params.path === 'string' && params.path.startsWith('/') ? params.path.slice(0, 512) : null
  const selected = options.find((p) => p.path === requested) ?? options[0] ?? null
  const path = requested ?? selected?.path ?? '/'

  const deviceClicks = (key: Device) => (selected ? Number(selected[`${key}_clicks`] ?? 0) : 0)
  const requestedDevice = DEVICES.find((d) => d.key === params.device)?.key
  const device: Device =
    requestedDevice ?? [...DEVICES].sort((a, b) => deviceClicks(b.key) - deviceClicks(a.key))[0].key

  const mapResult = await adminRpc<Clickmap>(supabase, 'admin_analytics_clickmap', {
    p_path: path,
    p_device: device,
    p_from: from,
    p_to: to,
  })
  const map = mapResult.data
  const error = pagesResult.error ?? mapResult.error

  const pageUrl = map?.sample_path ?? (path.endsWith('/*') ? null : path)

  const label = (p: ClickmapPage) =>
    `${p.path === FUND_PAGES ? 'All funding pages' : pageName(p.path, p.title)} · ${full(p.views)} views`

  const filters = (
    <div className={s.filters}>
      <span className={s.filterLabel}>Page</span>
      <NavSelect
        label="Page"
        value={path}
        options={[
          ...options.map((p) => ({ value: p.path, label: label(p), href: hrefFor(p.path, null, range) })),
          ...(options.some((p) => p.path === path) ? [] : [{ value: path, label: pageName(path), href: hrefFor(path, null, range) }]),
        ]}
      />
      <span className={s.filterLabel} style={{ marginLeft: 8 }}>
        Device
      </span>
      <Segmented
        label="Device"
        value={device}
        options={DEVICES.map((d) => ({
          value: d.key,
          label: `${d.label} ${full(deviceClicks(d.key))}`,
          href: hrefFor(path, d.key, range),
        }))}
      />
      <span className={s.filterLabel} style={{ marginLeft: 8 }}>
        Period
      </span>
      <Segmented
        label="Period"
        value={range}
        options={(Object.keys(RANGES) as RangeKey[]).map((key) => ({
          value: key,
          label: RANGES[key].label,
          href: hrefFor(path, device, key),
        }))}
      />
    </div>
  )

  return (
    <div className={s.frame}>
      <AdminHeader active="clicks" site="vula" range={range} initial={initial} />
      <PendingFrame filters={filters}>
        {error || !map ? (
          <LoadError message={error?.message ?? 'no data came back'} />
        ) : (
          <ClickMap key={`${path}|${device}|${range}`} map={map} pageUrl={pageUrl} />
        )}
      </PendingFrame>
    </div>
  )
}
