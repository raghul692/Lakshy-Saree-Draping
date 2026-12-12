-- Migration 3: Individual Saree Item Tracking (booking_saree_items) + Studio Artisan Queue RPCs

create table if not exists public.booking_saree_items (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  booking_ref text not null,
  item_serial text not null unique,
  saree_type text not null default 'Silk Saree',
  colour_identifier text not null default '',
  pleat_width text not null default '',
  pallu_style text not null default 'Standard Box Fold',
  box_folding boolean not null default true,
  intake_condition text not null default '',
  customer_instructions text not null default '',
  work_notes text not null default '',
  is_express boolean not null default false,
  assigned_artisan_id uuid references public.staff_accounts(id) on delete set null,
  assigned_artisan_name text not null default '',
  work_state text not null default 'Expected' check (
    work_state in ('Expected', 'Received', 'Assigned', 'In Progress', 'Quality Check', 'Ready for Pickup', 'Handed Over')
  ),
  qc_status text not null default 'Pending' check (qc_status in ('Pending', 'Passed', 'Rework Required')),
  rework_reason text not null default '',
  rework_count integer not null default 0,
  expected_completion_at timestamptz null,
  received_at timestamptz null,
  started_at timestamptz null,
  qc_checked_at timestamptz null,
  handed_over_at timestamptz null,
  handover_recipient text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_booking_saree_items_booking_ref on public.booking_saree_items (booking_ref);
create index if not exists idx_booking_saree_items_artisan on public.booking_saree_items (assigned_artisan_id, work_state);

-- Auto-generate item_serial (LSD-YYYY-XXXX-S01, -S02, ...) on BEFORE INSERT
create or replace function public.assign_saree_item_serial()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_seq integer := 1;
begin
  if NEW.booking_ref is null or NEW.booking_ref = '' then
    select ref into NEW.booking_ref from public.bookings where id = NEW.booking_id;
  end if;

  if coalesce(NEW.item_serial, '') = '' then
    perform pg_advisory_xact_lock(hashtext('saree_serial_' || coalesce(NEW.booking_ref, NEW.booking_id::text)));
    select coalesce(max(
      nullif(regexp_replace(item_serial, '^.*-S([0-9]+)$', '\1'), item_serial)::integer
    ), 0) + 1
    into v_seq
    from public.booking_saree_items
    where booking_id = NEW.booking_id;

    NEW.item_serial := NEW.booking_ref || '-S' || lpad(v_seq::text, 2, '0');
  end if;

  NEW.updated_at := now();
  return NEW;
end;
$$;

drop trigger if exists trg_assign_saree_item_serial on public.booking_saree_items;
create trigger trg_assign_saree_item_serial
  before insert on public.booking_saree_items
  for each row execute function public.assign_saree_item_serial();

alter table public.booking_saree_items enable row level security;

-- Owner full access; studio_artisan SELECT own assigned rows only
drop policy if exists "Owner manages saree items" on public.booking_saree_items;
create policy "Owner manages saree items"
  on public.booking_saree_items for all to authenticated
  using (public.is_verified_owner())
  with check (public.is_verified_owner());

drop policy if exists "Artisan reads own saree items" on public.booking_saree_items;
create policy "Artisan reads own saree items"
  on public.booking_saree_items for select to authenticated
  using (
    public.has_verified_2fa()
    and public.current_staff_role() = 'studio_artisan'
    and assigned_artisan_id = public.current_staff_id()
  );

-- Enable realtime for booking_saree_items
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'booking_saree_items'
  ) then
    alter publication supabase_realtime add table public.booking_saree_items;
  end if;
end $$;

-- Role-scoped Studio Artisan Work Queue RPC (ZERO customer PII or INR amounts)
create or replace function public.get_artisan_work_queue()
returns table (
  id uuid,
  booking_ref text,
  item_serial text,
  saree_type text,
  colour_identifier text,
  pleat_width text,
  pallu_style text,
  box_folding boolean,
  intake_condition text,
  customer_instructions text,
  work_notes text,
  is_express boolean,
  assigned_artisan_id uuid,
  assigned_artisan_name text,
  work_state text,
  qc_status text,
  rework_reason text,
  rework_count integer,
  expected_completion_at timestamptz,
  started_at timestamptz,
  qc_checked_at timestamptz,
  ready_date text,
  handover_method text
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_role text := public.current_staff_role();
  v_staff_id uuid := public.current_staff_id();
begin
  if not public.has_verified_2fa() or v_role not in ('owner', 'studio_artisan') then
    raise exception 'Forbidden: studio artisan or owner access required';
  end if;

  return query
  select
    si.id,
    si.booking_ref,
    si.item_serial,
    si.saree_type,
    si.colour_identifier,
    si.pleat_width,
    si.pallu_style,
    si.box_folding,
    si.intake_condition,
    si.customer_instructions,
    si.work_notes,
    si.is_express,
    si.assigned_artisan_id,
    si.assigned_artisan_name,
    si.work_state,
    si.qc_status,
    si.rework_reason,
    si.rework_count,
    si.expected_completion_at,
    si.started_at,
    si.qc_checked_at,
    b.date as ready_date,
    coalesce(b.details ->> 'handoverMethod', '') as handover_method
  from public.booking_saree_items si
  join public.bookings b on b.id = si.booking_id
  where coalesce(b.archived, false) = false
    and b.status not in ('Cancelled', 'Rejected')
    and (
      v_role = 'owner'
      or si.assigned_artisan_id = v_staff_id
    )
  order by si.is_express desc, b.date asc, si.item_serial asc;
end;
$$;

revoke all on function public.get_artisan_work_queue() from public;
grant execute on function public.get_artisan_work_queue() to authenticated;

-- Owner-only batch saree intake RPC
create or replace function public.create_saree_items_batch(
  p_booking_ref text,
  p_items jsonb
)
returns setof public.booking_saree_items
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_booking public.bookings%rowtype;
  v_item jsonb;
  v_inserted public.booking_saree_items%rowtype;
  v_artisan_name text := '';
  v_artisan_id uuid;
begin
  if not public.is_verified_owner() then
    raise exception 'Forbidden: owner access required';
  end if;

  select * into v_booking from public.bookings where upper(ref) = upper(trim(p_booking_ref)) limit 1;
  if not found then
    raise exception 'Booking not found: %', p_booking_ref;
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'p_items must be a JSON array';
  end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_artisan_id := nullif(trim(coalesce(v_item ->> 'assigned_artisan_id', '')), '')::uuid;
    v_artisan_name := '';
    if v_artisan_id is not null then
      select display_name into v_artisan_name from public.staff_accounts where id = v_artisan_id;
    end if;

    insert into public.booking_saree_items (
      booking_id,
      booking_ref,
      saree_type,
      colour_identifier,
      pleat_width,
      pallu_style,
      box_folding,
      intake_condition,
      customer_instructions,
      is_express,
      assigned_artisan_id,
      assigned_artisan_name,
      work_state,
      received_at,
      expected_completion_at
    )
    values (
      v_booking.id,
      v_booking.ref,
      coalesce(nullif(trim(v_item ->> 'saree_type'), ''), 'Silk Saree'),
      coalesce(trim(v_item ->> 'colour_identifier'), ''),
      coalesce(trim(v_item ->> 'pleat_width'), ''),
      coalesce(nullif(trim(v_item ->> 'pallu_style'), ''), 'Standard Box Fold'),
      coalesce((v_item ->> 'box_folding')::boolean, true),
      coalesce(trim(v_item ->> 'intake_condition'), ''),
      coalesce(trim(v_item ->> 'customer_instructions'), ''),
      coalesce((v_item ->> 'is_express')::boolean, false),
      v_artisan_id,
      coalesce(v_artisan_name, ''),
      case
        when v_artisan_id is not null then 'Assigned'
        when coalesce(trim(v_item ->> 'work_state'), '') in ('Expected', 'Received') then trim(v_item ->> 'work_state')
        else 'Received'
      end,
      case when coalesce(trim(v_item ->> 'work_state'), 'Received') <> 'Expected' then now() else null end,
      nullif(trim(coalesce(v_item ->> 'expected_completion_at', '')), '')::timestamptz
    )
    returning * into v_inserted;

    return next v_inserted;
  end loop;

  insert into public.admin_audit_logs (actor_id, actor_email, action, target_type, target_id, summary)
  values (
    auth.uid(),
    coalesce(auth.jwt() ->> 'email', ''),
    'SAREE_INTAKE_BATCH',
    'booking',
    v_booking.ref,
    format('Registered %s saree item(s) for %s', jsonb_array_length(p_items), v_booking.ref)
  );
end;
$$;

revoke all on function public.create_saree_items_batch(text, jsonb) from public;
grant execute on function public.create_saree_items_batch(text, jsonb) to authenticated;

-- Saree stage transition RPC (role-checked: artisan vs owner)
create or replace function public.update_saree_item_stage(
  p_item_id uuid,
  p_next_state text,
  p_work_notes text default null,
  p_rework_reason text default null,
  p_assigned_artisan_id uuid default null,
  p_handover_recipient text default null
)
returns public.booking_saree_items
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_role text := public.current_staff_role();
  v_staff_id uuid := public.current_staff_id();
  v_item public.booking_saree_items%rowtype;
  v_updated public.booking_saree_items%rowtype;
  v_artisan_name text := '';
  v_is_rework boolean := false;
begin
  if not public.has_verified_2fa() or v_role not in ('owner', 'studio_artisan') then
    raise exception 'Forbidden: verified staff access required';
  end if;

  select * into v_item from public.booking_saree_items where id = p_item_id for update;
  if not found then
    raise exception 'Saree item not found';
  end if;

  if v_role = 'studio_artisan' then
    if v_item.assigned_artisan_id is distinct from v_staff_id then
      raise exception 'Forbidden: saree item is not assigned to you';
    end if;
    if p_next_state not in ('In Progress', 'Quality Check') then
      raise exception 'Forbidden: artisans can only transition work to In Progress or Quality Check';
    end if;
    if v_item.work_state not in ('Assigned', 'In Progress') then
      raise exception 'Invalid artisan transition from % to %', v_item.work_state, p_next_state;
    end if;
  end if;

  -- Rework return: Quality Check -> In Progress requires reason and owner role
  if v_item.work_state = 'Quality Check' and p_next_state = 'In Progress' then
    if v_role <> 'owner' then
      raise exception 'Only owner can return an item for rework';
    end if;
    if coalesce(trim(p_rework_reason), '') = '' then
      raise exception 'A rework reason is mandatory when returning a saree from Quality Check';
    end if;
    v_is_rework := true;
  end if;

  if p_assigned_artisan_id is not null and v_role = 'owner' then
    select display_name into v_artisan_name from public.staff_accounts where id = p_assigned_artisan_id;
  end if;

  update public.booking_saree_items
  set
    work_state = coalesce(nullif(trim(p_next_state), ''), v_item.work_state),
    work_notes = case when p_work_notes is not null then p_work_notes else v_item.work_notes end,
    assigned_artisan_id = case when v_role = 'owner' and p_assigned_artisan_id is not null then p_assigned_artisan_id else v_item.assigned_artisan_id end,
    assigned_artisan_name = case when v_role = 'owner' and p_assigned_artisan_id is not null then coalesce(v_artisan_name, '') else v_item.assigned_artisan_name end,
    received_at = case when p_next_state = 'Received' and v_item.received_at is null then now() else v_item.received_at end,
    started_at = case when p_next_state = 'In Progress' and v_item.started_at is null then now() else v_item.started_at end,
    qc_status = case
      when v_is_rework then 'Rework Required'
      when p_next_state = 'Quality Check' then 'Pending'
      when p_next_state in ('Ready for Pickup', 'Handed Over') then 'Passed'
      else v_item.qc_status
    end,
    qc_checked_at = case
      when p_next_state in ('Ready for Pickup', 'Handed Over') or v_is_rework then now()
      else v_item.qc_checked_at
    end,
    rework_reason = case
      when v_is_rework then trim(p_rework_reason)
      when p_next_state in ('Ready for Pickup', 'Handed Over') then ''
      else v_item.rework_reason
    end,
    rework_count = case when v_is_rework then v_item.rework_count + 1 else v_item.rework_count end,
    handed_over_at = case when p_next_state = 'Handed Over' then now() else v_item.handed_over_at end,
    handover_recipient = case when p_handover_recipient is not null then p_handover_recipient else v_item.handover_recipient end,
    updated_at = now()
  where id = p_item_id
  returning * into v_updated;

  insert into public.admin_audit_logs (actor_id, actor_email, action, target_type, target_id, summary, before_data, after_data)
  values (
    auth.uid(),
    coalesce(auth.jwt() ->> 'email', ''),
    case when v_is_rework then 'SAREE_QC_REWORK' else 'SAREE_STAGE_UPDATED' end,
    'saree_item',
    v_updated.item_serial,
    format('%s (%s): %s -> %s%s', v_updated.item_serial, v_role, v_item.work_state, v_updated.work_state, case when v_is_rework then ' · Rework: ' || trim(p_rework_reason) else '' end),
    jsonb_build_object('work_state', v_item.work_state, 'qc_status', v_item.qc_status),
    jsonb_build_object('work_state', v_updated.work_state, 'qc_status', v_updated.qc_status, 'rework_reason', v_updated.rework_reason)
  );

  return v_updated;
end;
$$;

revoke all on function public.update_saree_item_stage(uuid, text, text, text, uuid, text) from public;
grant execute on function public.update_saree_item_stage(uuid, text, text, text, uuid, text) to authenticated;
