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
  v_digits text := right(regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g'), 10);
begin
  if v_ref = '' or length(v_digits) < 7 then
    return;
  end if;

  return query
  select
    b.ref, b.service, b.service_mode, b.date as requested_date, b.time as time_slot,
    b.qty_label, b.status, b.payment_status, b.quoted_amount, b.submitted_at
  from public.bookings b
  where upper(b.ref) = v_ref
    and right(regexp_replace(b.phone, '[^0-9]', '', 'g'), 10) = v_digits
  limit 1;
end;
$$;
