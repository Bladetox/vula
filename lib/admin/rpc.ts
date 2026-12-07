import type { SupabaseClient } from '@supabase/supabase-js'

type AdminFunction = 'admin_analytics_overview' | 'admin_analytics_clickmap_pages' | 'admin_analytics_clickmap'

/**
 * Calls one of the admin_analytics_* database functions. They check the admin
 * role themselves and refuse everyone else, so this is only a typed wrapper.
 */
export async function adminRpc<T>(supabase: unknown, fn: AdminFunction, args: Record<string, string>) {
  const { data, error } = await (supabase as SupabaseClient).rpc(fn, args)
  return { data: (data ?? null) as T | null, error }
}
