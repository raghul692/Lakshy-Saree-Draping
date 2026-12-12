-- Migration 6: Outbox Telemetry, Status Transition Graph, Tracker/Pass Updates, Reviews Moderation & CSAT

-- 1. Notification Outbox Upgrade
alter table public.notification_logs
  add column if not exists idempotency_key text,
  add column if not exists provider text not null default 'resend',
  add column if not exists provider_message_id text not null default '',
  add column if not exists attempt_count integer not null default 1,
  add column if not exists max_attempts integer not null default 3,
  add column if not exists next_retry_at timestamptz null,
  add column if not exists delivered_at timestamptz null,
  add column if not exists bounced_at timestamptz null,
  add column if not exists actor_email text not null default '';

create unique index if not exists idx_notification_logs_idempotency
  on public.notification_logs (idempotency_key)
  where idempotency_key is not null and idempotency_key <> '';

create index if not exists idx_notification_logs_provider_msg
  on public.notification_logs (provider_message_id)
  where provider_message_id <> '';

alter table public.notification_logs drop constraint if exists notification_logs_status_check;
alter table public.notification_logs add constraint notification_logs_status_check
  check (status in ('pending', 'queued', 'sent', 'delivered', 'bounced', 'failed', 'skipped', 'whatsapp_link_opened'));

-- WhatsApp Link-Opened Logger RPC (never claims delivered/read)
create or replace function public.log_whatsapp_link_open(
  p_booking_ref text,
  p_template text default 'manual_chat',
  p_recipient_phone text default ''
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_id uuid;
  v_ref text := upper(trim(coalesce(p_booking_ref, '')));
  v_phone text := right(regexp_replace(coalesce(p_recipient_phone, ''), '\D', '', 'g'), 12);
  v_role text := coalesce(public.current_staff_role(), 'owner');
  v_email text := coalesce(auth.jwt() ->> 'email', '');
begin
  if not public.is_verified_admin() then
    raise exception 'Forbidden: verified staff access required';
  end if;

  insert into public.notification_logs (
    event_type,
    booking_ref,
    recipient_email,
    channel,
    provider,
    status,
    is_read,
    actor_email,
    payload
  )
  values (
    coalesce(nullif(trim(p_template), ''), 'whatsapp_link_open'),
    nullif(v_ref, ''),
    case when v_phone <> '' then '+' || v_phone else '' end,
    'whatsapp',
    'wa.me',
    'whatsapp_link_opened',
    true,
    v_email,
    jsonb_build_object('note', 'Staff clicked wa.me link; delivery/read status is unverified', 'role', v_role)
  )
  returning id into v_id;

  insert into public.admin_audit_logs (
    actor_id, actor_email, actor_role, correlation_id, action, target_type, target_id, summary
  )
  values (
    auth.uid(),
    v_email,
    v_role,
    gen_random_uuid()::text,
    'WHATSAPP_LINK_OPENED',
    'booking',
    coalesce(nullif(v_ref, ''), 'manual'),
    format('Opened wa.me chat link for %s (template: %s) — logged as link-opened only', coalesce(nullif(v_ref, ''), 'client'), p_template)
  );

  return v_id;
end;
$$;

revoke all on function public.log_whatsapp_link_open(text, text, text) from public;
grant execute on function public.log_whatsapp_link_open(text, text, text) to authenticated;

-- 2. Controlled Booking Status Transition Graph + Optimistic Version Check
create or replace function public.transition_booking_status(
  p_ref text,
  p_target_status text,
  p_reason text default '',
  p_expected_version integer default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_booking public.bookings%rowtype;
  v_target text := trim(coalesce(p_target_status, ''));
  v_reason text := trim(coalesce(p_reason, ''));
  v_now_label text := to_char(now() at time zone 'Asia/Kolkata', 'YYYY-MM-DD HH12:MI AM');
  v_corr_id text := gen_random_uuid()::text;
  v_allowed boolean := false;
begin
  if not public.is_verified_owner() then
    raise exception 'Forbidden: owner access required';
  end if;

  select * into v_booking
  from public.bookings
  where upper(ref) = upper(trim(p_ref))
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Booking not found');
  end if;

  if p_expected_version is not null and v_booking.version <> p_expected_version then
    return jsonb_build_object(
      'ok', false,
      'stale', true,
      'current_version', v_booking.version,
      'current_status', v_booking.status,
      'error', 'This booking was modified by another session. Refresh to view the latest state.'
    );
  end if;

  if v_target = v_booking.status then
    return jsonb_build_object('ok', true, 'ref', v_booking.ref, 'status', v_booking.status, 'version', v_booking.version);
  end if;

  if v_target not in (
    'New', 'New Request', 'Under Review', 'Contacted', 'Quote Sent', 'Awaiting Advance',
    'Confirmed', 'In Progress', 'Pre-Pleating', 'Ready for Pickup', 'Completed',
    'Cancelled', 'Rejected', 'Reschedule Requested'
  ) then
    return jsonb_build_object('ok', false, 'error', format('Invalid target status: %s', v_target));
  end if;

  if v_target in ('Cancelled', 'Rejected') and v_reason = '' then
    return jsonb_build_object('ok', false, 'error', format('A reason is required when marking a booking %s.', v_target));
  end if;

  -- Explicit transition validation (supports both simplified Kanban & extended states, plus controlled owner reopen)
  if v_booking.status in ('New', 'New Request') then
    v_allowed := v_target in ('Under Review', 'Contacted', 'Quote Sent', 'Awaiting Advance', 'Confirmed', 'Pre-Pleating', 'In Progress', 'Cancelled', 'Rejected', 'Reschedule Requested');
  elsif v_booking.status in ('Under Review', 'Contacted', 'Quote Sent', 'Awaiting Advance', 'Reschedule Requested') then
    v_allowed := v_target in ('Under Review', 'Contacted', 'Quote Sent', 'Awaiting Advance', 'Confirmed', 'Pre-Pleating', 'In Progress', 'Ready for Pickup', 'Cancelled', 'Rejected', 'Reschedule Requested');
  elsif v_booking.status = 'Confirmed' then
    v_allowed := v_target in ('In Progress', 'Pre-Pleating', 'Ready for Pickup', 'Completed', 'Cancelled', 'Reschedule Requested');
  elsif v_booking.status in ('In Progress', 'Pre-Pleating') then
    v_allowed := v_target in ('In Progress', 'Pre-Pleating', 'Ready for Pickup', 'Completed', 'Cancelled', 'Reschedule Requested');
  elsif v_booking.status = 'Ready for Pickup' then
    v_allowed := v_target in ('Completed', 'In Progress', 'Pre-Pleating', 'Cancelled', 'Reschedule Requested');
  elsif v_booking.status in ('Completed', 'Cancelled', 'Rejected') then
    -- Controlled owner reopen requires explicit reason
    v_allowed := (v_reason <> '');
    if not v_allowed then
      return jsonb_build_object('ok', false, 'error', format('Reopening a %s booking requires an explicit audit reason.', v_booking.status));
    end if;
  end if;

  if not v_allowed then
    return jsonb_build_object('ok', false, 'error', format('Transition from "%s" to "%s" is not permitted.', v_booking.status, v_target));
  end if;

  update public.bookings
  set
    status = v_target,
    version = v_booking.version + 1,
    timeline = jsonb_build_array(
      jsonb_build_object(
        'title', 'Status: ' || v_target,
        'desc', case when v_reason <> '' then v_reason else 'Updated by Owner' end,
        'time', v_now_label
      )
    ) || coalesce(v_booking.timeline, '[]'::jsonb),
    updated_at = now()
  where id = v_booking.id;

  insert into public.admin_audit_logs (
    actor_id, actor_email, actor_role, correlation_id, action, target_type, target_id, summary, before_data, after_data
  )
  values (
    auth.uid(),
    coalesce(auth.jwt() ->> 'email', ''),
    'owner',
    v_corr_id,
    'BOOKING_STATUS_TRANSITION',
    'booking',
    v_booking.ref,
    format('%s: %s -> %s%s', v_booking.ref, v_booking.status, v_target, case when v_reason <> '' then ' (' || v_reason || ')' else '' end),
    jsonb_build_object('status', v_booking.status, 'version', v_booking.version),
    jsonb_build_object('status', v_target, 'version', v_booking.version + 1, 'reason', v_reason)
  );

  return jsonb_build_object(
    'ok', true,
    'ref', v_booking.ref,
    'status', v_target,
    'version', v_booking.version + 1,
    'correlation_id', v_corr_id
  );
end;
$$;

revoke all on function public.transition_booking_status(text, text, text, integer) from public;
grant execute on function public.transition_booking_status(text, text, text, integer) to authenticated;

-- 3. Update Public Tracker & Shareable Bridal Pass RPCs (Zero PII, includes saree items & sessions)
drop function if exists public.track_booking_status(text, text);
create function public.track_booking_status(p_ref text, p_phone text)
returns table (
  ref text,
  service text,
  service_mode text,
  requested_date text,
  time_slot text,
  qty_label text,
  status text,
  payment_status text,
  quoted_amount text,
  advance_amount text,
  balance_due integer,
  submitted_at text,
  saree_items jsonb
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_ref text := upper(trim(coalesce(p_ref, '')));
  v_digits text := right(regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g'), 10);
begin
  if v_ref = '' or length(v_digits) < 7 then
    return;
  end if;

  return query
  select
    b.ref,
    b.service,
    b.service_mode,
    b.date as requested_date,
    b.time as time_slot,
    b.qty_label,
    b.status,
    b.payment_status,
    b.quoted_amount,
    b.advance_amount,
    b.balance_due,
    b.submitted_at,
    coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'item_serial', si.item_serial,
          'saree_type', si.saree_type,
          'colour_identifier', si.colour_identifier,
          'work_state', si.work_state,
          'qc_status', si.qc_status,
          'is_express', si.is_express
        ) order by si.item_serial
      )
      from public.booking_saree_items si
      where si.booking_id = b.id
    ), '[]'::jsonb) as saree_items
  from public.bookings b
  where upper(b.ref) = v_ref
    and right(regexp_replace(b.phone, '[^0-9]', '', 'g'), 10) = v_digits
  limit 1;
end;
$$;

revoke all on function public.track_booking_status(text, text) from public;
grant execute on function public.track_booking_status(text, text) to anon, authenticated;

drop function if exists public.get_shareable_booking_pass(text);
create function public.get_shareable_booking_pass(p_ref text)
returns table (
  ref text,
  status text,
  service text,
  service_mode text,
  requested_date text,
  time_slot text,
  qty_label text,
  handover_method text,
  assigned_artist text,
  sessions jsonb
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_ref text := upper(trim(coalesce(p_ref, '')));
begin
  if v_ref = '' then
    return;
  end if;

  return query
  select
    b.ref,
    b.status,
    b.service,
    b.service_mode,
    b.date as requested_date,
    b.time as time_slot,
    b.qty_label,
    coalesce(b.details ->> 'handoverMethod', '') as handover_method,
    coalesce(b.assigned_artist, '') as assigned_artist,
    coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'session_label', bs.session_label,
          'session_date', bs.session_date,
          'start_time', to_char(bs.start_time, 'HH24:MI'),
          'end_time', to_char(bs.end_time, 'HH24:MI'),
          'muhurtham_time', coalesce(to_char(bs.muhurtham_time, 'HH24:MI'), ''),
          'people_count', bs.people_count,
          'venue_name', bs.venue_name,
          'assigned_artist_name', bs.assigned_artist_name,
          'session_status', bs.session_status
        ) order by bs.session_date, bs.start_time
      )
      from public.booking_sessions bs
      where bs.booking_id = b.id and bs.session_status <> 'Cancelled'
    ), '[]'::jsonb) as sessions
  from public.bookings b
  where upper(b.ref) = v_ref
    and coalesce(b.archived, false) = false
    and b.status not in ('Cancelled', 'Rejected')
  limit 1;
end;
$$;

revoke all on function public.get_shareable_booking_pass(text) from public;
grant execute on function public.get_shareable_booking_pass(text) to anon, authenticated;

-- 4. Reviews Moderation States & Reasons
alter table public.reviews
  add column if not exists status text not null default 'Approved' check (status in ('Pending', 'Approved', 'Rejected', 'Hidden')),
  add column if not exists moderation_reason text not null default '',
  add column if not exists moderated_by text not null default '',
  add column if not exists moderated_at timestamptz null;

update public.reviews
set status = case when is_hidden then 'Hidden' else 'Approved' end
where status = 'Approved' and is_hidden = true;

drop policy if exists "Public can read visible reviews" on public.reviews;
create policy "Public can read visible reviews"
  on public.reviews for select to anon, authenticated
  using ((is_hidden = false and status = 'Approved') or public.is_verified_owner());

drop policy if exists "Verified admin updates reviews" on public.reviews;
create policy "Verified owner updates reviews"
  on public.reviews for update to authenticated
  using (public.is_verified_owner())
  with check (public.is_verified_owner());

drop policy if exists "Verified admin deletes reviews" on public.reviews;
create policy "Verified owner deletes reviews"
  on public.reviews for delete to authenticated
  using (public.is_verified_owner());

drop policy if exists "Public can insert reviews" on public.reviews;
create policy "Public can insert reviews"
  on public.reviews for insert to anon, authenticated
  with check (
    (is_hidden = false and is_featured = false and coalesce(owner_reply, '') = '' and status in ('Approved', 'Pending'))
    or public.is_verified_owner()
  );

-- 5. CSAT Persistence Table & RPC
create table if not exists public.booking_csat (
  id uuid primary key default gen_random_uuid(),
  booking_ref text not null default '',
  rating text not null check (rating in ('seamless', 'good', 'polish')),
  note text not null default '',
  source text not null default 'booking_success',
  session_hash text not null default '',
  created_at timestamptz not null default now()
);

alter table public.booking_csat enable row level security;

drop policy if exists "Owner reads booking csat" on public.booking_csat;
create policy "Owner reads booking csat"
  on public.booking_csat for select to authenticated
  using (public.is_verified_owner());

create or replace function public.submit_booking_csat(
  p_booking_ref text default '',
  p_rating text default 'seamless',
  p_note text default '',
  p_source text default 'booking_success',
  p_session_hash text default ''
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_rating text := trim(coalesce(p_rating, ''));
begin
  if v_rating not in ('seamless', 'good', 'polish') then
    return false;
  end if;

  insert into public.booking_csat (booking_ref, rating, note, source, session_hash)
  values (
    upper(left(trim(coalesce(p_booking_ref, '')), 32)),
    v_rating,
    left(trim(coalesce(p_note, '')), 500),
    left(trim(coalesce(p_source, 'booking_success')), 64),
    left(trim(coalesce(p_session_hash, '')), 80)
  );
  return true;
end;
$$;

revoke all on function public.submit_booking_csat(text, text, text, text, text) from public;
grant execute on function public.submit_booking_csat(text, text, text, text, text) to anon, authenticated;

-- 6. Owner System Health & Operational Readiness RPC
create or replace function public.get_system_health()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_bookings integer := 0;
  v_staff_active integer := 0;
  v_failed_outbox integer := 0;
  v_queued_outbox integer := 0;
  v_pending_reviews integer := 0;
  v_csat_total integer := 0;
  v_csat_seamless integer := 0;
  v_last_audit timestamptz;
  v_last_event timestamptz;
begin
  if not public.is_verified_owner() then
    raise exception 'Forbidden: owner access required';
  end if;

  select count(*)::integer into v_bookings from public.bookings;
  select count(*)::integer into v_staff_active from public.staff_accounts where is_active = true and revoked_at is null;
  select count(*)::integer into v_failed_outbox from public.notification_logs where status in ('failed', 'bounced');
  select count(*)::integer into v_queued_outbox from public.notification_logs where status = 'queued';
  select count(*)::integer into v_pending_reviews from public.reviews where status = 'Pending' or (is_hidden = true and status = 'Hidden');
  select count(*)::integer, count(*) filter (where rating = 'seamless')::integer into v_csat_total, v_csat_seamless from public.booking_csat;
  select max(created_at) into v_last_audit from public.admin_audit_logs;
  select max(created_at) into v_last_event from public.site_events;

  return jsonb_build_object(
    'database_ok', true,
    'bookings_count', v_bookings,
    'active_staff_count', v_staff_active,
    'failed_outbox_count', v_failed_outbox,
    'queued_outbox_count', v_queued_outbox,
    'pending_reviews_count', v_pending_reviews,
    'csat_total', v_csat_total,
    'csat_seamless_count', v_csat_seamless,
    'last_audit_at', v_last_audit,
    'last_visitor_event_at', v_last_event,
    'checked_at', now()
  );
end;
$$;

revoke all on function public.get_system_health() from public;
grant execute on function public.get_system_health() to authenticated;
