-- Lakshy Saree Draping: Team / Artist Assignment & Conflict Detection

alter table public.bookings
  add column if not exists assigned_artist text not null default '';

create table if not exists public.team_artists (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  role text not null default 'Senior Saree Drapist',
  phone text default '',
  specialties text default 'Bridal Draping, Kanjeevaram Pre-Pleating',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.team_artists enable row level security;

drop policy if exists "Admin full access team artists" on public.team_artists;
create policy "Admin full access team artists"
  on public.team_artists for all to authenticated
  using (public.is_admin_user())
  with check (public.is_admin_user());

-- Seed default founder artist if table is empty
insert into public.team_artists (name, role, specialties, is_active)
select 'Mrs. Poonguzhali', 'Founder & Lead Bridal Drapist', 'Bridal Muhurtham, Madisar, Kanjeevaram Pre-Pleating', true
where not exists (select 1 from public.team_artists);
