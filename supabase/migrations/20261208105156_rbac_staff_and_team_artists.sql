-- Migration 1: 3-Role RBAC (owner, draping_artist, studio_artisan), team_artists, and strict RLS

-- 1. Team Artists (canonical relational table)
create table if not exists public.team_artists (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  role text not null default 'Senior Saree Drapist',
  phone text default '',
  specialties text default 'Bridal Draping, Kanjeevaram Pre-Pleating',
  default_travel_buffer_mins integer not null default 45,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.team_artists enable row level security;

-- Seed default founder & sync any artists from site_settings.content_blocks.team_artists
insert into public.team_artists (name, role, specialties, is_active)
select 'Mrs. Poonguzhali', 'Founder & Lead Bridal Drapist', 'Bridal Muhurtham, Madisar, Kanjeevaram Pre-Pleating', true
where not exists (select 1 from public.team_artists where lower(name) = lower('Mrs. Poonguzhali'));

do $$
declare
  v_blocks jsonb;
  v_item jsonb;
begin
  select content_blocks into v_blocks from public.site_settings where id = 1;
  if v_blocks is not null and jsonb_typeof(v_blocks -> 'team_artists') = 'array' then
    for v_item in select * from jsonb_array_elements(v_blocks -> 'team_artists') loop
      if coalesce(trim(v_item ->> 'name'), '') <> '' then
        insert into public.team_artists (name, role, is_active)
        values (
          trim(v_item ->> 'name'),
          coalesce(nullif(trim(v_item ->> 'role'), ''), 'Saree Drapist'),
          coalesce((v_item ->> 'active')::boolean, true)
        )
        on conflict (name) do update
          set role = excluded.role,
              is_active = excluded.is_active;
      end if;
    end loop;
  end if;
end $$;

-- 2. Staff Accounts (3-Role Studio RBAC)
create table if not exists public.staff_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  email text unique not null,
  display_name text not null default 'Studio Staff',
  role text not null check (role in ('owner', 'draping_artist', 'studio_artisan')),
  artist_id uuid references public.team_artists(id) on delete set null,
  is_active boolean not null default true,
  require_2fa boolean not null default true,
  invited_by uuid references auth.users(id) on delete set null,
  invited_at timestamptz default now(),
  activated_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_staff_accounts_email_lower on public.staff_accounts (lower(email));
create index if not exists idx_staff_accounts_role_active on public.staff_accounts (role, is_active);

alter table public.staff_accounts enable row level security;

-- Seed existing admin_allowlist emails as 'owner'
insert into public.staff_accounts (user_id, email, display_name, role, artist_id, is_active, require_2fa, activated_at)
select
  u.id,
  lower(trim(a.email)),
  coalesce(nullif(trim(a.display_name), ''), 'Studio Owner'),
  'owner',
  (select ta.id from public.team_artists ta where lower(ta.name) like '%poonguzhali%' limit 1),
  true,
  true,
  coalesce(a.created_at, now())
from public.admin_allowlist a
left join auth.users u on lower(u.email) = lower(trim(a.email))
on conflict (email) do update
  set user_id = coalesce(public.staff_accounts.user_id, excluded.user_id),
      role = 'owner',
      is_active = true,
      revoked_at = null;

-- 3. SECURITY DEFINER RBAC Helper Functions
create or replace function public.current_staff_record()
returns setof public.staff_accounts
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select s.*
  from public.staff_accounts s
  where s.is_active = true
    and s.revoked_at is null
    and (
      (auth.uid() is not null and s.user_id = auth.uid())
      or (
        s.user_id is null
        and lower(s.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
        and coalesce(auth.jwt() ->> 'email', '') <> ''
      )
    )
  limit 1;
$$;

create or replace function public.current_staff_role()
returns text
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select r.role from public.current_staff_record() r limit 1;
$$;

create or replace function public.current_staff_id()
returns uuid
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select r.id from public.current_staff_record() r limit 1;
$$;

create or replace function public.current_staff_artist_id()
returns uuid
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select r.artist_id from public.current_staff_record() r limit 1;
$$;

create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(public.current_staff_role() = 'owner', false);
$$;

create or replace function public.is_admin_user()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(public.current_staff_role() in ('owner', 'draping_artist', 'studio_artisan'), false);
$$;

create or replace function public.has_verified_2fa()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    auth.role() = 'authenticated'
    and (
      coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
      or exists (
        select 1
        from public.admin_2fa_sessions s
        where s.user_id = auth.uid()
          and s.session_id::text = coalesce(auth.jwt() ->> 'session_id', '')
          and s.expires_at > now()
          and s.revoked_at is null
          and s.last_activity_at > now() - interval '35 minutes'
      )
    );
$$;

create or replace function public.is_verified_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select auth.role() = 'authenticated' and public.is_admin_user() and public.has_verified_2fa();
$$;

create or replace function public.is_verified_owner()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select auth.role() = 'authenticated' and public.is_owner() and public.has_verified_2fa();
$$;

revoke all on function public.current_staff_record() from public;
revoke all on function public.current_staff_role() from public;
revoke all on function public.current_staff_id() from public;
revoke all on function public.current_staff_artist_id() from public;
revoke all on function public.is_owner() from public;
revoke all on function public.is_admin_user() from public;
revoke all on function public.has_verified_2fa() from public;
revoke all on function public.is_verified_admin() from public;
revoke all on function public.is_verified_owner() from public;

grant execute on function public.current_staff_record() to authenticated;
grant execute on function public.current_staff_role() to authenticated;
grant execute on function public.current_staff_id() to authenticated;
grant execute on function public.current_staff_artist_id() to authenticated;
grant execute on function public.is_owner() to authenticated;
grant execute on function public.is_admin_user() to authenticated;
grant execute on function public.has_verified_2fa() to authenticated;
grant execute on function public.is_verified_admin() to authenticated;
grant execute on function public.is_verified_owner() to authenticated;

-- 4. Strict 3-Role RLS Policies on Core Tables

-- staff_accounts: staff can read own row; owner has full access
drop policy if exists "Staff can read own staff record" on public.staff_accounts;
create policy "Staff can read own staff record"
  on public.staff_accounts for select to authenticated
  using (user_id = auth.uid() or lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')) or public.is_verified_owner());

drop policy if exists "Owner manages staff accounts" on public.staff_accounts;
create policy "Owner manages staff accounts"
  on public.staff_accounts for all to authenticated
  using (public.is_verified_owner())
  with check (public.is_verified_owner());

-- team_artists: verified staff can read; owner manages
drop policy if exists "Admin full access team artists" on public.team_artists;
drop policy if exists "Verified staff read team artists" on public.team_artists;
create policy "Verified staff read team artists"
  on public.team_artists for select to authenticated
  using (public.is_verified_admin());

drop policy if exists "Owner manages team artists" on public.team_artists;
create policy "Owner manages team artists"
  on public.team_artists for all to authenticated
  using (public.is_verified_owner())
  with check (public.is_verified_owner());

-- admin_allowlist: owner only
drop policy if exists "Verified admin reads allowlist" on public.admin_allowlist;
create policy "Verified owner reads allowlist"
  on public.admin_allowlist for select to authenticated
  using (public.is_verified_owner());

-- bookings: STRICT OWNER-ONLY for SELECT/UPDATE/DELETE (zero direct access for artist/artisan)
drop policy if exists "Verified admin reads bookings" on public.bookings;
drop policy if exists "Authenticated admin can read bookings" on public.bookings;
create policy "Verified owner reads bookings"
  on public.bookings for select to authenticated
  using (public.is_verified_owner());

drop policy if exists "Verified admin updates bookings" on public.bookings;
drop policy if exists "Authenticated admin can update bookings" on public.bookings;
create policy "Verified owner updates bookings"
  on public.bookings for update to authenticated
  using (public.is_verified_owner())
  with check (public.is_verified_owner());

drop policy if exists "Verified admin deletes bookings" on public.bookings;
drop policy if exists "Authenticated admin can delete bookings" on public.bookings;
create policy "Verified owner deletes bookings"
  on public.bookings for delete to authenticated
  using (public.is_verified_owner());

drop policy if exists "Public can insert website bookings" on public.bookings;
drop policy if exists "Public can insert bookings" on public.bookings;
create policy "Public can insert website bookings"
  on public.bookings for insert to anon, authenticated
  with check (
    (
      source = 'website'
      and status = 'New'
      and payment_status = 'Unpaid'
      and archived = false
      and length(trim(coalesce(name, ''))) >= 2
      and length(regexp_replace(coalesce(phone, ''), '\D', '', 'g')) >= 8
    )
    or public.is_verified_owner()
  );

-- CMS / Settings / Blocks / Notifications / Reviews: tighten writes to owner only
drop policy if exists "Verified admin manages blocked_dates" on public.blocked_dates;
create policy "Verified owner manages blocked_dates"
  on public.blocked_dates for all to authenticated
  using (public.is_verified_owner())
  with check (public.is_verified_owner());

drop policy if exists "Verified admin manages site_settings" on public.site_settings;
create policy "Verified owner manages site_settings"
  on public.site_settings for all to authenticated
  using (public.is_verified_owner())
  with check (public.is_verified_owner());

drop policy if exists "Verified admin manages gallery items" on public.gallery_items;
drop policy if exists "Admin full access gallery items" on public.gallery_items;
create policy "Verified owner manages gallery items"
  on public.gallery_items for all to authenticated
  using (public.is_verified_owner())
  with check (public.is_verified_owner());

drop policy if exists "Public reads published gallery or admin reads all" on public.gallery_items;
create policy "Public reads published gallery or owner reads all"
  on public.gallery_items for select to anon, authenticated
  using (is_published = true or public.is_verified_owner());

drop policy if exists "Verified admin manages offers" on public.seasonal_offers;
drop policy if exists "Admin full access offers" on public.seasonal_offers;
create policy "Verified owner manages offers"
  on public.seasonal_offers for all to authenticated
  using (public.is_verified_owner())
  with check (public.is_verified_owner());

drop policy if exists "Public reads active offers or admin reads all" on public.seasonal_offers;
create policy "Public reads active offers or owner reads all"
  on public.seasonal_offers for select to anon, authenticated
  using (is_active = true or public.is_verified_owner());

drop policy if exists "faq_items_admin_all" on public.faq_items;
create policy "faq_items_owner_all"
  on public.faq_items for all to authenticated
  using (public.is_verified_owner())
  with check (public.is_verified_owner());

drop policy if exists "Verified admin manages notification logs" on public.notification_logs;
create policy "Verified owner manages notification logs"
  on public.notification_logs for all to authenticated
  using (public.is_verified_owner())
  with check (public.is_verified_owner());

drop policy if exists "Verified admin reads audit logs" on public.admin_audit_logs;
create policy "Verified owner reads audit logs"
  on public.admin_audit_logs for select to authenticated
  using (public.is_verified_owner());

drop policy if exists "Verified admin inserts audit logs" on public.admin_audit_logs;
create policy "Verified staff inserts audit logs"
  on public.admin_audit_logs for insert to authenticated
  with check (public.is_verified_admin());

-- Storage policies tightened to owner
drop policy if exists "Admin upload gallery-media" on storage.objects;
create policy "Owner upload gallery-media"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'gallery-media' and public.is_verified_owner());

drop policy if exists "Admin delete gallery-media" on storage.objects;
create policy "Owner delete gallery-media"
  on storage.objects for delete to authenticated
  using (bucket_id = 'gallery-media' and public.is_verified_owner());
