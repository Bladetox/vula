alter table public.funding_opportunities
  add column if not exists last_verified_at date,
  add column if not exists next_review_at date;

comment on column public.funding_opportunities.last_verified_at is
  'Date the opportunity details and official application route were last checked by Vula.';
comment on column public.funding_opportunities.next_review_at is
  'Date Vula should next review this opportunity against the official source.';
