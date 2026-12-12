-- Stage 2 Hardening Migration 2:
-- 1) Sequence-backed receipt/quote numbers + over-refund ceiling & row lock in assign_payment_receipt_and_guard()
-- 2) Quote immutability, status-transition & arithmetic guard on booking_quotes
-- 3) Direct bookings column overwrite protection in sync_booking_computed_fields() + GUC in recompute_booking_financials()
-- 4) Atomic OTP verification RPC (verify_admin_otp_atomic) preventing brute-force TOCTOU races
-- 5) Safe CHECK constraints (NOT VALID + VALIDATE) + missing FK & hot query indexes
-- 6) Advisor fixes (auth_rls_initplan + multiple_permissive_policies cleanup)
-- 7) Tighten function ACLs (trigger functions & verify_booking_ref_exists) + expired security cleanup RPC

-- =============================================================================
-- 1. Sequence-Backed Receipt/Quote Numbers & Payment/Refund Ledger Hardening
-- =============================================================================

create sequence if not exists public.seq_quote_num start 10000;
create sequence if not exists public.seq_receipt_num start 10000;

create or replace function public.assign_quote_metadata()
returns trigger
language plpgsql
security definer
set search_path = 'public', 'pg_temp'
as $$
declare
  v_yr text := to_char(now() at time zone 'Asia/Kolkata', 'YYYY');
  v_expected_total bigint;
  v_candidate text;
begin
  if coalesce(NEW.booking_ref, '') = '' then
    select ref into NEW.booking_ref from public.bookings where id = NEW.booking_id;
  end if;

  if NEW.booking_ref is null or NEW.booking_ref = '' then
    raise exception 'Booking not found for quote entry.';
  end if;

  v_expected_total := greatest(0::bigint, coalesce(NEW.subtotal_paise, 0) - coalesce(NEW.discount_paise, 0) + coalesce(NEW.travel_fee_paise, 0));
  if NEW.total_payable_paise <> v_expected_total then
    NEW.total_payable_paise := v_expected_total;
  end if;

  perform pg_advisory_xact_lock(hashtext('quote_ver_' || NEW.booking_id::text));

  if NEW.version_no is null or NEW.version_no <= 1 then
    select coalesce(max(version_no), 0) + 1 into NEW.version_no
    from public.booking_quotes
    where booking_id = NEW.booking_id;
  end if;

  if coalesce(NEW.quote_number, '') = '' then
    loop
      v_candidate := 'QT-' || v_yr || '-' || lpad(nextval('public.seq_quote_num')::text, 5, '0');
      exit when not exists (select 1 from public.booking_quotes where quote_number = v_candidate);
    end loop;
    NEW.quote_number := v_candidate;
  end if;

  if NEW.created_by is null then
    NEW.created_by := coalesce((select auth.uid()), '00000000-0000-0000-0000-000000000000'::uuid);
  end if;

  if NEW.status in ('Sent', 'Accepted') then
    update public.booking_quotes
    set status = 'Superseded'
    where booking_id = NEW.booking_id
      and status in ('Draft', 'Sent');
  end if;

  return NEW;
end;
$$;

create or replace function public.guard_booking_quotes_immutability()
returns trigger
language plpgsql
security definer
set search_path = 'public', 'pg_temp'
as $$
declare
  v_expected_total bigint;
begin
  if TG_OP = 'DELETE' then
    raise exception 'booking_quotes is versioned and immutable; delete is prohibited. Mark as Superseded instead.';
  end if;

  -- Lock identity & booking association across any update
  if NEW.booking_id <> OLD.booking_id
     or NEW.booking_ref <> OLD.booking_ref
     or NEW.quote_number <> OLD.quote_number
     or NEW.version_no <> OLD.version_no then
    raise exception 'Quote identity fields cannot be modified.';
  end if;

  if OLD.status <> 'Draft' then
    -- Once Sent/Accepted/Superseded, financial values and line items are frozen
    if NEW.line_items IS DISTINCT FROM OLD.line_items
       or NEW.subtotal_paise <> OLD.subtotal_paise
       or NEW.discount_paise <> OLD.discount_paise
       or NEW.travel_fee_paise <> OLD.travel_fee_paise
       or NEW.total_payable_paise <> OLD.total_payable_paise
       or NEW.advance_requested_paise <> OLD.advance_requested_paise
       or NEW.valid_until IS DISTINCT FROM OLD.valid_until then
      raise exception 'Only Draft quotes can modify amounts or line items. Create a new quote version instead.';
    end if;

    if NEW.status <> OLD.status then
      if OLD.status = 'Sent' and NEW.status not in ('Accepted', 'Superseded') then
        raise exception 'Invalid quote transition from Sent to %.', NEW.status;
      elsif OLD.status = 'Accepted' and NEW.status <> 'Superseded' then
        raise exception 'Invalid quote transition from Accepted to %.', NEW.status;
      elsif OLD.status = 'Superseded' and pg_trigger_depth() = 0 then
        raise exception 'Superseded quotes cannot transition back.';
      end if;
    end if;
  else
    v_expected_total := greatest(0::bigint, coalesce(NEW.subtotal_paise, 0) - coalesce(NEW.discount_paise, 0) + coalesce(NEW.travel_fee_paise, 0));
    NEW.total_payable_paise := v_expected_total;
  end if;

  if NEW.status in ('Sent', 'Accepted') and OLD.status IS DISTINCT FROM NEW.status then
    perform pg_advisory_xact_lock(hashtext('quote_ver_' || NEW.booking_id::text));
    if NEW.status = 'Accepted' then
      update public.booking_quotes
      set status = 'Superseded'
      where booking_id = NEW.booking_id
        and id <> NEW.id
        and status in ('Draft', 'Sent', 'Accepted');
    end if;
  end if;

  return NEW;
end;
$$;

drop trigger if exists trg_guard_booking_quotes_immutability on public.booking_quotes;
create trigger trg_guard_booking_quotes_immutability
  before update or delete on public.booking_quotes
  for each row execute function public.guard_booking_quotes_immutability();

create or replace function public.assign_payment_receipt_and_guard()
returns trigger
language plpgsql
security definer
set search_path = 'public', 'pg_temp'
as $$
declare
  v_yr text := to_char(now() at time zone 'Asia/Kolkata', 'YYYY');
  v_candidate text;
  v_booking_ref text;
  v_verified_paid bigint := 0;
  v_existing_refund bigint := 0;
begin
  if TG_OP = 'DELETE' then
    raise exception 'booking_payments is append-only; delete is prohibited. Use refund or adjustment entry.';
  end if;

  -- Serialize all ledger mutations for this booking to eliminate over-refund races
  select ref into v_booking_ref from public.bookings where id = NEW.booking_id for update;
  if not found then
    raise exception 'Booking not found for payment entry.';
  end if;

  if TG_OP = 'UPDATE' then
    if OLD.verification_state <> 'pending_verification'
       or NEW.verification_state not in ('verified', 'rejected')
       or NEW.booking_id <> OLD.booking_id
       or NEW.booking_ref <> OLD.booking_ref
       or NEW.entry_type <> OLD.entry_type
       or NEW.amount_paise <> OLD.amount_paise
       or NEW.currency <> OLD.currency
       or NEW.payment_method <> OLD.payment_method
       or NEW.reference_id <> OLD.reference_id
       or NEW.received_at <> OLD.received_at
       or NEW.recorded_by <> OLD.recorded_by
       or NEW.recorded_by_email <> OLD.recorded_by_email then
      raise exception 'booking_payments entries are immutable; only pending verification state/notes may be finalized.';
    end if;
  else
    if coalesce(NEW.booking_ref, '') = '' then
      NEW.booking_ref := v_booking_ref;
    end if;
    if NEW.recorded_by is null then
      NEW.recorded_by := coalesce((select auth.uid()), '00000000-0000-0000-0000-000000000000'::uuid);
    end if;
    if coalesce(NEW.recorded_by_email, '') = '' then
      NEW.recorded_by_email := coalesce((select auth.jwt()) ->> 'email', 'owner');
    end if;
  end if;

  -- Enforce strict over-refund ceiling against net cumulative verified paid
  if NEW.verification_state = 'verified' and NEW.entry_type = 'refund' then
    select
      coalesce(sum(amount_paise) filter (where verification_state = 'verified' and entry_type in ('advance', 'payment')), 0),
      coalesce(sum(amount_paise) filter (where verification_state = 'verified' and entry_type = 'refund' and id <> NEW.id), 0)
    into v_verified_paid, v_existing_refund
    from public.booking_payments
    where booking_id = NEW.booking_id;

    if (v_existing_refund + NEW.amount_paise) > v_verified_paid then
      raise exception 'OVER_REFUND_NOT_ALLOWED: Cumulative verified refunds (% paise) cannot exceed verified paid total (% paise).',
        (v_existing_refund + NEW.amount_paise), v_verified_paid;
    end if;
  end if;

  if NEW.verification_state = 'verified' and coalesce(NEW.receipt_number, '') = '' then
    loop
      v_candidate := 'RCP-' || v_yr || '-' || lpad(nextval('public.seq_receipt_num')::text, 5, '0');
      exit when not exists (select 1 from public.booking_payments where receipt_number = v_candidate);
    end loop;
    NEW.receipt_number := v_candidate;
  end if;

  return NEW;
end;
$$;

-- Use transaction-local GUC app.recomputing_ledger in recompute_booking_financials + sync_booking_computed_fields
create or replace function public.recompute_booking_financials(p_booking_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = 'public', 'pg_temp'
as $$
declare
  v_booking public.bookings%rowtype;
  v_quote_paise bigint := 0;
  v_has_quotes boolean := false;
  v_has_payments boolean := false;
  v_paid_paise bigint := 0;
  v_refund_paise bigint := 0;
  v_credit_paise bigint := 0;
  v_balance_paise bigint := 0;
  v_quoted_inr integer := 0;
  v_net_paid_inr integer := 0;
  v_balance_inr integer := 0;
  v_next_pay_status text;
begin
  if pg_trigger_depth() = 0
     and current_user not in ('postgres', 'service_role')
     and not public.is_verified_owner() then
    raise exception 'Forbidden: owner access required';
  end if;

  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Booking not found');
  end if;

  select exists(select 1 from public.booking_quotes where booking_id = p_booking_id) into v_has_quotes;
  select exists(select 1 from public.booking_payments where booking_id = p_booking_id) into v_has_payments;

  if v_has_quotes then
    select coalesce(
      (select total_payable_paise from public.booking_quotes where booking_id = p_booking_id and status = 'Accepted' order by version_no desc limit 1),
      (select total_payable_paise from public.booking_quotes where booking_id = p_booking_id and status = 'Sent' order by version_no desc limit 1),
      (select total_payable_paise from public.booking_quotes where booking_id = p_booking_id order by version_no desc limit 1),
      0
    ) into v_quote_paise;
  else
    v_quote_paise := coalesce(nullif(regexp_replace(coalesce(v_booking.quoted_amount, ''), '[^0-9]', '', 'g'), '')::bigint, 0) * 100;
  end if;

  if v_has_payments then
    select
      coalesce(sum(amount_paise) filter (where verification_state = 'verified' and entry_type in ('advance', 'payment')), 0),
      coalesce(sum(amount_paise) filter (where verification_state = 'verified' and entry_type = 'refund'), 0),
      coalesce(sum(amount_paise) filter (where verification_state = 'verified' and entry_type = 'adjustment'), 0)
    into v_paid_paise, v_refund_paise, v_credit_paise
    from public.booking_payments
    where booking_id = p_booking_id;
  else
    v_paid_paise := coalesce(nullif(regexp_replace(coalesce(v_booking.advance_amount, ''), '[^0-9]', '', 'g'), '')::bigint, 0) * 100;
  end if;

  v_balance_paise := greatest(0::bigint, v_quote_paise - v_paid_paise + v_refund_paise - v_credit_paise);

  v_quoted_inr := round(v_quote_paise / 100.0)::integer;
  v_net_paid_inr := greatest(0, round((v_paid_paise - v_refund_paise) / 100.0)::integer);
  v_balance_inr := round(v_balance_paise / 100.0)::integer;

  if v_refund_paise > 0 and v_refund_paise >= v_paid_paise then
    v_next_pay_status := 'Refunded';
  elsif v_quote_paise > 0 and v_balance_paise = 0 and (v_paid_paise + v_credit_paise) > 0 then
    v_next_pay_status := 'Full Paid';
  elsif v_paid_paise > 0 and v_refund_paise < v_paid_paise then
    v_next_pay_status := 'Advance Paid';
  elsif v_quote_paise > 0 then
    v_next_pay_status := 'Awaiting Advance';
  else
    v_next_pay_status := 'Unpaid';
  end if;

  perform set_config('app.recomputing_ledger', 'on', true);
  begin
    update public.bookings
    set
      quoted_amount = case when v_quoted_inr > 0 then v_quoted_inr::text else '' end,
      advance_amount = case when v_net_paid_inr > 0 then v_net_paid_inr::text else '' end,
      balance_due = v_balance_inr,
      payment_status = v_next_pay_status,
      updated_at = now()
    where id = p_booking_id;
  exception
    when others then
      perform set_config('app.recomputing_ledger', 'off', true);
      raise;
  end;
  perform set_config('app.recomputing_ledger', 'off', true);

  return jsonb_build_object(
    'ok', true,
    'payable_paise', v_quote_paise,
    'paid_paise', v_paid_paise,
    'refund_paise', v_refund_paise,
    'adjustment_paise', v_credit_paise,
    'balance_paise', v_balance_paise,
    'payment_status', v_next_pay_status
  );
end;
$$;

create or replace function public.sync_booking_computed_fields()
returns trigger
language plpgsql
security definer
set search_path = 'public', 'pg_temp'
as $$
declare
  v_quoted_str text;
  v_adv_str text;
  v_quoted integer := 0;
  v_adv integer := 0;
  v_has_quotes boolean := false;
  v_has_payments boolean := false;
begin
  if NEW.id is not null then
    select exists(select 1 from public.booking_quotes where booking_id = NEW.id) into v_has_quotes;
    select exists(select 1 from public.booking_payments where booking_id = NEW.id) into v_has_payments;
  end if;

  if (v_has_quotes or v_has_payments)
     and TG_OP = 'UPDATE'
     and coalesce(current_setting('app.recomputing_ledger', true), '') <> 'on' then
    if v_has_quotes then
      NEW.quoted_amount := OLD.quoted_amount;
    end if;
    if v_has_payments then
      NEW.advance_amount := OLD.advance_amount;
    end if;
    NEW.balance_due := OLD.balance_due;
    NEW.payment_status := OLD.payment_status;
  elsif not coalesce(v_has_quotes or v_has_payments, false) then
    v_quoted_str := nullif(regexp_replace(coalesce(NEW.quoted_amount, ''), '[^0-9]', '', 'g'), '');
    v_adv_str := nullif(regexp_replace(coalesce(NEW.advance_amount, ''), '[^0-9]', '', 'g'), '');
    if v_quoted_str is not null and length(v_quoted_str) <= 9 then
      v_quoted := v_quoted_str::integer;
    end if;
    if v_adv_str is not null and length(v_adv_str) <= 9 then
      v_adv := v_adv_str::integer;
    end if;
    NEW.balance_due := greatest(0, v_quoted - v_adv);
  end if;

  NEW.updated_at := now();
  return NEW;
end;
$$;

-- =============================================================================
-- 2. Atomic OTP Verification RPC (Prevent Parallel Brute-Force Race)
-- =============================================================================

create or replace function public.verify_admin_otp_atomic(
  p_user_id uuid,
  p_session_id uuid,
  p_expected_hash text
)
returns jsonb
language plpgsql
security definer
set search_path = 'public', 'pg_temp'
as $$
declare
  v_row public.admin_otp_codes%rowtype;
  v_next_attempts integer := 0;
  v_now timestamptz := now();
begin
  select * into v_row
  from public.admin_otp_codes
  where user_id = p_user_id
    and session_id = p_session_id
    and consumed_at is null
  order by created_at desc
  limit 1
  for update;

  if not found then
    return jsonb_build_object(
      'ok', false,
      'status', 'not_found',
      'error', 'No active OTP challenge found. Request a new code.'
    );
  end if;

  if v_row.locked_until is not null and v_row.locked_until > v_now then
    return jsonb_build_object(
      'ok', false,
      'status', 'locked',
      'attempts_remaining', 0,
      'retry_after_seconds', greatest(1, ceil(extract(epoch from (v_row.locked_until - v_now)))::integer),
      'error', format('Verification temporarily locked. Try again in %s min.', greatest(1, ceil(extract(epoch from (v_row.locked_until - v_now)) / 60.0)::integer))
    );
  end if;

  if coalesce(v_row.attempts, 0) >= 3 then
    update public.admin_otp_codes
    set consumed_at = v_now, locked_until = coalesce(locked_until, v_now + interval '15 minutes')
    where id = v_row.id;
    return jsonb_build_object(
      'ok', false,
      'status', 'locked',
      'attempts_remaining', 0,
      'retry_after_seconds', 900,
      'error', 'Too many failed OTP attempts. Request a new verification code.'
    );
  end if;

  if v_row.expires_at <= v_now then
    update public.admin_otp_codes set consumed_at = v_now where id = v_row.id;
    return jsonb_build_object(
      'ok', false,
      'status', 'expired',
      'error', 'Verification code has expired. Request a new code.'
    );
  end if;

  if v_row.code_hash IS DISTINCT FROM p_expected_hash then
    v_next_attempts := coalesce(v_row.attempts, 0) + 1;
    if v_next_attempts >= 3 then
      update public.admin_otp_codes
      set attempts = v_next_attempts,
          locked_until = v_now + interval '15 minutes',
          consumed_at = v_now
      where id = v_row.id;
      return jsonb_build_object(
        'ok', false,
        'status', 'locked',
        'attempts_remaining', 0,
        'retry_after_seconds', 900,
        'error', 'Maximum attempts reached. Verification locked for 15 minutes.'
      );
    else
      update public.admin_otp_codes
      set attempts = v_next_attempts
      where id = v_row.id;
      return jsonb_build_object(
        'ok', false,
        'status', 'mismatch',
        'attempts_remaining', 3 - v_next_attempts,
        'error', format('Invalid code. %s attempt%s remaining.', 3 - v_next_attempts, case when (3 - v_next_attempts) = 1 then '' else 's' end)
      );
    end if;
  end if;

  update public.admin_otp_codes
  set consumed_at = v_now
  where id = v_row.id;

  return jsonb_build_object(
    'ok', true,
    'status', 'verified',
    'challenge_id', v_row.id
  );
end;
$$;

revoke all on function public.verify_admin_otp_atomic(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.verify_admin_otp_atomic(uuid, uuid, text) to service_role;

-- =============================================================================
-- 3. Safe CHECK Constraints & Missing FK / Hot Query Indexes
-- =============================================================================

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'chk_bookings_status' and conrelid = 'public.bookings'::regclass) then
    alter table public.bookings
      add constraint chk_bookings_status
      check (status in (
        'New', 'New Request', 'Under Review', 'Contacted', 'Quote Sent',
        'Awaiting Advance', 'Confirmed', 'In Progress', 'Pre-Pleating',
        'Ready for Pickup', 'Completed', 'Cancelled', 'Rejected', 'Reschedule Requested'
      )) not valid;
  end if;
  alter table public.bookings validate constraint chk_bookings_status;

  if not exists (select 1 from pg_constraint where conname = 'chk_bookings_service_mode' and conrelid = 'public.bookings'::regclass) then
    alter table public.bookings
      add constraint chk_bookings_service_mode
      check (service_mode in ('pre-pleating', 'draping')) not valid;
  end if;
  alter table public.bookings validate constraint chk_bookings_service_mode;

  if not exists (select 1 from pg_constraint where conname = 'chk_bookings_balance_due_nonneg' and conrelid = 'public.bookings'::regclass) then
    alter table public.bookings
      add constraint chk_bookings_balance_due_nonneg
      check (coalesce(balance_due, 0) >= 0) not valid;
  end if;
  alter table public.bookings validate constraint chk_bookings_balance_due_nonneg;

  if not exists (select 1 from pg_constraint where conname = 'chk_booking_sessions_time_order' and conrelid = 'public.booking_sessions'::regclass) then
    alter table public.booking_sessions
      add constraint chk_booking_sessions_time_order
      check (end_time > start_time) not valid;
  end if;
  begin
    alter table public.booking_sessions validate constraint chk_booking_sessions_time_order;
  exception when check_violation then
    null;
  end;

  if not exists (select 1 from pg_constraint where conname = 'chk_site_settings_nonneg_rates' and conrelid = 'public.site_settings'::regclass) then
    alter table public.site_settings
      add constraint chk_site_settings_nonneg_rates
      check (
        coalesce(pre_pleating_rate, 0) >= 0
        and coalesce(bridal_draping_rate, 0) >= 0
        and coalesce(additional_drape_rate, 0) >= 0
        and coalesce(heavy_zari_addon, 0) >= 0
        and coalesce(madisar_addon, 0) >= 0
        and coalesce(express_pre_pleating_fee, 0) >= 0
        and coalesce(express_draping_fee, 0) >= 0
        and coalesce(discount_tier_5_pct, 0) between 0 and 100
        and coalesce(discount_tier_10_pct, 0) between 0 and 100
        and coalesce(daily_max_bookings, 1) >= 1
      ) not valid;
  end if;
  alter table public.site_settings validate constraint chk_site_settings_nonneg_rates;
end $$;

create index if not exists idx_admin_audit_logs_actor_id on public.admin_audit_logs (actor_id);
create index if not exists idx_booking_saree_items_booking_id on public.booking_saree_items (booking_id);
create index if not exists idx_booking_sessions_artist_id on public.booking_sessions (artist_id);
create index if not exists idx_booking_sessions_booking_id on public.booking_sessions (booking_id);
create index if not exists idx_staff_accounts_artist_id on public.staff_accounts (artist_id);
create index if not exists idx_staff_accounts_invited_by on public.staff_accounts (invited_by);
create index if not exists idx_bookings_date_archived_status on public.bookings (date, archived, status);
create index if not exists idx_notification_logs_status_created on public.notification_logs (status, created_at desc);

-- =============================================================================
-- 4. Advisor Fixes: auth_rls_initplan + Consolidated Non-Overlapping RLS Policies
-- =============================================================================

create or replace function public.current_staff_record()
returns setof public.staff_accounts
language sql
stable
security definer
set search_path = 'public', 'pg_temp'
as $$
  select s.*
  from public.staff_accounts s
  where s.is_active = true
    and s.revoked_at is null
    and (
      ((select auth.uid()) is not null and s.user_id = (select auth.uid()))
      or (
        s.user_id is null
        and lower(s.email) = lower(coalesce((select auth.jwt()) ->> 'email', ''))
        and coalesce((select auth.jwt()) ->> 'email', '') <> ''
      )
    )
  limit 1;
$$;

-- Drop & recreate clean, single-permissive policies on tables flagged by advisors
do $$
declare
  v_pol record;
begin
  for v_pol in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in (
        'staff_accounts', 'team_artists', 'gallery_items', 'seasonal_offers',
        'booking_saree_items', 'booking_sessions', 'reviews',
        'blocked_dates', 'site_settings', 'faq_items'
      )
  loop
    execute format('drop policy if exists %I on %I.%I;', v_pol.policyname, v_pol.schemaname, v_pol.tablename);
  end loop;
end $$;

-- staff_accounts
create policy "Staff or owner reads staff accounts"
  on public.staff_accounts for select to authenticated
  using (
    user_id = (select auth.uid())
    or lower(email) = lower(coalesce((select auth.jwt()) ->> 'email', ''))
    or public.is_verified_owner()
  );
create policy "Owner inserts staff accounts"
  on public.staff_accounts for insert to authenticated
  with check (public.is_verified_owner());
create policy "Owner updates staff accounts"
  on public.staff_accounts for update to authenticated
  using (public.is_verified_owner())
  with check (public.is_verified_owner());
create policy "Owner deletes staff accounts"
  on public.staff_accounts for delete to authenticated
  using (public.is_verified_owner());

-- team_artists
create policy "Verified staff read team artists"
  on public.team_artists for select to authenticated
  using (public.is_verified_admin());
create policy "Owner inserts team artists"
  on public.team_artists for insert to authenticated
  with check (public.is_verified_owner());
create policy "Owner updates team artists"
  on public.team_artists for update to authenticated
  using (public.is_verified_owner())
  with check (public.is_verified_owner());
create policy "Owner deletes team artists"
  on public.team_artists for delete to authenticated
  using (public.is_verified_owner());

-- gallery_items
create policy "Public reads published gallery or owner reads all"
  on public.gallery_items for select to anon, authenticated
  using (is_published = true or public.is_verified_owner());
create policy "Owner inserts gallery items"
  on public.gallery_items for insert to authenticated
  with check (public.is_verified_owner());
create policy "Owner updates gallery items"
  on public.gallery_items for update to authenticated
  using (public.is_verified_owner())
  with check (public.is_verified_owner());
create policy "Owner deletes gallery items"
  on public.gallery_items for delete to authenticated
  using (public.is_verified_owner());

-- seasonal_offers
create policy "Public reads active offers or owner reads all"
  on public.seasonal_offers for select to anon, authenticated
  using (is_active = true or public.is_verified_owner());
create policy "Owner inserts offers"
  on public.seasonal_offers for insert to authenticated
  with check (public.is_verified_owner());
create policy "Owner updates offers"
  on public.seasonal_offers for update to authenticated
  using (public.is_verified_owner())
  with check (public.is_verified_owner());
create policy "Owner deletes offers"
  on public.seasonal_offers for delete to authenticated
  using (public.is_verified_owner());

-- booking_saree_items
create policy "Owner or assigned artisan reads saree items"
  on public.booking_saree_items for select to authenticated
  using (
    public.is_verified_owner()
    or (
      public.has_verified_2fa()
      and public.current_staff_role() = 'studio_artisan'
      and assigned_artisan_id = public.current_staff_id()
    )
  );
create policy "Owner inserts saree items"
  on public.booking_saree_items for insert to authenticated
  with check (public.is_verified_owner());
create policy "Owner updates saree items"
  on public.booking_saree_items for update to authenticated
  using (public.is_verified_owner())
  with check (public.is_verified_owner());
create policy "Owner deletes saree items"
  on public.booking_saree_items for delete to authenticated
  using (public.is_verified_owner());

-- booking_sessions
create policy "Owner or assigned artist reads booking sessions"
  on public.booking_sessions for select to authenticated
  using (
    public.is_verified_owner()
    or (
      public.has_verified_2fa()
      and public.current_staff_role() = 'draping_artist'
      and artist_id = public.current_staff_artist_id()
    )
  );
create policy "Owner inserts booking sessions"
  on public.booking_sessions for insert to authenticated
  with check (public.is_verified_owner());
create policy "Owner updates booking sessions"
  on public.booking_sessions for update to authenticated
  using (public.is_verified_owner())
  with check (public.is_verified_owner());
create policy "Owner deletes booking sessions"
  on public.booking_sessions for delete to authenticated
  using (public.is_verified_owner());

-- reviews
create policy "Public reads approved reviews or owner reads all"
  on public.reviews for select to anon, authenticated
  using ((is_hidden = false and status = 'Approved') or public.is_verified_owner());
create policy "Public can insert reviews"
  on public.reviews for insert to anon, authenticated
  with check (
    (is_hidden = false and is_featured = false and coalesce(owner_reply, '') = '' and status in ('Approved', 'Pending'))
    or public.is_verified_owner()
  );
create policy "Verified owner updates reviews"
  on public.reviews for update to authenticated
  using (public.is_verified_owner())
  with check (public.is_verified_owner());
create policy "Verified owner deletes reviews"
  on public.reviews for delete to authenticated
  using (public.is_verified_owner());

-- blocked_dates
create policy "Public reads blocked_dates"
  on public.blocked_dates for select to anon, authenticated
  using (true);
create policy "Owner inserts blocked_dates"
  on public.blocked_dates for insert to authenticated
  with check (public.is_verified_owner());
create policy "Owner updates blocked_dates"
  on public.blocked_dates for update to authenticated
  using (public.is_verified_owner())
  with check (public.is_verified_owner());
create policy "Owner deletes blocked_dates"
  on public.blocked_dates for delete to authenticated
  using (public.is_verified_owner());

-- site_settings
create policy "Public reads site_settings"
  on public.site_settings for select to anon, authenticated
  using (true);
create policy "Owner inserts site_settings"
  on public.site_settings for insert to authenticated
  with check (public.is_verified_owner());
create policy "Owner updates site_settings"
  on public.site_settings for update to authenticated
  using (public.is_verified_owner())
  with check (public.is_verified_owner());
create policy "Owner deletes site_settings"
  on public.site_settings for delete to authenticated
  using (public.is_verified_owner());

-- faq_items
create policy "Public reads faq_items"
  on public.faq_items for select to anon, authenticated
  using (true);
create policy "Owner inserts faq_items"
  on public.faq_items for insert to authenticated
  with check (public.is_verified_owner());
create policy "Owner updates faq_items"
  on public.faq_items for update to authenticated
  using (public.is_verified_owner())
  with check (public.is_verified_owner());
create policy "Owner deletes faq_items"
  on public.faq_items for delete to authenticated
  using (public.is_verified_owner());

-- =============================================================================
-- 5. Tighten Trigger/Helper Function ACLs & Expired Security Cleanup RPC
-- =============================================================================

create or replace function public.prune_expired_security_records()
returns jsonb
language plpgsql
security definer
set search_path = 'public', 'pg_temp'
as $$
declare
  v_rl integer := 0;
  v_otp integer := 0;
  v_2fa integer := 0;
  v_inbox integer := 0;
begin
  delete from public.booking_rate_limits where created_at < now() - interval '7 days';
  get diagnostics v_rl = row_count;

  delete from public.admin_otp_codes where created_at < now() - interval '7 days';
  get diagnostics v_otp = row_count;

  delete from public.admin_2fa_sessions where expires_at < now() - interval '30 days';
  get diagnostics v_2fa = row_count;

  delete from public.webhook_inbox_events where received_at < now() - interval '30 days';
  get diagnostics v_inbox = row_count;

  return jsonb_build_object(
    'ok', true,
    'pruned_rate_limits', v_rl,
    'pruned_otp_codes', v_otp,
    'pruned_2fa_sessions', v_2fa,
    'pruned_webhook_inbox', v_inbox
  );
end;
$$;

revoke all on function public.prune_expired_security_records() from public, anon, authenticated;
grant execute on function public.prune_expired_security_records() to service_role;

do $$
declare
  v_fn record;
begin
  -- Revoke public/anon execution on trigger helpers and internal security utilities
  for v_fn in
    select p.oid::regprocedure as fn_sig, p.proname
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in (
        'assign_payment_receipt_and_guard',
        'assign_quote_metadata',
        'assign_saree_item_serial',
        'sync_booking_computed_fields',
        'trg_sync_ledger_to_booking',
        'rls_auto_enable',
        'enforce_review_insert_defaults',
        'prevent_audit_log_mutation',
        'guard_booking_quotes_immutability',
        'verify_booking_ref_exists'
      )
  loop
    execute format('revoke all on function %s from public, anon;', v_fn.fn_sig);
    if v_fn.proname = 'verify_booking_ref_exists' then
      execute format('grant execute on function %s to authenticated, service_role;', v_fn.fn_sig);
    else
      execute format('grant execute on function %s to service_role;', v_fn.fn_sig);
    end if;
  end loop;

  -- Ensure minimal public storefront/tracker RPCs keep explicit anon/authenticated execute
  for v_fn in
    select p.oid::regprocedure as fn_sig
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in (
        'get_public_slot_availability',
        'get_public_date_availability',
        'track_booking_status',
        'get_shareable_booking_pass',
        'track_public_event',
        'submit_booking_csat',
        'increment_review_helpful'
      )
  loop
    execute format('revoke all on function %s from public;', v_fn.fn_sig);
    execute format('grant execute on function %s to anon, authenticated;', v_fn.fn_sig);
  end loop;
end $$;
