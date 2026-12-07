import type { Metadata } from 'next'
import { OptOutOfTracking } from '@/components/admin/OptOutOfTracking'
import s from '@/components/admin/admin.module.css'

export const metadata: Metadata = {
  title: 'Vula Admin',
  robots: { index: false, follow: false },
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={s.shell}>
      <OptOutOfTracking />
      {children}
    </div>
  )
}
