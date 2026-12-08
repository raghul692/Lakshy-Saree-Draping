-- Migration 2: Privacy-Safe First-Party Visitor & Conversion Funnel Analytics (public.site_events)

create table if not exists public.site_events (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  session_hash text not null,
  event_type text not null check (
    event_type in (
      'page_view',
      'service_view',
      'price_estimator_used',
      'bundle_builder_used',
      'booking_started',
      'booking_step_completed',
      'booking_submitted',
      'booking_failed',
      'whatsapp_cta_click',
      'review_submitted',
      'enquiry_submitted'
    )
  ),
  route_path text not null,
  referrer_domain text not null default '',
  device_type text not null check (device_type in ('Mobile', 'Desktop')),
  service_slug text not null default '',
  meta jsonb not null default '{}'::jsonb
);

create index if not exists idx_site_events_created_at on public.site_events (created_at desc);
create index if not exists idx_site_events_type_created on public.site_events (event_type, created_at desc);
create index if not exists idx_site_events_session_created on public.site_events (session_hash, created_at desc);

alter table public.site_events enable row level security;

drop policy if exists "Owner reads site events" on public.site_events;
create policy "Owner reads site events"
  on public.site_events for select to authenticated
  using (public.is_verified_owner());

-- Rate-limited zero-PII public event tracking RPC
create or replace function public.track_public_event(
  p_session_hash text,
  p_event_type text,
  p_route_path text,
  p_referrer_domain text default '',
  p_device_type text default 'Desktop',
  p_service_slug text default '',
  p_meta jsonb default '{}'::jsonb
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_session text := left(regexp_replace(coalesce(p_session_hash, ''), '[^a-zA-Z0-9_-]', '', 'g'), 80);
  v_event text := trim(coalesce(p_event_type, ''));
  v_route text := left(split_part(coalesce(p_route_path, '/'), '?', 1), 160);
  v_ref text := left(lower(regexp_replace(coalesce(p_referrer_domain, ''), '^https?://|/.*$', '', 'g')), 120);
  v_device text := case when coalesce(p_device_type, '') = 'Mobile' then 'Mobile' else 'Desktop' end;
  v_slug text := left(regexp_replace(coalesce(p_service_slug, ''), '[^a-zA-Z0-9_-]', '', 'g'), 80);
  v_recent_count integer := 0;
  v_clean_meta jsonb := '{}'::jsonb;
  v_key text;
  v_val text;
begin
  if length(v_session) < 8 then
    return false;
  end if;

  if v_event not in (
    'page_view', 'service_view', 'price_estimator_used', 'bundle_builder_used',
    'booking_started', 'booking_step_completed', 'booking_submitted',
    'booking_failed', 'whatsapp_cta_click', 'review_submitted', 'enquiry_submitted'
  ) then
    return false;
  end if;

  -- Skip admin paths
  if v_route like '/admin%' then
    return false;
  end if;

  -- Rate limit: max 60 events per session_hash per 10 minutes
  select count(*)::integer into v_recent_count
  from public.site_events
  where session_hash = v_session
    and created_at > now() - interval '10 minutes';

  if v_recent_count >= 60 then
    return false;
  end if;

  -- Whitelist non-PII meta keys only
  if p_meta is not null and jsonb_typeof(p_meta) = 'object' then
    for v_key in select jsonb_object_keys(p_meta) loop
      if v_key in ('step', 'mode', 'saree_count_bucket', 'occasion', 'tier', 'express', 'source', 'cta') then
        v_val := left(coalesce(p_meta ->> v_key, ''), 64);
        -- Reject anything resembling an email or 8+ digit phone
        if v_val !~ '@' and length(regexp_replace(v_val, '\D', '', 'g')) < 8 then
          v_clean_meta := v_clean_meta || jsonb_build_object(v_key, v_val);
        end if;
      end if;
    end loop;
  end if;

  insert into public.site_events (
    session_hash, event_type, route_path, referrer_domain, device_type, service_slug, meta
  )
  values (
    v_session, v_event, coalesce(nullif(v_route, ''), '/'), v_ref, v_device, v_slug, v_clean_meta
  );

  return true;
end;
$$;

revoke all on function public.track_public_event(text, text, text, text, text, text, jsonb) from public;
grant execute on function public.track_public_event(text, text, text, text, text, text, jsonb) to anon, authenticated;

-- Owner-only Analytics Summary RPC
create or replace function public.get_analytics_summary(
  p_start timestamptz default (now() - interval '30 days'),
  p_end timestamptz default now()
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_start timestamptz := coalesce(p_start, now() - interval '30 days');
  v_end timestamptz := coalesce(p_end, now());
  v_total_views integer := 0;
  v_unique_visitors integer := 0;
  v_today_unique integer := 0;
  v_7d_unique integer := 0;
  v_30d_unique integer := 0;
  v_mobile integer := 0;
  v_desktop integer := 0;
  v_funnel_visitors integer := 0;
  v_funnel_service_views integer := 0;
  v_funnel_started integer := 0;
  v_funnel_submitted integer := 0;
  v_funnel_confirmed integer := 0;
  v_top_pages jsonb := '[]'::jsonb;
  v_top_referrers jsonb := '[]'::jsonb;
  v_top_services jsonb := '[]'::jsonb;
begin
  if not public.is_verified_owner() then
    raise exception 'Forbidden: owner access required';
  end if;

  select
    count(*) filter (where event_type = 'page_view')::integer,
    count(distinct session_hash)::integer,
    count(distinct session_hash) filter (where device_type = 'Mobile')::integer,
    count(distinct session_hash) filter (where device_type = 'Desktop')::integer,
    count(distinct session_hash)::integer,
    count(distinct session_hash) filter (where event_type = 'service_view')::integer,
    count(distinct session_hash) filter (where event_type = 'booking_started')::integer,
    count(distinct session_hash) filter (where event_type = 'booking_submitted')::integer
  into
    v_total_views, v_unique_visitors, v_mobile, v_desktop,
    v_funnel_visitors, v_funnel_service_views, v_funnel_started, v_funnel_submitted
  from public.site_events
  where created_at >= v_start and created_at <= v_end;

  select count(distinct session_hash)::integer into v_today_unique
  from public.site_events
  where created_at >= date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata';

  select count(distinct session_hash)::integer into v_7d_unique
  from public.site_events
  where created_at >= now() - interval '7 days';

  select count(distinct session_hash)::integer into v_30d_unique
  from public.site_events
  where created_at >= now() - interval '30 days';

  select count(*)::integer into v_funnel_confirmed
  from public.bookings b
  where coalesce(b.archived, false) = false
    and b.created_at >= v_start
    and b.created_at <= v_end
    and b.status in ('Confirmed', 'Pre-Pleating', 'Ready for Pickup', 'Completed');

  select coalesce(jsonb_agg(t), '[]'::jsonb) into v_top_pages
  from (
    select
      route_path,
      count(*)::integer as views,
      count(distinct session_hash)::integer as unique_visitors
    from public.site_events
    where created_at >= v_start and created_at <= v_end
      and event_type = 'page_view'
    group by route_path
    order by views desc, unique_visitors desc
    limit 10
  ) t;

  select coalesce(jsonb_agg(r), '[]'::jsonb) into v_top_referrers
  from (
    select
      case when referrer_domain = '' then 'Direct / Bookmark' else referrer_domain end as domain,
      count(distinct session_hash)::integer as visitors
    from public.site_events
    where created_at >= v_start and created_at <= v_end
    group by 1
    order by visitors desc
    limit 6
  ) r;

  select coalesce(jsonb_agg(s), '[]'::jsonb) into v_top_services
  from (
    select
      service_slug,
      count(*)::integer as views
    from public.site_events
    where created_at >= v_start and created_at <= v_end
      and event_type = 'service_view'
      and service_slug <> ''
    group by service_slug
    order by views desc
    limit 6
  ) s;

  return jsonb_build_object(
    'range_start', v_start,
    'range_end', v_end,
    'total_page_views', coalesce(v_total_views, 0),
    'unique_visitors', coalesce(v_unique_visitors, 0),
    'today_unique', coalesce(v_today_unique, 0),
    'last_7d_unique', coalesce(v_7d_unique, 0),
    'last_30d_unique', coalesce(v_30d_unique, 0),
    'device_split', jsonb_build_object('Mobile', coalesce(v_mobile, 0), 'Desktop', coalesce(v_desktop, 0)),
    'top_pages', v_top_pages,
    'top_referrers', v_top_referrers,
    'top_services', v_top_services,
    'funnel', jsonb_build_object(
      'visitors', coalesce(v_funnel_visitors, 0),
      'service_views', coalesce(v_funnel_service_views, 0),
      'booking_started', coalesce(v_funnel_started, 0),
      'booking_submitted', coalesce(v_funnel_submitted, 0),
      'confirmed_bookings', coalesce(v_funnel_confirmed, 0)
    ),
    'generated_at', now()
  );
end;
$$;

revoke all on function public.get_analytics_summary(timestamptz, timestamptz) from public;
grant execute on function public.get_analytics_summary(timestamptz, timestamptz) to authenticated;
