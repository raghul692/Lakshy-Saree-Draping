-- Stage 2 Polish Migration 3:
-- 1) Fix last auth_rls_initplan on admin_2fa_sessions
-- 2) Split anon vs authenticated policies on gallery_items, seasonal_offers, reviews so anon never needs helper RPC execute
-- 3) Revoke trigger functions from authenticated (in addition to public, anon) and RBAC helper RPCs from anon

drop policy if exists "User can read own 2FA status" on public.admin_2fa_sessions;
create policy "User can read own 2FA status"
  on public.admin_2fa_sessions for select to authenticated
  using (user_id = (select auth.uid()));

-- Split gallery_items SELECT
drop policy if exists "Public reads published gallery or owner reads all" on public.gallery_items;
create policy "Anon reads published gallery"
  on public.gallery_items for select to anon
  using (is_published = true);
create policy "Authenticated reads published gallery or owner reads all"
  on public.gallery_items for select to authenticated
  using (is_published = true or public.is_verified_owner());

-- Split seasonal_offers SELECT
drop policy if exists "Public reads active offers or owner reads all" on public.seasonal_offers;
create policy "Anon reads active offers"
  on public.seasonal_offers for select to anon
  using (is_active = true);
create policy "Authenticated reads active offers or owner reads all"
  on public.seasonal_offers for select to authenticated
  using (is_active = true or public.is_verified_owner());

-- Split reviews SELECT & INSERT
drop policy if exists "Public reads approved reviews or owner reads all" on public.reviews;
create policy "Anon reads approved reviews"
  on public.reviews for select to anon
  using (is_hidden = false and status = 'Approved');
create policy "Authenticated reads approved reviews or owner reads all"
  on public.reviews for select to authenticated
  using ((is_hidden = false and status = 'Approved') or public.is_verified_owner());

drop policy if exists "Public can insert reviews" on public.reviews;
create policy "Anon inserts reviews"
  on public.reviews for insert to anon
  with check (is_hidden = false and is_featured = false and coalesce(owner_reply, '') = '' and status in ('Approved', 'Pending'));
create policy "Authenticated inserts reviews"
  on public.reviews for insert to authenticated
  with check (
    (is_hidden = false and is_featured = false and coalesce(owner_reply, '') = '' and status in ('Approved', 'Pending'))
    or public.is_verified_owner()
  );

-- Revoke trigger functions from public, anon, authenticated (triggers run as owner regardless)
do $$
declare
  v_fn record;
begin
  for v_fn in
    select p.oid::regprocedure as fn_sig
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
        'guard_booking_quotes_immutability'
      )
  loop
    execute format('revoke all on function %s from public, anon, authenticated;', v_fn.fn_sig);
    execute format('grant execute on function %s to service_role;', v_fn.fn_sig);
  end loop;

  -- Revoke RBAC helper RPCs from anon (authenticated + service_role only)
  for v_fn in
    select p.oid::regprocedure as fn_sig
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in (
        'current_staff_record',
        'current_staff_role',
        'current_staff_id',
        'current_staff_artist_id',
        'is_owner',
        'is_admin_user',
        'has_verified_2fa',
        'is_verified_admin',
        'is_verified_owner'
      )
  loop
    execute format('revoke all on function %s from public, anon;', v_fn.fn_sig);
    execute format('grant execute on function %s to authenticated, service_role;', v_fn.fn_sig);
  end loop;
end $$;
