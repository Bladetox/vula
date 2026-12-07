create or replace function public.prune_expired_funding_opportunities()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  removed_count integer;
  south_african_today date := (now() at time zone 'Africa/Johannesburg')::date;
begin
  delete from public.opportunity_stages
  where opportunity_id in (
    select id from public.funding_opportunities
    where status = 'closed'
       or (deadline is not null and deadline < south_african_today)
  );

  delete from public.opportunity_industries
  where opportunity_id in (
    select id from public.funding_opportunities
    where status = 'closed'
       or (deadline is not null and deadline < south_african_today)
  );

  delete from public.funding_opportunities
  where status = 'closed'
     or (deadline is not null and deadline < south_african_today);

  get diagnostics removed_count = row_count;
  return removed_count;
end;
$$;
