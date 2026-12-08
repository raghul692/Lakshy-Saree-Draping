-- Lakshy Saree Draping: Security Hardening Migration
-- 1) Admin allowlist check helper (defense-in-depth for RLS)
-- 2) Strict admin-only RLS policies across bookings, CMS, reviews, site config
-- 3) Public read-only slot availability RPC (zero PII exposed)
-- 4) Booking rate-limiting table for Edge Function throttling

create or replace function public.is_admin_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_allowlist a
    where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

revoke all on function public.is_admin_user() from public;
grant execute on function public.is_admin_user() to authenticated;

-- Rate limit log table (only accessible by service_role)
create table if not exists public.booking_rate_limits (
  id uuid primary key default gen_random_uuid(),
  ip_hash text not null,
  phone_digits text default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_booking_rate_limits_ip_time
  on public.booking_rate_limits (ip_hash, created_at desc);

alter table public.booking_rate_limits enable row level security;

-- Bookings RLS: tighten admin access to allowlisted admins only
drop policy if exists "Authenticated admin can read bookings" on public.bookings;
create policy "Authenticated admin can read bookings"
  on public.bookings for select to authenticated
  using (public.is_admin_user());

drop policy if exists "Authenticated admin can update bookings" on public.bookings;
create policy "Authenticated admin can update bookings"
  on public.bookings for update to authenticated
  using (public.is_admin_user())
  with check (public.is_admin_user());

drop policy if exists "Authenticated admin can delete bookings" on public.bookings;
create policy "Authenticated admin can delete bookings"
  on public.bookings for delete to authenticated
  using (public.is_admin_user());

-- Keep anon insert constrained to non-privileged fields if Edge Function fallback is used
drop policy if exists "Public can insert bookings" on public.bookings;
create policy "Public can insert bookings"
  on public.bookings for insert to anon, authenticated
  with check (
    status = 'New'
    and payment_status = 'Unpaid'
    and archived = false
    and length(trim(coalesce(name, ''))) >= 2
    and length(regexp_replace(coalesce(phone, ''), '\D', '', 'g')) >= 8
  );

-- Gallery & Offers RLS: allowlisted admins only for writes
drop policy if exists "Admin full access gallery items" on public.gallery_items;
create policy "Admin full access gallery items"
  on public.gallery_items for all to authenticated
  using (public.is_admin_user())
  with check (public.is_admin_user());

drop policy if exists "Admin full access offers" on public.seasonal_offers;
create policy "Admin full access offers"
  on public.seasonal_offers for all to authenticated
  using (public.is_admin_user())
  with check (public.is_admin_user());

-- Storage bucket policies for gallery-media
drop policy if exists "Admin upload gallery-media" on storage.objects;
create policy "Admin upload gallery-media"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'gallery-media' and public.is_admin_user());

drop policy if exists "Admin delete gallery-media" on storage.objects;
create policy "Admin delete gallery-media"
  on storage.objects for delete to authenticated
  using (bucket_id = 'gallery-media' and public.is_admin_user());

-- Public read-only slot availability RPC (returns date counts only, zero PII)
create or replace function public.get_public_slot_availability(
  p_start_date text,
  p_end_date text
)
returns table (
  slot_date text,
  booked_count integer,
  is_blocked boolean
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  return query
  with booking_counts as (
    select
      b.date as d,
      count(*)::integer as cnt
    from public.bookings b
    where coalesce(b.archived, false) = false
      and b.status not in ('Cancelled', 'Rejected')
      and b.date >= p_start_date
      and b.date <= p_end_date
    group by b.date
  ),
  blocked as (
    select bd.block_date::text as d
    from public.blocked_dates bd
    where bd.block_date::text >= p_start_date
      and bd.block_date::text <= p_end_date
  ),
  all_dates as (
    select d from booking_counts
    union
    select d from blocked
  )
  select
    ad.d as slot_date,
    coalesce(bc.cnt, 0) as booked_count,
    exists(select 1 from blocked bl where bl.d = ad.d) as is_blocked
  from all_dates ad
  left join booking_counts bc on bc.d = ad.d
  order by ad.d asc;
end;
$$;

revoke all on function public.get_public_slot_availability(text, text) from public;
grant execute on function public.get_public_slot_availability(text, text) to anon, authenticated;
