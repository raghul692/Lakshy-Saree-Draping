-- Lakshy Saree Draping: Read-Only Shareable Bridal Booking Pass RPC
-- Returns ONLY non-sensitive schedule/prep fields (zero phone, email, address, or financial amounts).

create or replace function public.get_shareable_booking_pass(p_ref text)
returns table (
  ref text,
  status text,
  service text,
  service_mode text,
  requested_date text,
  time_slot text,
  qty_label text,
  handover_method text,
  assigned_artist text
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_ref text := upper(trim(coalesce(p_ref, '')));
begin
  if v_ref = '' then
    return;
  end if;

  return query
  select
    b.ref,
    b.status,
    b.service,
    b.service_mode,
    b.date as requested_date,
    b.time as time_slot,
    b.qty_label,
    coalesce(b.details ->> 'handoverMethod', '') as handover_method,
    coalesce(b.assigned_artist, '') as assigned_artist
  from public.bookings b
  where upper(b.ref) = v_ref
    and coalesce(b.archived, false) = false
    and b.status not in ('Cancelled', 'Rejected')
  limit 1;
end;
$$;

revoke all on function public.get_shareable_booking_pass(text) from public;
grant execute on function public.get_shareable_booking_pass(text) to anon, authenticated;
