import Link from 'next/link'
import { signOut } from '@/app/admin/actions'
import { SITES, type RangeKey, type SiteKey } from '@/lib/admin/range'
import { VulaMark } from '@/components/VulaMark'
import { External, Home, LogOut, Target } from './icons'
import s from './admin.module.css'

export function AdminHeader({
  active,
  site,
  range,
  initial,
}: {
  active: 'overview' | 'clicks'
  site: SiteKey
  range: RangeKey
  initial: string
}) {
  const clickMapAvailable = site === 'vula'
  return (
    <header className={s.top}>
      <Link href="/admin" className={s.brand}>
        <span className={s.brandMark}>
          <VulaMark size={20} />
        </span>
        Vula <span className={s.brandSub}>Admin</span>
      </Link>

      <nav className={s.pills} aria-label="Admin sections">
        <Link
          href={`/admin?site=${site}&range=${range}`}
          className={`${s.pill} ${active === 'overview' ? s.pillActive : ''}`}
          aria-current={active === 'overview' ? 'page' : undefined}
        >
          <Home size={15} /> Overview
        </Link>
        <Link
          href={`/admin/clicks?range=${range}`}
          className={`${s.pill} ${active === 'clicks' ? s.pillActive : ''}`}
          aria-current={active === 'clicks' ? 'page' : undefined}
          aria-disabled={!clickMapAvailable && active !== 'clicks' ? 'true' : undefined}
          title={clickMapAvailable ? undefined : 'The click map shows Vula pages'}
        >
          <Target size={15} /> Click map
        </Link>
      </nav>

      <div className={s.topRight}>
        <a
          href={SITES[site].url}
          target="_blank"
          rel="noopener noreferrer"
          className={s.iconBtn}
          aria-label={`Open ${SITES[site].label} in a new tab`}
          title={`Open ${SITES[site].label}`}
        >
          <External size={17} />
        </a>
        <form action={signOut}>
          <button type="submit" className={s.iconBtn} aria-label="Sign out" title="Sign out">
            <LogOut size={17} />
          </button>
        </form>
        <span className={s.avatar} aria-hidden="true">
          {initial}
        </span>
      </div>
    </header>
  )
}
