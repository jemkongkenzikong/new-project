-- S15. 여행을 지운다
-- 모든 하위 표(places, candidates, travel_times, trip_members, opinions)는 trip_id on delete cascade로 함께 지워진다.

create policy "준비자는 자기 여행을 지운다" on public.trips for delete to authenticated
  using (owner_id = (select auth.uid()));
grant delete on public.trips to authenticated;
