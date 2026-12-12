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

alter table public.reviews enable row level security;

create policy "Public can read visible reviews"
  on public.reviews
  for select
  using (is_hidden = false);

create policy "Public can insert reviews"
  on public.reviews
  for insert
  with check (true);

create policy "Allow updates on reviews"
  on public.reviews
  for update
  using (true)
  with check (true);

create policy "Allow deletes on reviews"
  on public.reviews
  for delete
  using (true);

alter publication supabase_realtime add table public.reviews;
