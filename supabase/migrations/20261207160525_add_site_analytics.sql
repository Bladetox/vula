-- Site analytics for the admin dashboard.
--
-- Anonymous visitors on Vula and on JustStart (the funnel site that links to
-- Vula) send page views, clicks and time on page through Vula's /api/track
-- route. Nothing identifies a person: visitor and session ids are random ids
-- kept in the visitor's browser, and no IP address is stored. Only the admin
-- can read the data.

-- 1. Admin check --------------------------------------------------------------
-- Vula has a single admin. The flag lives in app_metadata, which only the
-- service role can change, so nobody can grant it to themselves by signing up.
create or replace function public.is_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $fn$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$fn$;

comment on function public.is_admin() is
  'True when the signed-in user has app_metadata.role = admin. Vula has one admin.';

-- 2. Events -------------------------------------------------------------------
create table public.analytics_events (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  site text not null default 'vula' check (site in ('vula', 'juststart')),
  event_type text not null check (event_type in ('pageview', 'click', 'pageleave')),
  visitor_id uuid not null,
  session_id uuid not null,
  pageview_id uuid,
  path text not null check (path ~ '^/' and char_length(path) <= 512),
  referrer_host text check (char_length(referrer_host) <= 255),
  utm_source text check (char_length(utm_source) <= 100),
  utm_medium text check (char_length(utm_medium) <= 100),
  utm_campaign text check (char_length(utm_campaign) <= 100),
  device text not null default 'desktop' check (device in ('desktop', 'tablet', 'mobile')),
  browser text check (char_length(browser) <= 40),
  os text check (char_length(os) <= 40),
  country text check (country ~ '^[A-Z]{2}$'),
  region text check (char_length(region) <= 10),
  viewport_w integer check (viewport_w between 0 and 20000),
  viewport_h integer check (viewport_h between 0 and 20000),
  target_tag text check (char_length(target_tag) <= 20),
  target_label text check (char_length(target_label) <= 160),
  target_href text check (char_length(target_href) <= 1024),
  target_selector text check (char_length(target_selector) <= 600),
  track_id text check (char_length(track_id) <= 60),
  interactive boolean,
  is_outbound boolean,
  el_x real check (el_x between 0 and 1),
  el_y real check (el_y between 0 and 1),
  page_x real check (page_x between 0 and 1),
  page_y integer check (page_y between 0 and 500000),
  doc_h integer check (doc_h between 0 and 500000),
  duration_ms integer check (duration_ms between 0 and 86400000),
  scroll_depth smallint check (scroll_depth between 0 and 100)
);

comment on table public.analytics_events is
  'Anonymous page views, clicks and page-leave timings from Vula and JustStart. Written by /api/track; read only by the admin.';
comment on column public.analytics_events.el_x is
  'Click position inside the clicked element, 0..1 from its left edge. Used to redraw clicks on any screen width.';
comment on column public.analytics_events.page_x is
  'Click position as a fraction of the page width. Fallback when the element can no longer be found.';

create index analytics_events_site_time_idx
  on public.analytics_events (site, occurred_at);
create index analytics_events_clicks_idx
  on public.analytics_events (site, path, occurred_at)
  where event_type = 'click';

alter table public.analytics_events enable row level security;

revoke all on table public.analytics_events from anon, authenticated;
grant insert on table public.analytics_events to anon, authenticated;
grant select on table public.analytics_events to authenticated;

create policy "Visitors can record analytics events"
  on public.analytics_events for insert
  to anon, authenticated
  with check (occurred_at between now() - interval '1 minute' and now() + interval '1 minute');

create policy "Admin can read analytics events"
  on public.analytics_events for select
  to authenticated
  using ((select public.is_admin()));

-- 3. Admin-only reads on existing tables ---------------------------------------
-- These let any signed-in account read every submission and flag, including
-- submitter emails. Only the admin should.
drop policy if exists "Admins can read submissions" on public.submissions;
create policy "Admin can read submissions"
  on public.submissions for select
  to authenticated
  using ((select public.is_admin()));

drop policy if exists "Authenticated users can view flags" on public.listing_flags;
create policy "Admin can read listing flags"
  on public.listing_flags for select
  to authenticated
  using ((select public.is_admin()));

-- Visitors may only create pending submissions, never pre-approved ones.
drop policy if exists "Public can submit listings" on public.submissions;
drop policy if exists "Public can submit opportunities" on public.submissions;
create policy "Visitors can submit opportunities"
  on public.submissions for insert
  to anon, authenticated
  with check (status = 'pending' and admin_notes is null and reviewed_at is null);

-- The submit form collects these but the table had nowhere to keep them.
alter table public.submissions
  add column if not exists funding_type text
    check (funding_type is null or funding_type in ('grant', 'loan', 'blended', 'equity', 'guarantee', 'other', 'revenue-based')),
  add column if not exists deadline date,
  add column if not exists submitter_notes text check (char_length(submitter_notes) <= 4000);

-- 4. Dashboard queries ---------------------------------------------------------
-- Security invoker: they read through the RLS policies above, and refuse
-- anyone who is not the admin.
create or replace function public.admin_analytics_overview(
  p_site text,
  p_from timestamptz,
  p_to timestamptz
)
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $fn$
declare
  v_prev_from timestamptz := p_from - (p_to - p_from);
  v_result jsonb;
begin
  if not public.is_admin() then
    raise exception 'admin access required' using errcode = '42501';
  end if;
  if p_site not in ('vula', 'juststart') then
    raise exception 'unknown site %', p_site using errcode = '22023';
  end if;
  if p_to <= p_from or p_to - p_from > interval '400 days' then
    raise exception 'invalid date range' using errcode = '22023';
  end if;

  with ev as (
    select e.*, (e.occurred_at >= p_from) as is_current
    from public.analytics_events e
    where e.site = p_site
      and e.occurred_at >= v_prev_from
      and e.occurred_at < p_to
  ),
  cur as (
    select * from ev where is_current
  ),
  leaves as (
    select pageview_id, sum(duration_ms) as time_ms, max(scroll_depth) as max_scroll
    from ev
    where event_type = 'pageleave' and pageview_id is not null
    group by pageview_id
  ),
  views as (
    select v.is_current, v.occurred_at, v.visitor_id, v.session_id, v.path, v.device,
           v.referrer_host, v.utm_source, v.country, v.region,
           l.time_ms, l.max_scroll
    from ev v
    left join leaves l on l.pageview_id = v.pageview_id
    where v.event_type = 'pageview'
  ),
  periods as (
    select * from (values (true), (false)) as p(is_current)
  ),
  view_totals as (
    select is_current,
           count(*) as pageviews,
           count(distinct visitor_id) as visitors,
           count(distinct session_id) as sessions,
           round(avg(time_ms)) as avg_time_ms,
           round(avg(max_scroll)) as avg_scroll
    from views
    group by is_current
  ),
  click_totals as (
    select is_current,
           count(*) as clicks,
           count(*) filter (where is_outbound) as outbound_clicks,
           count(*) filter (where track_id = 'apply') as apply_clicks,
           count(*) filter (where interactive is false) as dead_clicks
    from ev
    where event_type = 'click'
    group by is_current
  ),
  bounce as (
    select is_current, round(avg((n = 1)::int), 4) as bounce_rate
    from (
      select is_current, session_id, count(*) as n
      from views
      group by is_current, session_id
    ) s
    group by is_current
  ),
  summary as (
    select jsonb_object_agg(
      case when p.is_current then 'current' else 'previous' end,
      jsonb_build_object(
        'pageviews', coalesce(v.pageviews, 0),
        'visitors', coalesce(v.visitors, 0),
        'sessions', coalesce(v.sessions, 0),
        'avg_time_ms', v.avg_time_ms,
        'avg_scroll', v.avg_scroll,
        'bounce_rate', b.bounce_rate,
        'clicks', coalesce(c.clicks, 0),
        'outbound_clicks', coalesce(c.outbound_clicks, 0),
        'apply_clicks', coalesce(c.apply_clicks, 0),
        'dead_clicks', coalesce(c.dead_clicks, 0)
      )
    ) as data
    from periods p
    left join view_totals v on v.is_current = p.is_current
    left join click_totals c on c.is_current = p.is_current
    left join bounce b on b.is_current = p.is_current
  ),
  days as (
    select d::date as day
    from generate_series(
      (p_from at time zone 'Africa/Johannesburg')::date,
      ((p_to - interval '1 second') at time zone 'Africa/Johannesburg')::date,
      interval '1 day'
    ) as d
  ),
  daily_counts as (
    select (occurred_at at time zone 'Africa/Johannesburg')::date as day,
           count(*) filter (where device = 'desktop') as desktop,
           count(*) filter (where device = 'mobile') as mobile,
           count(*) filter (where device = 'tablet') as tablet,
           count(*) as pageviews,
           count(distinct visitor_id) as visitors
    from views
    where is_current
    group by 1
  ),
  daily as (
    select jsonb_agg(jsonb_build_object(
             'day', d.day,
             'desktop', coalesce(c.desktop, 0),
             'mobile', coalesce(c.mobile, 0),
             'tablet', coalesce(c.tablet, 0),
             'pageviews', coalesce(c.pageviews, 0),
             'visitors', coalesce(c.visitors, 0)
           ) order by d.day) as data
    from days d
    left join daily_counts c on c.day = d.day
  ),
  page_stats as (
    select path,
           count(*) as views,
           count(distinct visitor_id) as visitors,
           round(avg(time_ms)) as avg_time_ms,
           round(avg(max_scroll)) as avg_scroll
    from views
    where is_current
    group by path
    order by views desc, path
    limit 12
  ),
  page_clicks as (
    select path, count(*) as clicks
    from cur
    where event_type = 'click'
    group by path
  ),
  pages as (
    select jsonb_agg(jsonb_build_object(
             'path', s.path,
             'views', s.views,
             'visitors', s.visitors,
             'avg_time_ms', s.avg_time_ms,
             'avg_scroll', s.avg_scroll,
             'clicks', coalesce(c.clicks, 0)
           ) order by s.views desc, s.path) as data
    from page_stats s
    left join page_clicks c on c.path = s.path
  ),
  click_stats as (
    select coalesce(target_label, '') as label,
           target_href as href,
           max(track_id) as track_id,
           bool_or(coalesce(is_outbound, false)) as outbound,
           count(*) as clicks,
           count(distinct visitor_id) as visitors,
           count(distinct path) as page_count,
           mode() within group (order by path) as top_path
    from cur
    where event_type = 'click' and interactive
    group by coalesce(target_label, ''), target_href
    order by clicks desc, label
    limit 20
  ),
  clicks as (
    select jsonb_agg(to_jsonb(c) order by c.clicks desc, c.label) as data
    from click_stats c
  ),
  outbound_stats as (
    select lower(substring(target_href from '^https?://(?:www\.)?([^/:?#]+)')) as host,
           count(*) as clicks,
           count(distinct visitor_id) as visitors
    from cur
    where event_type = 'click' and is_outbound and target_href is not null
    group by 1
    order by clicks desc, host
    limit 8
  ),
  outbound as (
    select jsonb_agg(to_jsonb(o) order by o.clicks desc, o.host) as data
    from outbound_stats o
    where o.host is not null
  ),
  fund_views as (
    select lower(substring(path from '^/fund/([0-9a-fA-F-]{36})$')) as fund_id,
           count(*) as views,
           count(distinct visitor_id) as visitors
    from views
    where is_current and p_site = 'vula' and path ~ '^/fund/[0-9a-fA-F-]{36}$'
    group by 1
    order by views desc
    limit 10
  ),
  fund_clicks as (
    select lower(substring(path from '^/fund/([0-9a-fA-F-]{36})$')) as fund_id,
           count(*) filter (where track_id = 'apply') as apply_clicks,
           count(*) filter (where is_outbound) as outbound_clicks
    from cur
    where event_type = 'click' and path ~ '^/fund/[0-9a-fA-F-]{36}$'
    group by 1
  ),
  funds as (
    select jsonb_agg(jsonb_build_object(
             'id', v.fund_id,
             'title', f.title,
             'funder', f.funder,
             'views', v.views,
             'visitors', v.visitors,
             'apply_clicks', coalesce(c.apply_clicks, 0),
             'outbound_clicks', coalesce(c.outbound_clicks, 0)
           ) order by v.views desc) as data
    from fund_views v
    left join fund_clicks c on c.fund_id = v.fund_id
    left join public.funding_opportunities f on f.id::text = v.fund_id
  ),
  landings as (
    select distinct on (session_id) session_id, referrer_host, utm_source, device
    from views
    where is_current
    order by session_id, occurred_at
  ),
  source_stats as (
    select case
             when utm_source is not null then 'campaign'
             when referrer_host is null then 'direct'
             when referrer_host ~* '(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|search\.yahoo\.com|ecosia\.org|search\.brave\.com|yandex\.[a-z.]+|baidu\.com)$' then 'search'
             when referrer_host ~* '(^|\.)(facebook\.com|fb\.com|instagram\.com|t\.co|twitter\.com|x\.com|linkedin\.com|lnkd\.in|tiktok\.com|whatsapp\.com|wa\.me|youtube\.com|reddit\.com|pinterest\.com|threads\.net)$' then 'social'
             else 'referral'
           end as source,
           count(*) as sessions
    from landings
    group by 1
  ),
  sources as (
    select jsonb_agg(to_jsonb(s) order by s.sessions desc) as data from source_stats s
  ),
  referrer_stats as (
    select coalesce(referrer_host, 'utm:' || utm_source) as host, count(*) as sessions
    from landings
    where referrer_host is not null or utm_source is not null
    group by 1
    order by sessions desc, host
    limit 8
  ),
  referrers as (
    select jsonb_agg(to_jsonb(r) order by r.sessions desc, r.host) as data from referrer_stats r
  ),
  device_stats as (
    select device, count(*) as sessions from landings group by device
  ),
  devices as (
    select jsonb_agg(to_jsonb(d) order by d.sessions desc) as data from device_stats d
  ),
  region_stats as (
    select country, region, count(distinct visitor_id) as visitors
    from views
    where is_current and country is not null
    group by country, region
    order by visitors desc, country, region
    limit 8
  ),
  regions as (
    select jsonb_agg(to_jsonb(r) order by r.visitors desc, r.country, r.region) as data from region_stats r
  ),
  recent_rows as (
    select e.occurred_at, e.event_type, e.path, e.target_label as label, e.track_id,
           e.is_outbound as outbound, e.device, e.country, e.region
    from public.analytics_events e
    where e.site = p_site and e.event_type in ('pageview', 'click')
    order by e.occurred_at desc
    limit 15
  ),
  recent as (
    select jsonb_agg(to_jsonb(r) order by r.occurred_at desc) as data from recent_rows r
  ),
  funnel as (
    select jsonb_build_object(
             'landed', count(distinct visitor_id) filter (where event_type = 'pageview' and path = '/'),
             'entered', count(distinct visitor_id) filter (where event_type = 'click' and track_id = 'enter'),
             'rooms', coalesce((
               select jsonb_agg(jsonb_build_object('path', r.path, 'visitors', r.visitors, 'avg_time_ms', r.avg_time_ms) order by r.path)
               from (
                 select path, count(distinct visitor_id) as visitors, round(avg(time_ms)) as avg_time_ms
                 from views
                 where is_current and path like '/rooms/%'
                 group by path
               ) r
             ), '[]'::jsonb),
             'doors', coalesce((
               select jsonb_agg(jsonb_build_object('track_id', d.track_id, 'clicks', d.clicks, 'visitors', d.visitors) order by d.track_id)
               from (
                 select track_id, count(*) as clicks, count(distinct visitor_id) as visitors
                 from cur
                 where event_type = 'click' and track_id like 'door-%'
                 group by track_id
               ) d
             ), '[]'::jsonb),
             'door_visitors', count(distinct visitor_id) filter (where event_type = 'click' and track_id like 'door-%'),
             'vula_sessions', (
               select count(distinct v.session_id)
               from public.analytics_events v
               where v.site = 'vula' and v.event_type = 'pageview'
                 and v.utm_source = 'juststart'
                 and v.occurred_at >= p_from and v.occurred_at < p_to
             )
           ) as data
    from cur
    where p_site = 'juststart'
  ),
  submissions_summary as (
    select jsonb_build_object(
             'pending', (select count(*) from public.submissions where status = 'pending'),
             'current', (select count(*) from public.submissions where submitted_at >= p_from and submitted_at < p_to),
             'previous', (select count(*) from public.submissions where submitted_at >= v_prev_from and submitted_at < p_from),
             'recent', coalesce((
               select jsonb_agg(to_jsonb(s) order by s.submitted_at desc)
               from (
                 select id, title, funder, status, submitted_at
                 from public.submissions
                 order by submitted_at desc nulls last
                 limit 6
               ) s
             ), '[]'::jsonb)
           ) as data
    where p_site = 'vula'
  )
  select jsonb_build_object(
    'site', p_site,
    'from', p_from,
    'to', p_to,
    'summary', (select data from summary),
    'daily', coalesce((select data from daily), '[]'::jsonb),
    'pages', coalesce((select data from pages), '[]'::jsonb),
    'clicks', coalesce((select data from clicks), '[]'::jsonb),
    'outbound', coalesce((select data from outbound), '[]'::jsonb),
    'funds', coalesce((select data from funds), '[]'::jsonb),
    'sources', coalesce((select data from sources), '[]'::jsonb),
    'referrers', coalesce((select data from referrers), '[]'::jsonb),
    'devices', coalesce((select data from devices), '[]'::jsonb),
    'regions', coalesce((select data from regions), '[]'::jsonb),
    'recent', coalesce((select data from recent), '[]'::jsonb),
    'funnel', case when p_site = 'juststart' then (select data from funnel) end,
    'submissions', (select data from submissions_summary)
  )
  into v_result;

  return v_result;
end;
$fn$;

-- Pages that have click data, for the click map's page picker (Vula only: the
-- click map draws over a same-origin preview of the page).
create or replace function public.admin_analytics_clickmap_pages(
  p_from timestamptz,
  p_to timestamptz
)
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $fn$
begin
  if not public.is_admin() then
    raise exception 'admin access required' using errcode = '42501';
  end if;

  return coalesce((
    select jsonb_agg(to_jsonb(p) order by p.views desc, p.path)
    from (
      select e.path,
             f.title,
             count(*) filter (where e.event_type = 'pageview') as views,
             count(*) filter (where e.event_type = 'click') as clicks,
             count(*) filter (where e.event_type = 'click' and e.device = 'desktop') as desktop_clicks,
             count(*) filter (where e.event_type = 'click' and e.device = 'tablet') as tablet_clicks,
             count(*) filter (where e.event_type = 'click' and e.device = 'mobile') as mobile_clicks
      from public.analytics_events e
      left join public.funding_opportunities f
        on e.path ~ '^/fund/[0-9a-fA-F-]{36}$'
       and f.id::text = lower(substring(e.path from '^/fund/([0-9a-fA-F-]{36})$'))
      where e.site = 'vula'
        and e.event_type in ('pageview', 'click')
        and e.occurred_at >= p_from and e.occurred_at < p_to
      group by e.path, f.title
      order by views desc, e.path
      limit 60
    ) p
  ), '[]'::jsonb);
end;
$fn$;

-- Click points for one Vula page (or every page under a prefix such as
-- '/fund/*'), grouped so a busy page stays small to send.
create or replace function public.admin_analytics_clickmap(
  p_path text,
  p_device text,
  p_from timestamptz,
  p_to timestamptz
)
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $fn$
declare
  v_prefix text := case when right(p_path, 2) = '/*' then left(p_path, -1) end;
begin
  if not public.is_admin() then
    raise exception 'admin access required' using errcode = '42501';
  end if;
  if p_device not in ('desktop', 'tablet', 'mobile') then
    raise exception 'unknown device %', p_device using errcode = '22023';
  end if;

  return (
    with matched as (
      select e.*
      from public.analytics_events e
      where e.site = 'vula'
        and e.device = p_device
        and e.occurred_at >= p_from and e.occurred_at < p_to
        and case when v_prefix is null then e.path = p_path else starts_with(e.path, v_prefix) end
    ),
    clicks as (
      select * from matched where event_type = 'click'
    ),
    points as (
      select target_selector as selector,
             round(el_x::numeric, 2) as ex,
             round(el_y::numeric, 2) as ey,
             round(avg(page_x)::numeric, 3) as px,
             round(avg(page_y))::int as py,
             count(*) as n
      from clicks
      where el_x is not null or page_x is not null
      group by target_selector, round(el_x::numeric, 2), round(el_y::numeric, 2)
      order by n desc
      limit 3000
    ),
    targets as (
      select target_selector as selector,
             max(target_label) as label,
             max(target_href) as href,
             max(track_id) as track_id,
             bool_or(coalesce(interactive, false)) as interactive,
             bool_or(coalesce(is_outbound, false)) as outbound,
             count(*) as clicks,
             count(distinct visitor_id) as visitors
      from clicks
      group by target_selector
      order by clicks desc
      limit 25
    ),
    scroll as (
      select count(*) as pageviews_with_scroll,
             count(*) filter (where depth >= 25) as reached_25,
             count(*) filter (where depth >= 50) as reached_50,
             count(*) filter (where depth >= 75) as reached_75,
             count(*) filter (where depth >= 90) as reached_90
      from (
        select pageview_id, max(scroll_depth) as depth
        from matched
        where event_type = 'pageleave' and pageview_id is not null and scroll_depth is not null
        group by pageview_id
      ) d
    )
    select jsonb_build_object(
      'path', p_path,
      'device', p_device,
      'sample_path', (
        select m.path from matched m
        where m.event_type = 'pageview'
        group by m.path
        order by count(*) desc, m.path
        limit 1
      ),
      'views', (select count(*) from matched where event_type = 'pageview'),
      'total_clicks', (select count(*) from clicks),
      'points', coalesce((select jsonb_agg(to_jsonb(p) order by p.n desc) from points p), '[]'::jsonb),
      'targets', coalesce((select jsonb_agg(to_jsonb(t) order by t.clicks desc) from targets t), '[]'::jsonb),
      'scroll', (select to_jsonb(s) from scroll s)
    )
  );
end;
$fn$;

revoke execute on function public.admin_analytics_overview(text, timestamptz, timestamptz) from public, anon;
revoke execute on function public.admin_analytics_clickmap_pages(timestamptz, timestamptz) from public, anon;
revoke execute on function public.admin_analytics_clickmap(text, text, timestamptz, timestamptz) from public, anon;
grant execute on function public.admin_analytics_overview(text, timestamptz, timestamptz) to authenticated;
grant execute on function public.admin_analytics_clickmap_pages(timestamptz, timestamptz) to authenticated;
grant execute on function public.admin_analytics_clickmap(text, text, timestamptz, timestamptz) to authenticated;
