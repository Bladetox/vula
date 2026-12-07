'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { createTracker, type Tracker } from '@/lib/analytics/tracker'

const isAdminPath = (path: string) => path === '/admin' || path.startsWith('/admin/')

/** Records page views and clicks on the public site. Admin pages and the click-map preview are never recorded. */
export function AnalyticsTracker() {
  const pathname = usePathname()
  const tracker = useRef<Tracker | null>(null)

  useEffect(() => {
    tracker.current = createTracker({
      endpoint: '/api/track',
      skip: () => isAdminPath(window.location.pathname) || window.self !== window.top,
    })
    return () => {
      tracker.current?.stop()
      tracker.current = null
    }
  }, [])

  useEffect(() => {
    tracker.current?.pageview(isAdminPath(pathname) ? null : pathname)
  }, [pathname])

  return null
}
