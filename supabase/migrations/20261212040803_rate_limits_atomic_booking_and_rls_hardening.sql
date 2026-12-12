-- Stage 2 Hardening Migration 1:
-- 1) Booking rate limits & webhook inbox idempotency tables + explicit deny-all RLS
-- 2) Lock down direct anon INSERT on public.bookings (forcing Edge Function + atomic RPC)
-- 3) Atomic capacity-locked booking creation RPC (create_booking_atomic)
-- 4) Server-side review insert guard trigger (enforce_review_insert_defaults)
-- 5) Audit log actor binding & immutability trigger
-- 6) Unified active-session 2FA enforcement (has_verified_2fa) even for AAL2
-- 7) Hardened track_booking_status (8+ digit match & archived flag)
-- 8) Owner-only storage bucket policies + MIME/size bounds for gallery-media

-- =============================================================================
-- 1. Rate Limits, OTP Deny-All Policy & Webhook Inbox Deduplication Tables
-- =============================================================================

create table if not exists public.booking_rate_limits (
  id uuid primary key default gen_random_uuid(),
  ip_hash text not null,
  phone_digits text default '',
  action_type text not null default 'booking_submit',
  created_at timestamptz not null default now()
);

alter table public.booking_rate_limits
  add column if not exists action_type text not null default 'booking_submit';

create index if not exists idx_booking_rate_limits_ip_action_time
  on public.booking_rate_limits (ip_hash, action_type, created_at desc);

create index if not exists idx_booking_rate_limits_phone_action_time
  on public.booking_rate_limits (phone_digits, action_type, created_at desc);

alter table public.booking_rate_limits enable row level security;

drop policy if exists "Deny all client access to booking_rate_limits" on public.booking_rate_limits;
create policy "Deny all client access to booking_rate_limits"
  on public.booking_rate_limits for all to anon, authenticated
  using (false)
  with check (false);

alter table public.admin_otp_codes enable row level security;

drop policy if exists "Deny all client access to admin_otp_codes" on public.admin_otp_codes;
create policy "Deny all client access to admin_otp_codes"
  on public.admin_otp_codes for all to anon, authenticated
  using (false)
  with check (false);

create table if not exists public.webhook_inbox_events (
  svix_id text primary key,
  provider text not null default 'resend',
  event_type text not null,
  email_id text default '',
  received_at timestamptz not null default now()
);

create index if not exists idx_webhook_inbox_received_at
  on public.webhook_inbox_events (received_at desc);

alter table public.webhook_inbox_events enable row level security;

drop policy if exists "Deny all client access to webhook_inbox_events" on public.webhook_inbox_events;
create policy "Deny all client access to webhook_inbox_events"
  on public.webhook_inbox_events for all to anon, authenticated
  using (false)
  with check (false);

-- =============================================================================
-- 2. Enforce Active Non-Revoked Session in has_verified_2fa() (Email OTP + TOTP)
-- =============================================================================

create or replace function public.has_verified_2fa()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    coalesce((select auth.role()), '') = 'authenticated'
    and coalesce((select auth.jwt()) ->> 'session_id', '') <> ''
    and exists (
      select 1
      from public.admin_2fa_sessions s
      where s.user_id = (select auth.uid())
        and s.session_id::text = ((select auth.jwt()) ->> 'session_id')
        and s.expires_at > now()
        and s.revoked_at is null
        and s.last_activity_at >= now() - interval '35 minutes'
        and (
          coalesce((select auth.jwt()) ->> 'aal', 'aal1') = 'aal2'
          or s.method in ('email_otp', 'totp')
        )
    );
$$;

-- =============================================================================
-- 3. Lock Down Direct Anonymous INSERT on public.bookings
-- =============================================================================

drop policy if exists "Public can insert website bookings" on public.bookings;
drop policy if exists "Public can insert bookings" on public.bookings;
drop policy if exists "Verified owner inserts bookings" on public.bookings;

create policy "Verified owner inserts bookings"
  on public.bookings for insert to authenticated
  with check (public.is_verified_owner());

revoke insert, update, delete on public.bookings from anon;

-- =============================================================================
-- 4. Atomic Capacity-Locked Booking Creation RPC ("One Slot, One Winner")
-- =============================================================================

create or replace function public.create_booking_atomic(
  p_service text,
  p_service_mode text,
  p_name text,
  p_cc text,
  p_phone text,
  p_email text,
  p_contact_method text,
  p_date date,
  p_time text,
  p_qty_label text,
  p_extra text,
  p_submitted_at text,
  p_details jsonb,
  p_timeline jsonb,
  p_idempotency_key text default null,
  p_ip_hash text default '',
  p_phone_digits text default '',
  p_sessions jsonb default '[]'::jsonb,
  p_saree_items jsonb default '[]'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = 'public', 'pg_temp'
as $$
declare
  v_mode text := lower(trim(coalesce(p_service_mode, 'pre-pleating')));
  v_clean_idem text := nullif(left(trim(coalesce(p_idempotency_key, '')), 120), '');
  v_ip_hash text := left(trim(coalesce(p_ip_hash, '')), 128);
  v_phone_digits text := right(regexp_replace(coalesce(p_phone_digits, ''), '[^0-9]', '', 'g'), 10);
  v_existing record;
  v_paused boolean := false;
  v_daily_max integer := 3;
  v_cap_override integer := null;
  v_max_cap integer := 3;
  v_used integer := 0;
  v_ip_hits integer := 0;
  v_ip_oldest timestamptz;
  v_phone_hits integer := 0;
  v_phone_oldest timestamptz;
  v_retry_secs integer := 60;
  v_window_start timestamptz := now() - interval '15 minutes';
  v_bd record;
  v_lock_date text;
  v_date_str text := to_char(p_date, 'YYYY-MM-DD');
  v_ist_year text := to_char(now() at time zone 'Asia/Kolkata', 'YYYY');
  v_candidate_ref text;
  v_booking_id uuid;
  v_booking_ref text;
  v_submitted_at text := coalesce(nullif(trim(p_submitted_at), ''), to_char(now() at time zone 'Asia/Kolkata', 'DD Mon YYYY, HH12:MI AM'));
  v_sessions jsonb := case when jsonb_typeof(p_sessions) = 'array' then p_sessions else '[]'::jsonb end;
  v_items jsonb := case when jsonb_typeof(p_saree_items) = 'array' then p_saree_items else '[]'::jsonb end;
  v_sess jsonb;
  v_item jsonb;
  v_sess_date date;
  v_sess_used integer := 0;
  v_sess_cap integer := 3;
  v_attempt integer := 0;
  v_clean_time text := trim(coalesce(p_time, ''));
begin
  if v_mode not in ('pre-pleating', 'draping') then
    return jsonb_build_object('ok', false, 'code', 'INVALID_MODE', 'error', 'Unsupported service mode.');
  end if;

  if length(trim(coalesce(p_name, ''))) < 2 or length(regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g')) < 8 then
    return jsonb_build_object('ok', false, 'code', 'INVALID_CONTACT', 'error', 'Valid name and phone number are required.');
  end if;

  if jsonb_array_length(v_items) > 25 then
    return jsonb_build_object('ok', false, 'code', 'ITEM_LIMIT_EXCEEDED', 'error', 'A single online booking accepts at most 25 saree items.');
  end if;

  if jsonb_array_length(v_sessions) > 15 then
    return jsonb_build_object('ok', false, 'code', 'SESSION_LIMIT_EXCEEDED', 'error', 'Too many event sessions in a single booking.');
  end if;

  -- Fast idempotency check prior to locks
  if v_clean_idem is not null then
    select id, ref, submitted_at into v_existing
    from public.bookings
    where idempotency_key = v_clean_idem
    limit 1;
    if found then
      return jsonb_build_object(
        'ok', true,
        'deduplicated', true,
        'id', v_existing.id,
        'ref', v_existing.ref,
        'submitted_at', v_existing.submitted_at
      );
    end if;
  end if;

  -- Check global pause setting
  select coalesce(pause_new_bookings, false), coalesce(daily_max_bookings, 3)
  into v_paused, v_daily_max
  from public.site_settings
  where id = 1;

  if coalesce(v_paused, false) then
    return jsonb_build_object(
      'ok', false,
      'code', 'BOOKINGS_PAUSED',
      'error', 'Studio bookings are temporarily paused. Please contact us via WhatsApp.'
    );
  end if;

  -- Serialize rate limit check + insertion per IP hash
  if v_ip_hash <> '' then
    perform pg_advisory_xact_lock(hashtext('rl_ip_' || v_ip_hash));
    select count(*)::integer, min(created_at)
    into v_ip_hits, v_ip_oldest
    from public.booking_rate_limits
    where ip_hash = v_ip_hash
      and action_type = 'booking_submit'
      and created_at >= v_window_start;

    if v_ip_hits >= 5 then
      v_retry_secs := greatest(1, ceil(extract(epoch from ((coalesce(v_ip_oldest, now()) + interval '15 minutes') - now())))::integer);
      return jsonb_build_object(
        'ok', false,
        'code', 'RATE_LIMITED',
        'retry_after_seconds', v_retry_secs,
        'error', format('Too many requests from your network. Please wait %s seconds before trying again.', v_retry_secs)
      );
    end if;
  end if;

  -- Serialize rate limit check per phone
  if length(v_phone_digits) >= 8 then
    perform pg_advisory_xact_lock(hashtext('rl_ph_' || v_phone_digits));
    select count(*)::integer, min(created_at)
    into v_phone_hits, v_phone_oldest
    from public.booking_rate_limits
    where phone_digits = v_phone_digits
      and action_type = 'booking_submit'
      and created_at >= v_window_start;

    if v_phone_hits >= 3 then
      v_retry_secs := greatest(1, ceil(extract(epoch from ((coalesce(v_phone_oldest, now()) + interval '15 minutes') - now())))::integer);
      return jsonb_build_object(
        'ok', false,
        'code', 'RATE_LIMITED',
        'retry_after_seconds', v_retry_secs,
        'error', format('Multiple recent requests detected for this phone number. Please wait %s seconds.', v_retry_secs)
      );
    end if;
  end if;

  -- Acquire sorted advisory locks across main date + all session dates (deadlock-free)
  for v_lock_date in
    select distinct d from (
      select v_date_str as d
      union all
      select trim(coalesce(elem ->> 'session_date', '')) as d
      from jsonb_array_elements(v_sessions) as elem
      where trim(coalesce(elem ->> 'session_date', '')) ~ '^\d{4}-\d{2}-\d{2}$'
    ) dates
    order by d asc
  loop
    perform pg_advisory_xact_lock(hashtext('booking_date_' || v_lock_date));
  end loop;

  -- Re-check idempotency key after acquiring date lock
  if v_clean_idem is not null then
    select id, ref, submitted_at into v_existing
    from public.bookings
    where idempotency_key = v_clean_idem
    limit 1;
    if found then
      return jsonb_build_object(
        'ok', true,
        'deduplicated', true,
        'id', v_existing.id,
        'ref', v_existing.ref,
        'submitted_at', v_existing.submitted_at
      );
    end if;
  end if;

  -- Re-read settings after lock in case admin paused or changed daily capacity mid-flight
  select coalesce(pause_new_bookings, false), greatest(1, coalesce(daily_max_bookings, 3))
  into v_paused, v_daily_max
  from public.site_settings
  where id = 1;

  if coalesce(v_paused, false) then
    return jsonb_build_object(
      'ok', false,
      'code', 'BOOKINGS_PAUSED',
      'error', 'Studio bookings are temporarily paused. Please contact us via WhatsApp.'
    );
  end if;

  -- Inspect blocked_dates for primary booking date
  v_cap_override := null;
  for v_bd in
    select time_slot, max_capacity, reason
    from public.blocked_dates
    where block_date = p_date
  loop
    if v_bd.max_capacity is not null then
      v_cap_override := least(coalesce(v_cap_override, v_bd.max_capacity), v_bd.max_capacity);
    end if;

    if v_bd.time_slot = 'ALL_DAY' then
      return jsonb_build_object(
        'ok', false,
        'code', 'SLOT_CONFLICT',
        'error', coalesce(nullif(trim(v_bd.reason), ''), format('Selected date (%s) is fully blocked for studio bookings.', v_date_str))
      );
    end if;

    if v_clean_time <> '' and v_bd.time_slot is not null and trim(v_bd.time_slot) <> '' then
      if lower(trim(v_bd.time_slot)) = lower(v_clean_time)
         or position(lower(trim(v_bd.time_slot)) in lower(v_clean_time)) > 0 then
        return jsonb_build_object(
          'ok', false,
          'code', 'SLOT_CONFLICT',
          'error', format('%s on %s is unavailable (%s). Please choose another slot.', v_bd.time_slot, v_date_str, coalesce(nullif(trim(v_bd.reason), ''), 'Blocked'))
        );
      end if;
    end if;
  end loop;

  v_max_cap := greatest(0, coalesce(v_cap_override, v_daily_max));

  select count(*)::integer into v_used
  from public.bookings
  where date = v_date_str
    and coalesce(archived, false) = false
    and status not in ('Cancelled', 'Rejected');

  if v_used >= v_max_cap then
    return jsonb_build_object(
      'ok', false,
      'code', 'SLOT_CONFLICT',
      'error', format('All %s studio slots on %s are currently filled. Please choose an alternate date.', v_max_cap, v_date_str)
    );
  end if;

  -- Validate any extra session dates against ALL_DAY blocks
  for v_sess in select * from jsonb_array_elements(v_sessions) loop
    if coalesce(v_sess ->> 'session_date', '') ~ '^\d{4}-\d{2}-\d{2}$' then
      v_sess_date := (v_sess ->> 'session_date')::date;
      if v_sess_date <> p_date then
        if exists (select 1 from public.blocked_dates where block_date = v_sess_date and time_slot = 'ALL_DAY') then
          return jsonb_build_object(
            'ok', false,
            'code', 'SLOT_CONFLICT',
            'error', format('Additional event date %s is fully blocked for studio bookings.', to_char(v_sess_date, 'YYYY-MM-DD'))
          );
        end if;
        select coalesce(min(max_capacity), v_daily_max) into v_sess_cap
        from public.blocked_dates
        where block_date = v_sess_date and max_capacity is not null;
        select count(*)::integer into v_sess_used
        from public.bookings
        where date = to_char(v_sess_date, 'YYYY-MM-DD')
          and coalesce(archived, false) = false
          and status not in ('Cancelled', 'Rejected');
        if v_sess_used >= greatest(0, coalesce(v_sess_cap, v_daily_max)) then
          return jsonb_build_object(
            'ok', false,
            'code', 'SLOT_CONFLICT',
            'error', format('All studio slots on %s are currently filled.', to_char(v_sess_date, 'YYYY-MM-DD'))
          );
        end if;
      end if;
    end if;
  end loop;

  -- Generate unique ref in IST year
  loop
    v_attempt := v_attempt + 1;
    if v_attempt <= 12 then
      v_candidate_ref := 'LSD-' || v_ist_year || '-' || lpad(((floor(random() * 9000))::integer + 1000)::text, 4, '0');
    else
      v_candidate_ref := 'LSD-' || v_ist_year || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 5));
    end if;
    exit when not exists (select 1 from public.bookings where ref = v_candidate_ref);
    if v_attempt >= 25 then
      return jsonb_build_object('ok', false, 'code', 'REF_GEN_FAILED', 'error', 'Could not allocate booking reference. Please retry.');
    end if;
  end loop;

  -- Atomic parent + child + rate-limit insertion inside subtransaction
  begin
    insert into public.bookings (
      ref, service, service_mode, name, cc, phone, email, contact_method,
      date, time, qty_label, extra, submitted_at, status, payment_status,
      archived, timeline, source, idempotency_key, version, details
    )
    values (
      v_candidate_ref,
      left(trim(p_service), 160),
      v_mode,
      left(trim(p_name), 120),
      left(coalesce(nullif(trim(p_cc), ''), '+91'), 12),
      left(trim(p_phone), 32),
      left(coalesce(trim(p_email), ''), 160),
      left(coalesce(nullif(trim(p_contact_method), ''), 'WhatsApp'), 40),
      v_date_str,
      left(v_clean_time, 80),
      left(coalesce(trim(p_qty_label), ''), 120),
      left(coalesce(trim(p_extra), ''), 500),
      left(v_submitted_at, 80),
      'New',
      'Unpaid',
      false,
      case when jsonb_typeof(p_timeline) = 'array' then p_timeline else '[]'::jsonb end,
      'website',
      v_clean_idem,
      1,
      case when jsonb_typeof(p_details) = 'object' then p_details else '{}'::jsonb end
    )
    returning id, ref, submitted_at into v_booking_id, v_booking_ref, v_submitted_at;

    if v_mode = 'draping' and jsonb_array_length(v_sessions) > 0 then
      for v_sess in select * from jsonb_array_elements(v_sessions) loop
        insert into public.booking_sessions (
          booking_id, booking_ref, session_label, session_date,
          start_time, end_time, muhurtham_time, people_count,
          venue_name, venue_address, prep_notes, session_status
        )
        values (
          v_booking_id,
          v_booking_ref,
          left(coalesce(nullif(trim(v_sess ->> 'session_label'), ''), 'Primary Event Session'), 120),
          coalesce(nullif(trim(v_sess ->> 'session_date'), ''), v_date_str)::date,
          coalesce(nullif(trim(v_sess ->> 'start_time'), ''), '06:00:00')::time,
          coalesce(nullif(trim(v_sess ->> 'end_time'), ''), '09:00:00')::time,
          nullif(trim(coalesce(v_sess ->> 'muhurtham_time', '')), '')::time,
          greatest(1, least(50, coalesce((v_sess ->> 'people_count')::integer, 1))),
          left(coalesce(trim(v_sess ->> 'venue_name'), ''), 160),
          left(coalesce(trim(v_sess ->> 'venue_address'), ''), 400),
          left(coalesce(trim(v_sess ->> 'prep_notes'), ''), 600),
          'Scheduled'
        );
      end loop;
    elsif v_mode <> 'draping' and jsonb_array_length(v_items) > 0 then
      for v_item in select * from jsonb_array_elements(v_items) loop
        insert into public.booking_saree_items (
          booking_id, booking_ref, saree_type, colour_identifier,
          pleat_width, box_folding, is_express, customer_instructions, work_state
        )
        values (
          v_booking_id,
          v_booking_ref,
          left(coalesce(nullif(trim(v_item ->> 'saree_type'), ''), 'Silk Saree'), 120),
          left(coalesce(trim(v_item ->> 'colour_identifier'), ''), 120),
          left(coalesce(trim(v_item ->> 'pleat_width'), ''), 80),
          coalesce((v_item ->> 'box_folding')::boolean, true),
          coalesce((v_item ->> 'is_express')::boolean, false),
          left(coalesce(trim(v_item ->> 'customer_instructions'), ''), 500),
          'Expected'
        );
      end loop;
    end if;

    if v_ip_hash <> '' then
      insert into public.booking_rate_limits (ip_hash, phone_digits, action_type)
      values (v_ip_hash, v_phone_digits, 'booking_submit');
    end if;
  exception
    when unique_violation then
      if v_clean_idem is not null then
        select id, ref, submitted_at into v_existing
        from public.bookings
        where idempotency_key = v_clean_idem
        limit 1;
        if found then
          return jsonb_build_object(
            'ok', true,
            'deduplicated', true,
            'id', v_existing.id,
            'ref', v_existing.ref,
            'submitted_at', v_existing.submitted_at
          );
        end if;
      end if;
      return jsonb_build_object('ok', false, 'code', 'CONFLICT', 'error', 'Booking could not be saved due to a duplicate conflict. Please retry.');
    when others then
      return jsonb_build_object('ok', false, 'code', 'BOOKING_SAVE_FAILED', 'error', 'Unable to save booking details. Please verify your inputs and retry.');
  end;

  return jsonb_build_object(
    'ok', true,
    'deduplicated', false,
    'id', v_booking_id,
    'ref', v_booking_ref,
    'submitted_at', v_submitted_at
  );
end;
$$;

revoke all on function public.create_booking_atomic(
  text, text, text, text, text, text, text, date, text, text, text, text, jsonb, jsonb, text, text, text, jsonb, jsonb
) from public, anon, authenticated;
grant execute on function public.create_booking_atomic(
  text, text, text, text, text, text, text, date, text, text, text, text, jsonb, jsonb, text, text, text, jsonb, jsonb
) to service_role;

-- =============================================================================
-- 5. Server-Side Guard on public.reviews Inserts
-- =============================================================================

create or replace function public.enforce_review_insert_defaults()
returns trigger
language plpgsql
security definer
set search_path = 'public', 'pg_temp'
as $$
declare
  v_ref text := upper(trim(coalesce(NEW.booking_ref, '')));
  v_verified boolean := false;
begin
  if current_user in ('postgres', 'service_role') or public.is_verified_owner() then
    return NEW;
  end if;

  NEW.booking_ref := left(v_ref, 32);
  NEW.helpful_count := 0;
  NEW.moderated_by := '';
  NEW.moderated_at := null;
  NEW.moderation_reason := '';
  NEW.owner_reply := '';
  NEW.is_hidden := false;
  NEW.is_featured := false;
  NEW.status := case when coalesce(NEW.status, 'Approved') in ('Approved', 'Pending') then NEW.status else 'Approved' end;

  if v_ref ~ '^LSD-\d{4}-[A-Z0-9]{4,8}$' then
    select exists (
      select 1
      from public.bookings b
      where upper(b.ref) = v_ref
        and b.status not in ('Cancelled', 'Rejected')
        and (
          position(split_part(lower(trim(coalesce(NEW.name, ''))), ' ', 1) in lower(coalesce(b.name, ''))) > 0
          or position(split_part(lower(trim(coalesce(b.name, ''))), ' ', 1) in lower(coalesce(NEW.name, ''))) > 0
        )
    ) into v_verified;
  end if;

  NEW.verified_booking := coalesce(v_verified, false);
  return NEW;
end;
$$;

drop trigger if exists trg_enforce_review_insert_defaults on public.reviews;
create trigger trg_enforce_review_insert_defaults
  before insert on public.reviews
  for each row execute function public.enforce_review_insert_defaults();

-- =============================================================================
-- 6. Audit Log Actor Verification & Append-Only Immutability
-- =============================================================================

drop policy if exists "Verified staff inserts audit logs" on public.admin_audit_logs;
create policy "Verified staff inserts audit logs"
  on public.admin_audit_logs for insert to authenticated
  with check (
    public.is_verified_admin()
    and actor_id = (select auth.uid())
    and lower(coalesce(actor_email, '')) = lower(coalesce((select auth.jwt()) ->> 'email', ''))
    and coalesce(actor_role, '') = coalesce(public.current_staff_role(), '')
  );

create or replace function public.prevent_audit_log_mutation()
returns trigger
language plpgsql
security definer
set search_path = 'public', 'pg_temp'
as $$
begin
  raise exception 'admin_audit_logs is append-only; updates and deletes are prohibited.';
end;
$$;

drop trigger if exists trg_prevent_audit_log_mutation on public.admin_audit_logs;
create trigger trg_prevent_audit_log_mutation
  before update or delete on public.admin_audit_logs
  for each row execute function public.prevent_audit_log_mutation();

-- =============================================================================
-- 7. Harden track_booking_status (8+ digit phone match + archived flag)
-- =============================================================================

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
  archived boolean,
  saree_items jsonb
)
language plpgsql
stable
security definer
set search_path = 'public', 'pg_temp'
as $$
declare
  v_ref text := upper(trim(coalesce(p_ref, '')));
  v_digits text := right(regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g'), 10);
begin
  if v_ref = '' or length(v_digits) < 8 then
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
    coalesce(b.archived, false) as archived,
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

-- =============================================================================
-- 8. Storage Hardening for gallery-media Bucket (Owner-Only Writes + Image Bounds)
-- =============================================================================

update storage.buckets
set
  file_size_limit = 5242880,
  allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png', 'image/avif']
where id = 'gallery-media';

drop policy if exists "Verified admin inserts gallery-media" on storage.objects;
drop policy if exists "Verified admin updates gallery-media" on storage.objects;
drop policy if exists "Verified admin deletes gallery-media" on storage.objects;
drop policy if exists "Admin upload gallery-media" on storage.objects;
drop policy if exists "Admin delete gallery-media" on storage.objects;
drop policy if exists "Owner upload gallery-media" on storage.objects;
drop policy if exists "Owner update gallery-media" on storage.objects;
drop policy if exists "Owner delete gallery-media" on storage.objects;
drop policy if exists "Public read gallery-media" on storage.objects;

create policy "Public read gallery-media"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'gallery-media');

create policy "Owner upload gallery-media"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'gallery-media' and public.is_verified_owner());

create policy "Owner update gallery-media"
  on storage.objects for update to authenticated
  using (bucket_id = 'gallery-media' and public.is_verified_owner())
  with check (bucket_id = 'gallery-media' and public.is_verified_owner());

create policy "Owner delete gallery-media"
  on storage.objects for delete to authenticated
  using (bucket_id = 'gallery-media' and public.is_verified_owner());
