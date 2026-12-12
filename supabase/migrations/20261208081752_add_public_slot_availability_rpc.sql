create or replace function public.get_public_slot_availability(
  p_start_date text,
  p_end_date text
)
returns table (
  slot_date text,
  booked_count integer,
  is_blocked boolean
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  return query
  with booking_counts as (
    select
      b.date as d,
      count(*)::integer as cnt
    from public.bookings b
    where coalesce(b.archived, false) = false
      and b.status not in ('Cancelled', 'Rejected')
      and b.date >= p_start_date
      and b.date <= p_end_date
    group by b.date
  ),
  blocked as (
    select bd.block_date::text as d
    from public.blocked_dates bd
    where bd.block_date::text >= p_start_date
      and bd.block_date::text <= p_end_date
  ),
  all_dates as (
    select d from booking_counts
    union
    select d from blocked
  )
  select
    ad.d as slot_date,
    coalesce(bc.cnt, 0) as booked_count,
    exists(select 1 from blocked bl where bl.d = ad.d) as is_blocked
  from all_dates ad
  left join booking_counts bc on bc.d = ad.d
  order by ad.d asc;
end;
$$;

revoke all on function public.get_public_slot_availability(text, text) from public;
grant execute on function public.get_public_slot_availability(text, text) to anon, authenticated;
