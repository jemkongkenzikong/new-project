-- S11. 준비자도 후보마다 의견을 남긴다
-- opinions 쓰기 규칙에 준비자를 더한다(자기 행만).

drop policy "동행은 자기 의견을 남긴다" on public.opinions;
drop policy "동행은 자기 의견을 덮어쓴다" on public.opinions;

create policy "준비자와 동행은 자기 의견을 남긴다" on public.opinions for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.can_read_trip(trip_id)));
create policy "준비자와 동행은 자기 의견을 덮어쓴다" on public.opinions for update to authenticated
  using (user_id = (select auth.uid()) and (select public.can_read_trip(trip_id)))
  with check (user_id = (select auth.uid()) and (select public.can_read_trip(trip_id)));
