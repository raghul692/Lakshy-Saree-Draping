-- Lakshy Saree Draping v2.0: Lightweight CMS (Gallery & Seasonal Offers + Storage)

create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default 'Bridal Draping',
  fabric text not null default 'Kanjeevaram Silk',
  caption text not null default '',
  image_url text not null,
  service_route text not null default '/services/bridal-draping',
  aspect text not null default 'aspect-[4/5]',
  is_published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.gallery_items enable row level security;

drop policy if exists "Public can read published gallery items" on public.gallery_items;
create policy "Public can read published gallery items"
  on public.gallery_items for select to anon using (is_published = true);

drop policy if exists "Admin full access gallery items" on public.gallery_items;
create policy "Admin full access gallery items"
  on public.gallery_items for all to authenticated using (true) with check (true);

create table if not exists public.seasonal_offers (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  badge text not null default 'Muhurtham Special',
  description text not null,
  discount_note text not null default '',
  valid_until text default '',
  cta_route text not null default '/services',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.seasonal_offers enable row level security;

drop policy if exists "Public can read active offers" on public.seasonal_offers;
create policy "Public can read active offers"
  on public.seasonal_offers for select to anon using (is_active = true);

drop policy if exists "Admin full access offers" on public.seasonal_offers;
create policy "Admin full access offers"
  on public.seasonal_offers for all to authenticated using (true) with check (true);

-- Storage bucket for CMS gallery uploads
insert into storage.buckets (id, name, public)
values ('gallery-media', 'gallery-media', true)
on conflict (id) do nothing;

drop policy if exists "Public read gallery-media" on storage.objects;
create policy "Public read gallery-media"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'gallery-media');

drop policy if exists "Admin upload gallery-media" on storage.objects;
create policy "Admin upload gallery-media"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'gallery-media');

drop policy if exists "Admin delete gallery-media" on storage.objects;
create policy "Admin delete gallery-media"
  on storage.objects for delete to authenticated
  using (bucket_id = 'gallery-media');
