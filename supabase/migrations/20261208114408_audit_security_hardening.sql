-- Layer 3 Security Hardening Migration
-- 1) Guard recompute_booking_financials against direct non-owner RPC calls while allowing trigger context
-- 2) Revoke EXECUTE from PUBLIC & anon on all privileged admin/staff RPCs (grant only to authenticated & service_role)
-- 3) Ensure search_path = 'public', 'pg_temp' on remaining SECURITY DEFINER RPCs

CREATE OR REPLACE FUNCTION public.recompute_booking_financials(p_booking_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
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
$function$;

ALTER FUNCTION public.get_public_slot_availability(text, text) SET search_path TO 'public', 'pg_temp';
ALTER FUNCTION public.increment_review_helpful(uuid, integer) SET search_path TO 'public', 'pg_temp';

DO $$
DECLARE
  fn_sig text;
  privileged_fns text[] := ARRAY[
    'public.check_session_conflicts(date, time without time zone, time without time zone, integer, uuid, uuid, text)',
    'public.confirm_booking_atomic(text, text)',
    'public.create_saree_items_batch(text, jsonb)',
    'public.transition_booking_status(text, text, text, integer)',
    'public.recompute_booking_financials(uuid)',
    'public.log_whatsapp_link_open(text, text, text)',
    'public.get_analytics_summary(timestamp with time zone, timestamp with time zone)',
    'public.get_system_health()',
    'public.get_artisan_work_queue()',
    'public.get_artist_assigned_sessions()',
    'public.update_saree_item_stage(uuid, text, text, text, uuid, text)',
    'public.update_artist_session_status(uuid, text, jsonb, text)'
  ];
BEGIN
  FOREACH fn_sig IN ARRAY privileged_fns LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon;', fn_sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated, service_role;', fn_sig);
  END LOOP;
END $$;
