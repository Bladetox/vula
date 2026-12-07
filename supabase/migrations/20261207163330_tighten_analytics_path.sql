-- Recorded page paths are shown and framed in the admin click map, and the
-- public key can insert rows directly, so only accept plain pathnames: one
-- leading slash, no backslash, whitespace or control characters ('/\host'
-- and '//host' would point a browser at another site).
alter table public.analytics_events drop constraint analytics_events_path_check;
alter table public.analytics_events add constraint analytics_events_path_check
  check (
    char_length(path) <= 512
    and path ~ '^/([^/\\[:space:][:cntrl:]][^\\[:space:][:cntrl:]]*)?$'
  );
