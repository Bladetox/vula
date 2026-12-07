'use server'

import { createClient } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'

const FUNDING_TYPES = new Set(['grant', 'loan', 'equity', 'blended', 'revenue-based', 'guarantee', 'other'])

function text(formData: FormData, name: string, max: number): string | null {
  const value = formData.get(name)
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed ? trimmed.slice(0, max) : null
}

function httpUrl(value: string | null): string | null {
  if (!value) return null
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : null
  } catch {
    return null
  }
}

export async function submitOpportunity(formData: FormData) {
  const title = text(formData, 'opportunity_name', 200)
  const funder = text(formData, 'funder_name', 200)
  const description = text(formData, 'description', 4000)
  const applyUrl = httpUrl(text(formData, 'apply_url', 1000))
  const email = text(formData, 'submitter_email', 254)
  const fundingType = text(formData, 'funding_type', 40)
  const deadline = text(formData, 'deadline', 10)

  if (!title || !funder || !description || !applyUrl || !email) {
    redirect('/submit?error=missing')
  }

  // The public key is enough: the database lets visitors add pending submissions and nothing else.
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  )

  const sectorTags = formData
    .getAll('sector_tags')
    .filter((tag): tag is string => typeof tag === 'string')
    .map((tag) => tag.slice(0, 40))
    .slice(0, 20)

  const { error } = await supabase.from('submissions').insert({
    title,
    funder,
    description,
    amount_label: text(formData, 'amount_label', 120),
    funding_type: fundingType && FUNDING_TYPES.has(fundingType) ? fundingType : null,
    apply_url: applyUrl,
    source_url: applyUrl,
    deadline: deadline && /^\d{4}-\d{2}-\d{2}$/.test(deadline) ? deadline : null,
    submitter_email: email,
    industry_slugs: sectorTags,
    submitter_notes: text(formData, 'notes', 4000),
  })

  if (error) {
    console.error('[submit] could not save submission:', error.message)
    redirect('/submit?error=save')
  }

  redirect('/submit/thank-you')
}
