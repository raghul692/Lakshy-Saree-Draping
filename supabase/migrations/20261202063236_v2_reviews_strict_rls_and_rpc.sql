drop policy if exists "Public can read visible reviews" on public.reviews;
create policy "Public can read visible reviews" on public.reviews for select to anon using (is_hidden = false);

drop policy if exists "Authenticated admin can read all reviews" on public.reviews;
create policy "Authenticated admin can read all reviews" on public.reviews for select to authenticated using (true);

drop policy if exists "Public can insert reviews" on public.reviews;
create policy "Public can insert reviews" on public.reviews for insert to anon, authenticated with check (true);

drop policy if exists "Allow updates on reviews" on public.reviews;
drop policy if exists "Authenticated admin can update reviews" on public.reviews;
create policy "Authenticated admin can update reviews" on public.reviews for update to authenticated using (true) with check (true);

drop policy if exists "Allow deletes on reviews" on public.reviews;
drop policy if exists "Authenticated admin can delete reviews" on public.reviews;
create policy "Authenticated admin can delete reviews" on public.reviews for delete to authenticated using (true);

create or replace function public.increment_review_helpful(p_review_id uuid, p_delta integer default 1)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_new_count integer;
begin
  update public.reviews
  set helpful_count = greatest(0, helpful_count + case when p_delta >= 0 then 1 else -1 end)
  where id = p_review_id and is_hidden = false
  returning helpful_count into v_new_count;
  return coalesce(v_new_count, 0);
end;
$$;

grant execute on function public.increment_review_helpful(uuid, integer) to anon, authenticated;
