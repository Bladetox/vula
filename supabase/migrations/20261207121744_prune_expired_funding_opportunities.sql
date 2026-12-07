create or replace function public.prune_expired_funding_opportunities()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  removed_count integer;
begin
  delete from public.opportunity_stages
  where opportunity_id in (
    select id from public.funding_opportunities
    where status = 'closed'
       or (deadline is not null and deadline < current_date)
  );

  delete from public.opportunity_industries
  where opportunity_id in (
    select id from public.funding_opportunities
    where status = 'closed'
       or (deadline is not null and deadline < current_date)
  );

  delete from public.funding_opportunities
  where status = 'closed'
     or (deadline is not null and deadline < current_date);

  get diagnostics removed_count = row_count;
  return removed_count;
end;
$$;

revoke all on function public.prune_expired_funding_opportunities() from public;
revoke all on function public.prune_expired_funding_opportunities() from anon;
revoke all on function public.prune_expired_funding_opportunities() from authenticated;
grant execute on function public.prune_expired_funding_opportunities() to service_role;
