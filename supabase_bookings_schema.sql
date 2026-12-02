-- Lakshy Saree Draping v2.0: Cloud Bookings, Realtime & Secure Track-Booking RPC

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique,
  service text not null,
  service_mode text not null default 'pre-pleating',
  name text not null,
  cc text not null default '+91',
  phone text not null,
  email text default '',
  contact_method text default 'WhatsApp',
  date text not null,
  time text default '',
  qty_label text default '',
  extra text default '',
  submitted_at text not null,
  status text not null default 'New',
  payment_status text not null default 'Unpaid',
  quoted_amount text default '',
  advance_amount text default '',
  archived boolean not null default false,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.bookings enable row level security;

-- Public customers can submit new bookings
drop policy if exists "Public can insert bookings" on public.bookings;
create policy "Public can insert bookings"
  on public.bookings
  for insert
  to anon, authenticated
  with check (true);

-- Only authenticated admin users can read, update, or delete full booking records
drop policy if exists "Authenticated admin can read bookings" on public.bookings;
create policy "Authenticated admin can read bookings"
  on public.bookings
  for select
  to authenticated
  using (true);

drop policy if exists "Authenticated admin can update bookings" on public.bookings;
create policy "Authenticated admin can update bookings"
  on public.bookings
  for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Authenticated admin can delete bookings" on public.bookings;
create policy "Authenticated admin can delete bookings"
  on public.bookings
  for delete
  to authenticated
  using (true);

-- Enable Realtime broadcasts on bookings
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'bookings'
  ) then
    alter publication supabase_realtime add table public.bookings;
  end if;
end $$;

-- Secure public status lookup RPC (matches ref + last 10 digits of phone, no PII leaked)
create or replace function public.track_booking_status(p_ref text, p_phone text)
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
  submitted_at text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ref text := upper(trim(coalesce(p_ref, '')));
  v_digits text := right(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), 10);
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
    b.submitted_at
  from public.bookings b
  where upper(b.ref) = v_ref
    and right(regexp_replace(b.phone, '\D', '', 'g'), 10) = v_digits
  limit 1;
end;
$$;

grant execute on function public.track_booking_status(text, text) to anon, authenticated;
