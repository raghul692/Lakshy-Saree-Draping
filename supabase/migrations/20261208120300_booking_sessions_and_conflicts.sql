-- Migration 4: Multi-Session Bridal Events, Conflict Engine, Atomic Confirmation & Draping Artist Workspace

-- Ensure optimistic concurrency & idempotency columns exist on bookings
alter table public.bookings
  add column if not exists idempotency_key text,
  add column if not exists version integer not null default 1;

create unique index if not exists idx_bookings_idempotency_key
  on public.bookings (idempotency_key)
  where idempotency_key is not null and idempotency_key <> '';

-- Ensure audit log extensions exist early for RPC logging
alter table public.admin_audit_logs
  add column if not exists actor_role text not null default 'owner',
  add column if not exists correlation_id text not null default '';

create table if not exists public.booking_sessions (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  booking_ref text not null,
  session_label text not null default 'Primary Event Session',
  session_date date not null,
  start_time time not null default '06:00'::time,
  end_time time not null default '09:00'::time,
  muhurtham_time time null,
  people_count integer not null default 1 check (people_count >= 1),
  venue_name text not null default '',
  venue_address text not null default '',
  map_url text not null default '',
  travel_buffer_mins integer not null default 45 check (travel_buffer_mins >= 0 and travel_buffer_mins <= 360),
  artist_id uuid references public.team_artists(id) on delete set null,
  assigned_artist_name text not null default '',
  session_status text not null default 'Scheduled' check (
    session_status in ('Scheduled', 'Confirmed', 'En Route', 'Arrived', 'In Progress', 'Completed', 'Cancelled')
  ),
  draping_checklist jsonb not null default '[
    {"id":"confirm","label":"Customer & venue details verified","done":false},
    {"id":"saree_acc","label":"Saree, blouse, petticoat & pins ready","done":false},
    {"id":"travel","label":"Departure buffer & route checked","done":false},
    {"id":"arrived","label":"Arrived at bridal suite on time","done":false},
    {"id":"drape","label":"Draping completed & pleats balanced","done":false}
  ]'::jsonb,
  prep_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_booking_sessions_booking_ref on public.booking_sessions (booking_ref);
create index if not exists idx_booking_sessions_date_artist on public.booking_sessions (session_date, artist_id);

alter table public.booking_sessions enable row level security;

drop policy if exists "Owner manages booking sessions" on public.booking_sessions;
create policy "Owner manages booking sessions"
  on public.booking_sessions for all to authenticated
  using (public.is_verified_owner())
  with check (public.is_verified_owner());

drop policy if exists "Draping artist reads assigned sessions" on public.booking_sessions;
create policy "Draping artist reads assigned sessions"
  on public.booking_sessions for select to authenticated
  using (
    public.has_verified_2fa()
    and public.current_staff_role() = 'draping_artist'
    and artist_id = public.current_staff_artist_id()
  );

-- Enable realtime for booking_sessions
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'booking_sessions'
  ) then
    alter publication supabase_realtime add table public.booking_sessions;
  end if;
end $$;

-- Conflict Detection Engine RPC
create or replace function public.check_session_conflicts(
  p_session_date date,
  p_start_time time default '06:00'::time,
  p_end_time time default '09:00'::time,
  p_travel_buffer_mins integer default 45,
  p_artist_id uuid default null,
  p_exclude_session_id uuid default null,
  p_exclude_booking_ref text default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_start time := coalesce(p_start_time, '06:00'::time);
  v_end time := coalesce(p_end_time, '09:00'::time);
  v_buf interval := make_interval(mins => greatest(0, coalesce(p_travel_buffer_mins, 45)));
  v_cap_max integer := 3;
  v_cap_override integer := null;
  v_cap_used integer := 0;
  v_all_day_blocked boolean := false;
  v_slot_blocked boolean := false;
  v_block_reasons text[] := array[]::text[];
  v_artist_conflicts jsonb := '[]'::jsonb;
  v_slot_matches boolean := false;
  v_bd record;
begin
  if not public.is_verified_admin() then
    raise exception 'Forbidden: verified staff access required';
  end if;

  if v_end <= v_start then
    v_end := (v_start + interval '2 hours')::time;
  end if;

  select daily_max_bookings into v_cap_max from public.site_settings where id = 1;
  v_cap_max := coalesce(v_cap_max, 3);

  -- Check blocked_dates (ALL_DAY or matching slot window)
  for v_bd in
    select time_slot, max_capacity, reason
    from public.blocked_dates
    where block_date = p_session_date
  loop
    if v_bd.max_capacity is not null then
      v_cap_override := v_bd.max_capacity;
    end if;

    if v_bd.time_slot = 'ALL_DAY' then
      v_all_day_blocked := true;
      v_block_reasons := array_append(v_block_reasons, coalesce(nullif(v_bd.reason, ''), 'Full-day studio block'));
    else
      v_slot_matches := false;
      if v_bd.time_slot ilike '%Morning%' and v_start < '12:00'::time then
        v_slot_matches := true;
      elsif v_bd.time_slot ilike '%Afternoon%' and v_start >= '12:00'::time and v_start < '17:00'::time then
        v_slot_matches := true;
      elsif v_bd.time_slot ilike '%Evening%' and v_start >= '17:00'::time then
        v_slot_matches := true;
      end if;

      if v_slot_matches then
        v_slot_blocked := true;
        v_block_reasons := array_append(v_block_reasons, v_bd.time_slot || ': ' || coalesce(nullif(v_bd.reason, ''), 'Slot blocked'));
      end if;
    end if;
  end loop;

  v_cap_max := coalesce(v_cap_override, v_cap_max);

  -- Count active non-cancelled bookings on target date (excluding current booking if provided)
  select count(*)::integer into v_cap_used
  from public.bookings b
  where coalesce(b.archived, false) = false
    and b.status not in ('Cancelled', 'Rejected')
    and b.date = to_char(p_session_date, 'YYYY-MM-DD')
    and (p_exclude_booking_ref is null or upper(b.ref) <> upper(p_exclude_booking_ref));

  -- Check artist time-window + travel-buffer overlaps across booking_sessions
  if p_artist_id is not null then
    select coalesce(jsonb_agg(c), '[]'::jsonb) into v_artist_conflicts
    from (
      select
        bs.id as session_id,
        bs.booking_ref,
        bs.session_label,
        bs.session_date,
        to_char(bs.start_time, 'HH24:MI') as start_time,
        to_char(bs.end_time, 'HH24:MI') as end_time,
        bs.travel_buffer_mins,
        bs.venue_name,
        bs.assigned_artist_name
      from public.booking_sessions bs
      join public.bookings b on b.id = bs.booking_id
      where bs.artist_id = p_artist_id
        and bs.session_date = p_session_date
        and bs.session_status <> 'Cancelled'
        and coalesce(b.archived, false) = false
        and b.status not in ('Cancelled', 'Rejected')
        and (p_exclude_session_id is null or bs.id <> p_exclude_session_id)
        and (
          (greatest('00:00'::time, (bs.start_time - make_interval(mins => bs.travel_buffer_mins))::time) < least('23:59'::time, (v_end + v_buf)::time))
          and
          (least('23:59'::time, (bs.end_time + make_interval(mins => bs.travel_buffer_mins))::time) > greatest('00:00'::time, (v_start - v_buf)::time))
        )
    ) c;
  end if;

  return jsonb_build_object(
    'session_date', p_session_date,
    'is_blocked', (v_all_day_blocked or v_slot_blocked),
    'all_day_blocked', v_all_day_blocked,
    'slot_blocked', v_slot_blocked,
    'block_reasons', to_jsonb(v_block_reasons),
    'capacity_used', v_cap_used,
    'capacity_max', v_cap_max,
    'capacity_exceeded', (v_cap_used >= v_cap_max),
    'artist_conflicts', v_artist_conflicts,
    'has_conflict', (
      v_all_day_blocked
      or v_slot_blocked
      or (v_cap_used >= v_cap_max)
      or jsonb_array_length(v_artist_conflicts) > 0
    )
  );
end;
$$;

revoke all on function public.check_session_conflicts(date, time, time, integer, uuid, uuid, text) from public;
grant execute on function public.check_session_conflicts(date, time, time, integer, uuid, uuid, text) to authenticated;

-- Atomic Booking Confirmation RPC with pg_advisory_xact_lock
create or replace function public.confirm_booking_atomic(
  p_booking_ref text,
  p_override_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_booking public.bookings%rowtype;
  v_sess record;
  v_conflict jsonb;
  v_conflicts jsonb := '[]'::jsonb;
  v_has_any_conflict boolean := false;
  v_session_count integer := 0;
  v_override text := trim(coalesce(p_override_reason, ''));
  v_now_label text := to_char(now() at time zone 'Asia/Kolkata', 'YYYY-MM-DD HH12:MI AM');
  v_next_timeline jsonb;
  v_corr_id text := gen_random_uuid()::text;
begin
  if not public.is_verified_owner() then
    raise exception 'Forbidden: owner access required to confirm bookings';
  end if;

  select * into v_booking
  from public.bookings
  where upper(ref) = upper(trim(p_booking_ref))
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Booking not found');
  end if;

  -- Acquire transaction-scoped advisory lock on primary booking date
  perform pg_advisory_xact_lock(hashtext('confirm_date_' || coalesce(v_booking.date, 'unscheduled')));

  -- Check each non-cancelled booking_session
  for v_sess in
    select *
    from public.booking_sessions
    where booking_id = v_booking.id
      and session_status <> 'Cancelled'
  loop
    v_session_count := v_session_count + 1;
    perform pg_advisory_xact_lock(hashtext('confirm_date_' || v_sess.session_date::text));
    if v_sess.artist_id is not null then
      perform pg_advisory_xact_lock(hashtext('confirm_artist_' || v_sess.artist_id::text || '_' || v_sess.session_date::text));
    end if;

    v_conflict := public.check_session_conflicts(
      v_sess.session_date,
      v_sess.start_time,
      v_sess.end_time,
      v_sess.travel_buffer_mins,
      v_sess.artist_id,
      v_sess.id,
      v_booking.ref
    );

    if coalesce((v_conflict ->> 'has_conflict')::boolean, false) then
      v_has_any_conflict := true;
      v_conflicts := v_conflicts || jsonb_build_object(
        'session_id', v_sess.id,
        'session_label', v_sess.session_label,
        'report', v_conflict
      );
    end if;
  end loop;

  -- If booking has no booking_sessions rows yet, validate primary booking date capacity & blocks
  if v_session_count = 0 and v_booking.date ~ '^\d{4}-\d{2}-\d{2}$' then
    v_conflict := public.check_session_conflicts(
      v_booking.date::date,
      '06:00'::time,
      '09:00'::time,
      45,
      (select id from public.team_artists where lower(name) = lower(trim(v_booking.assigned_artist)) limit 1),
      null,
      v_booking.ref
    );
    if coalesce((v_conflict ->> 'has_conflict')::boolean, false) then
      v_has_any_conflict := true;
      v_conflicts := v_conflicts || jsonb_build_object(
        'session_label', 'Primary Booking Date',
        'report', v_conflict
      );
    end if;
  end if;

  if v_has_any_conflict and v_override = '' then
    return jsonb_build_object(
      'ok', false,
      'conflict', true,
      'error', 'Schedule, capacity, or artist travel-buffer conflict detected. Provide an explicit override reason to confirm anyway.',
      'conflicts', v_conflicts
    );
  end if;

  v_next_timeline := jsonb_build_array(
    jsonb_build_object(
      'title', 'Confirmed (Atomic Capacity Check)',
      'desc', case
        when v_override <> '' then 'Confirmed with owner override: ' || v_override
        else 'Slot availability & artist travel buffers verified'
      end,
      'time', v_now_label
    )
  ) || coalesce(v_booking.timeline, '[]'::jsonb);

  update public.bookings
  set
    status = 'Confirmed',
    version = v_booking.version + 1,
    timeline = v_next_timeline,
    updated_at = now()
  where id = v_booking.id;

  update public.booking_sessions
  set
    session_status = 'Confirmed',
    updated_at = now()
  where booking_id = v_booking.id
    and session_status = 'Scheduled';

  insert into public.admin_audit_logs (
    actor_id, actor_email, actor_role, correlation_id, action, target_type, target_id, summary, before_data, after_data
  )
  values (
    auth.uid(),
    coalesce(auth.jwt() ->> 'email', ''),
    'owner',
    v_corr_id,
    case when v_override <> '' then 'BOOKING_CONFIRMED_OVERRIDE' else 'BOOKING_CONFIRMED_ATOMIC' end,
    'booking',
    v_booking.ref,
    format('Atomically confirmed %s%s', v_booking.ref, case when v_override <> '' then ' (Override: ' || v_override || ')' else '' end),
    jsonb_build_object('status', v_booking.status, 'version', v_booking.version),
    jsonb_build_object('status', 'Confirmed', 'version', v_booking.version + 1, 'override', v_override)
  );

  return jsonb_build_object(
    'ok', true,
    'ref', v_booking.ref,
    'status', 'Confirmed',
    'version', v_booking.version + 1,
    'conflicts_overridden', v_has_any_conflict,
    'correlation_id', v_corr_id
  );
end;
$$;

revoke all on function public.confirm_booking_atomic(text, text) from public;
grant execute on function public.confirm_booking_atomic(text, text) to authenticated;

-- Draping Artist Workspace RPC (ZERO financial fields, ZERO unassigned bookings, ZERO customer phone/email)
create or replace function public.get_artist_assigned_sessions()
returns table (
  session_id uuid,
  booking_ref text,
  customer_display_name text,
  service text,
  session_label text,
  session_date date,
  start_time text,
  end_time text,
  muhurtham_time text,
  people_count integer,
  venue_name text,
  venue_address text,
  map_url text,
  travel_buffer_mins integer,
  artist_id uuid,
  assigned_artist_name text,
  session_status text,
  draping_checklist jsonb,
  prep_notes text
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_role text := public.current_staff_role();
  v_artist_id uuid := public.current_staff_artist_id();
begin
  if not public.has_verified_2fa() or v_role not in ('owner', 'draping_artist') then
    raise exception 'Forbidden: draping artist or owner access required';
  end if;

  return query
  select
    bs.id as session_id,
    bs.booking_ref,
    split_part(trim(b.name), ' ', 1) as customer_display_name,
    b.service,
    bs.session_label,
    bs.session_date,
    to_char(bs.start_time, 'HH24:MI') as start_time,
    to_char(bs.end_time, 'HH24:MI') as end_time,
    coalesce(to_char(bs.muhurtham_time, 'HH24:MI'), '') as muhurtham_time,
    bs.people_count,
    bs.venue_name,
    bs.venue_address,
    bs.map_url,
    bs.travel_buffer_mins,
    bs.artist_id,
    bs.assigned_artist_name,
    bs.session_status,
    bs.draping_checklist,
    bs.prep_notes
  from public.booking_sessions bs
  join public.bookings b on b.id = bs.booking_id
  where coalesce(b.archived, false) = false
    and b.status not in ('Cancelled', 'Rejected')
    and (
      v_role = 'owner'
      or (v_artist_id is not null and bs.artist_id = v_artist_id)
    )
  order by bs.session_date asc, bs.start_time asc;
end;
$$;

revoke all on function public.get_artist_assigned_sessions() from public;
grant execute on function public.get_artist_assigned_sessions() to authenticated;

-- Draping Artist / Owner Session Status & Checklist Update RPC
create or replace function public.update_artist_session_status(
  p_session_id uuid,
  p_next_status text,
  p_checklist jsonb default null,
  p_prep_notes text default null
)
returns public.booking_sessions
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_role text := public.current_staff_role();
  v_artist_id uuid := public.current_staff_artist_id();
  v_sess public.booking_sessions%rowtype;
  v_updated public.booking_sessions%rowtype;
  v_status text := trim(coalesce(p_next_status, ''));
begin
  if not public.has_verified_2fa() or v_role not in ('owner', 'draping_artist') then
    raise exception 'Forbidden: verified staff access required';
  end if;

  select * into v_sess from public.booking_sessions where id = p_session_id for update;
  if not found then
    raise exception 'Session not found';
  end if;

  if v_role = 'draping_artist' then
    if v_artist_id is null or v_sess.artist_id is distinct from v_artist_id then
      raise exception 'Forbidden: session is not assigned to you';
    end if;
    if v_status not in ('Confirmed', 'En Route', 'Arrived', 'In Progress', 'Completed') then
      raise exception 'Forbidden: invalid artist status transition';
    end if;
  end if;

  update public.booking_sessions
  set
    session_status = case when v_status <> '' then v_status else v_sess.session_status end,
    draping_checklist = coalesce(p_checklist, v_sess.draping_checklist),
    prep_notes = coalesce(p_prep_notes, v_sess.prep_notes),
    updated_at = now()
  where id = p_session_id
  returning * into v_updated;

  insert into public.admin_audit_logs (
    actor_id, actor_email, actor_role, correlation_id, action, target_type, target_id, summary, before_data, after_data
  )
  values (
    auth.uid(),
    coalesce(auth.jwt() ->> 'email', ''),
    coalesce(v_role, 'unknown'),
    gen_random_uuid()::text,
    'SESSION_STATUS_UPDATED',
    'booking_session',
    v_updated.booking_ref || ' · ' || v_updated.session_label,
    format('Session %s (%s) status: %s -> %s', v_updated.session_label, v_updated.booking_ref, v_sess.session_status, v_updated.session_status),
    jsonb_build_object('session_status', v_sess.session_status),
    jsonb_build_object('session_status', v_updated.session_status)
  );

  return v_updated;
end;
$$;

revoke all on function public.update_artist_session_status(uuid, text, jsonb, text) from public;
grant execute on function public.update_artist_session_status(uuid, text, jsonb, text) to authenticated;
