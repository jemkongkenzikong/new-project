-- S10. 한 곳을 확정하고 예약 페이지로 간다
-- trips에 확정 칼럼 + RPC decide_candidate. 예약·결제 관련 호출은 하지 않는다(지킬 것 3).

alter table public.trips
  add column decided_candidate_id uuid,
  add column decided_at timestamptz,
  add column first_decided_at timestamptz,   -- Q15 (화면에 보이지 않음)
  -- 확정한 후보는 반드시 그 여행의 후보. 후보가 지워지면 확정만 풀린다(S14).
  add constraint trips_decided_candidate_in_trip foreign key (decided_candidate_id, id)
    references public.candidates (id, trip_id) on delete set null (decided_candidate_id);

grant select (decided_candidate_id, decided_at) on public.trips to authenticated;

create or replace function public.decide_candidate(p_trip_id uuid, p_candidate_id uuid)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.trips where id = p_trip_id and owner_id = auth.uid()) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if not exists (select 1 from public.candidates where id = p_candidate_id and trip_id = p_trip_id) then
    raise exception 'candidate_not_in_trip' using errcode = '22023';
  end if;
  update public.trips
     set decided_candidate_id = p_candidate_id,
         decided_at = now(),
         first_decided_at = coalesce(first_decided_at, now())   -- 처음 값은 그대로 (Q15)
   where id = p_trip_id;
end;
$$;
revoke all on function public.decide_candidate(uuid, uuid) from public, anon;
grant execute on function public.decide_candidate(uuid, uuid) to authenticated;
