-- Run this SQL in your Supabase Dashboard -> SQL Editor to enable real-time multi-user reviews

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  occasion_city text not null,
  service_type text not null,
  booking_ref text,
  verified_booking boolean not null default false,
  rating integer not null check (rating >= 1 and rating <= 5),
  headline text not null,
  review_text text not null,
  helpful_count integer not null default 0,
  is_hidden boolean not null default false,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security
alter table public.reviews enable row level security;

-- Public can read visible reviews (authenticated admins can read all including hidden)
drop policy if exists "Public can read visible reviews" on public.reviews;
create policy "Public can read visible reviews"
  on public.reviews
  for select
  to anon
  using (is_hidden = false);

drop policy if exists "Authenticated admin can read all reviews" on public.reviews;
create policy "Authenticated admin can read all reviews"
  on public.reviews
  for select
  to authenticated
  using (true);

-- Public can insert new reviews
drop policy if exists "Public can insert reviews" on public.reviews;
create policy "Public can insert reviews"
  on public.reviews
  for insert
  to anon, authenticated
  with check (true);

-- Strictly authenticated admin users can update or delete reviews
drop policy if exists "Allow updates on reviews" on public.reviews;
drop policy if exists "Authenticated admin can update reviews" on public.reviews;
create policy "Authenticated admin can update reviews"
  on public.reviews
  for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Allow deletes on reviews" on public.reviews;
drop policy if exists "Authenticated admin can delete reviews" on public.reviews;
create policy "Authenticated admin can delete reviews"
  on public.reviews
  for delete
  to authenticated
  using (true);

-- Safe public RPC to increment/decrement helpful_count without opening UPDATE RLS
create or replace function public.increment_review_helpful(p_review_id uuid, p_delta integer default 1)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_new_count integer;
begin
  update public.reviews
  set helpful_count = greatest(0, helpful_count + case when p_delta >= 0 then 1 else -1 end)
  where id = p_review_id and is_hidden = false
  returning helpful_count into v_new_count;
  return coalesce(v_new_count, 0);
end;
$$;

grant execute on function public.increment_review_helpful(uuid, integer) to anon, authenticated;

-- Enable Realtime broadcasts on the reviews table
alter publication supabase_realtime add table public.reviews;
