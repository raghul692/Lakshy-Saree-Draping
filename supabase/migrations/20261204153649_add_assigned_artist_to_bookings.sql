alter table public.bookings
  add column if not exists assigned_artist text not null default '';
