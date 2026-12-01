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

-- Public can read visible reviews
create policy "Public can read visible reviews"
  on public.reviews
  for select
  using (is_hidden = false);

-- Public can insert new reviews
create policy "Public can insert reviews"
  on public.reviews
  for insert
  with check (true);

-- Public can increment helpful_count or admin can moderate (for demo/anon admin moderation)
create policy "Allow updates on reviews"
  on public.reviews
  for update
  using (true)
  with check (true);

create policy "Allow deletes on reviews"
  on public.reviews
  for delete
  using (true);

-- Enable Realtime broadcasts on the reviews table
alter publication supabase_realtime add table public.reviews;
