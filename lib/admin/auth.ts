import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

/**
 * Vula has one admin, marked by app_metadata.role = 'admin' on their Supabase
 * account. app_metadata can only be changed with the service role, so signing
 * up does not make anyone an admin. The database checks the same claim.
 */
export async function getAdmin() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const claims = data?.claims
  if (!claims) redirect('/admin/login')

  const appMetadata = (claims.app_metadata ?? {}) as { role?: unknown }
  const email = typeof claims.email === 'string' ? claims.email : ''
  return {
    supabase,
    isAdmin: appMetadata.role === 'admin',
    initial: email ? email[0].toUpperCase() : 'A',
  }
}
