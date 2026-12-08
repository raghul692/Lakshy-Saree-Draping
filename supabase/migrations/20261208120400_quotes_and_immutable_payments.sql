-- Migration 5: Versioned Quotes & Append-Only Immutable Payment / Refund Ledger (Integer Paise)

create table if not exists public.booking_quotes (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  booking_ref text not null,
  quote_number text not null unique,
  version_no integer not null default 1,
  line_items jsonb not null default '[]'::jsonb,
  subtotal_paise bigint not null default 0 check (subtotal_paise >= 0),
  discount_paise bigint not null default 0 check (discount_paise >= 0),
  travel_fee_paise bigint not null default 0 check (travel_fee_paise >= 0),
  total_payable_paise bigint not null default 0 check (total_payable_paise >= 0),
  advance_requested_paise bigint not null default 0 check (advance_requested_paise >= 0),
  valid_until date null,
  status text not null default 'Draft' check (status in ('Draft', 'Sent', 'Accepted', 'Superseded')),
  pricing_snapshot jsonb not null default '{}'::jsonb,
  notes text not null default '',
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now()
);

create index if not exists idx_booking_quotes_booking on public.booking_quotes (booking_id, version_no desc);

create table if not exists public.booking_payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  booking_ref text not null,
  receipt_number text unique,
  entry_type text not null check (entry_type in ('advance', 'payment', 'refund', 'adjustment')),
  amount_paise bigint not null check (amount_paise > 0),
  currency text not null default 'INR',
  payment_method text not null check (payment_method in ('UPI', 'Cash', 'Bank Transfer', 'Card', 'Adjustment')),
  reference_id text not null default '',
  verification_state text not null default 'verified' check (
    verification_state in ('pending_verification', 'verified', 'rejected')
  ),
  received_at timestamptz not null default now(),
  notes text not null default '',
  recorded_by uuid not null default auth.uid(),
  recorded_by_email text not null default coalesce(auth.jwt() ->> 'email', ''),
  created_at timestamptz not null default now()
);

create index if not exists idx_booking_payments_booking on public.booking_payments (booking_id, created_at desc);

-- Guard against duplicate UTR / transaction reference IDs per booking
create unique index if not exists idx_booking_payments_unique_ref
  on public.booking_payments (booking_ref, reference_id)
  where reference_id is not null and trim(reference_id) <> '';

-- Auto-assign QT-YYYY-XXXX and version_no on quote insert
create or replace function public.assign_quote_metadata()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_yr text := to_char(now() at time zone 'Asia/Kolkata', 'YYYY');
  v_rand integer;
  v_candidate text;
begin
  if coalesce(NEW.booking_ref, '') = '' then
    select ref into NEW.booking_ref from public.bookings where id = NEW.booking_id;
  end if;

  perform pg_advisory_xact_lock(hashtext('quote_ver_' || NEW.booking_id::text));

  if NEW.version_no is null or NEW.version_no <= 1 then
    select coalesce(max(version_no), 0) + 1 into NEW.version_no
    from public.booking_quotes
    where booking_id = NEW.booking_id;
  end if;

  if coalesce(NEW.quote_number, '') = '' then
    loop
      v_rand := 1000 + floor(random() * 8999)::integer;
      v_candidate := 'QT-' || v_yr || '-' || v_rand::text;
      exit when not exists (select 1 from public.booking_quotes where quote_number = v_candidate);
    end loop;
    NEW.quote_number := v_candidate;
  end if;

  if NEW.created_by is null then
    NEW.created_by := coalesce(auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid);
  end if;

  -- Mark earlier non-accepted quotes as Superseded if new quote is Sent/Accepted
  if NEW.status in ('Sent', 'Accepted') then
    update public.booking_quotes
    set status = 'Superseded'
    where booking_id = NEW.booking_id
      and status in ('Draft', 'Sent');
  end if;

  return NEW;
end;
$$;

drop trigger if exists trg_assign_quote_metadata on public.booking_quotes;
create trigger trg_assign_quote_metadata
  before insert on public.booking_quotes
  for each row execute function public.assign_quote_metadata();

-- Auto-assign RCP-YYYY-XXXX on verified payment insert
create or replace function public.assign_payment_receipt_and_guard()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_yr text := to_char(now() at time zone 'Asia/Kolkata', 'YYYY');
  v_rand integer;
  v_candidate text;
begin
  if TG_OP = 'DELETE' then
    raise exception 'booking_payments is append-only; delete is prohibited. Use refund or adjustment entry.';
  end if;

  if TG_OP = 'UPDATE' then
    -- Only verification_state transition from pending_verification -> verified/rejected is permitted
    if OLD.verification_state <> 'pending_verification'
       or NEW.amount_paise <> OLD.amount_paise
       or NEW.entry_type <> OLD.entry_type
       or NEW.payment_method <> OLD.payment_method
       or NEW.booking_id <> OLD.booking_id then
      raise exception 'booking_payments entries are immutable; create a reversal/refund/adjustment record instead.';
    end if;

    if NEW.verification_state = 'verified' and coalesce(NEW.receipt_number, '') = '' then
      loop
        v_rand := 1000 + floor(random() * 8999)::integer;
        v_candidate := 'RCP-' || v_yr || '-' || v_rand::text;
        exit when not exists (select 1 from public.booking_payments where receipt_number = v_candidate);
      end loop;
      NEW.receipt_number := v_candidate;
    end if;

    return NEW;
  end if;

  -- INSERT
  if coalesce(NEW.booking_ref, '') = '' then
    select ref into NEW.booking_ref from public.bookings where id = NEW.booking_id;
  end if;
  if NEW.recorded_by is null then
    NEW.recorded_by := coalesce(auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid);
  end if;
  if coalesce(NEW.recorded_by_email, '') = '' then
    NEW.recorded_by_email := coalesce(auth.jwt() ->> 'email', 'owner');
  end if;

  if NEW.verification_state = 'verified' and coalesce(NEW.receipt_number, '') = '' then
    loop
      v_rand := 1000 + floor(random() * 8999)::integer;
      v_candidate := 'RCP-' || v_yr || '-' || v_rand::text;
      exit when not exists (select 1 from public.booking_payments where receipt_number = v_candidate);
    end loop;
    NEW.receipt_number := v_candidate;
  end if;

  return NEW;
end;
$$;

drop trigger if exists trg_booking_payments_immutable on public.booking_payments;
create trigger trg_booking_payments_immutable
  before insert or update or delete on public.booking_payments
  for each row execute function public.assign_payment_receipt_and_guard();

-- Recompute Booking Financials in Integer Paise: B = A - P + R - C
create or replace function public.recompute_booking_financials(p_booking_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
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

  -- Exact formula: B = A - P + R - C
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

  update public.bookings
  set
    quoted_amount = case when v_quoted_inr > 0 then v_quoted_inr::text else '' end,
    advance_amount = case when v_net_paid_inr > 0 then v_net_paid_inr::text else '' end,
    balance_due = v_balance_inr,
    payment_status = v_next_pay_status,
    updated_at = now()
  where id = p_booking_id;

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

-- Trigger on quotes & payments to keep bookings financial summary synchronized
create or replace function public.trg_sync_ledger_to_booking()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  perform public.recompute_booking_financials(NEW.booking_id);
  return NEW;
end;
$$;

drop trigger if exists trg_quotes_sync_booking on public.booking_quotes;
create trigger trg_quotes_sync_booking
  after insert or update on public.booking_quotes
  for each row execute function public.trg_sync_ledger_to_booking();

drop trigger if exists trg_payments_sync_booking on public.booking_payments;
create trigger trg_payments_sync_booking
  after insert or update on public.booking_payments
  for each row execute function public.trg_sync_ledger_to_booking();

-- Update legacy bookings BEFORE trigger so it respects ledger balances when ledger rows exist
create or replace function public.sync_booking_computed_fields()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_quoted_str text;
  v_adv_str text;
  v_quoted integer := 0;
  v_adv integer := 0;
  v_has_ledger boolean := false;
begin
  if NEW.id is not null then
    select (
      exists(select 1 from public.booking_quotes where booking_id = NEW.id)
      or exists(select 1 from public.booking_payments where booking_id = NEW.id)
    ) into v_has_ledger;
  end if;

  if not coalesce(v_has_ledger, false) then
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

-- RLS: Strictly Owner-Only on quotes and payments
alter table public.booking_quotes enable row level security;
alter table public.booking_payments enable row level security;

drop policy if exists "Owner manages booking quotes" on public.booking_quotes;
create policy "Owner manages booking quotes"
  on public.booking_quotes for all to authenticated
  using (public.is_verified_owner())
  with check (public.is_verified_owner());

drop policy if exists "Owner reads booking payments" on public.booking_payments;
create policy "Owner reads booking payments"
  on public.booking_payments for select to authenticated
  using (public.is_verified_owner());

drop policy if exists "Owner inserts booking payments" on public.booking_payments;
create policy "Owner inserts booking payments"
  on public.booking_payments for insert to authenticated
  with check (public.is_verified_owner());

drop policy if exists "Owner verifies pending booking payments" on public.booking_payments;
create policy "Owner verifies pending booking payments"
  on public.booking_payments for update to authenticated
  using (public.is_verified_owner() and verification_state = 'pending_verification')
  with check (public.is_verified_owner());
