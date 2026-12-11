-- S14. 후보 숙소 정보를 고치거나 지운다
-- 수정은 Edge Function geocode(update). 지우면 그 후보의 travel_times·opinions가 함께 지워지고(cascade),
-- 확정된 후보였다면 trips.decided_candidate_id가 비워진다(S10의 on delete set null).

create policy "준비자는 후보를 지운다" on public.candidates for delete to authenticated
  using ((select public.is_trip_owner(trip_id)));
grant delete on public.candidates to authenticated;
