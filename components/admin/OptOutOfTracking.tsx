'use client'

import { useEffect } from 'react'
import { optOutOfTracking } from '@/lib/analytics/tracker'

/** Once you open the admin area, your own visits to Vula stop being counted on this browser. */
export function OptOutOfTracking() {
  useEffect(() => {
    optOutOfTracking()
  }, [])
  return null
}
