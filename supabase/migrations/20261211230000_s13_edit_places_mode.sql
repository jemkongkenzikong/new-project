-- S13. 일정 장소·이동 수단을 고치면 이동 시간이 다시 계산된다
-- 장소 주소 수정은 Edge Function geocode(update)가 하고 그 장소의 이동 시간을 지운다.
-- 여기서는: 장소 지우기, 이동 수단 바꾸기(바뀌면 그 여행의 이동 시간을 모두 지움). 동행 의견은 그대로.

create policy "준비자는 장소를 지운다" on public.places for delete to authenticated
  using ((select public.is_trip_owner(trip_id)));
grant delete on public.places to authenticated;   -- 그 장소의 travel_times는 함께 지워짐(cascade)

create policy "준비자는 자기 여행을 고친다" on public.trips for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
grant update (travel_mode) on public.trips to authenticated;   -- 이동 수단만 고칠 수 있다

create or replace function public.clear_travel_times_on_mode_change()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.travel_mode is distinct from old.travel_mode then
    delete from public.travel_times where trip_id = new.id;
  end if;
  return new;
end;
$$;
create trigger trips_mode_change after update of travel_mode on public.trips
  for each row execute function public.clear_travel_times_on_mode_change();
