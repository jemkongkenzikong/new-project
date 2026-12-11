-- S5. 후보마다 각 장소까지 이동 시간이 계산된다
-- 표: travel_times  /  쓰기: Edge Function `compute_travel_times`만. 읽기: 준비자(동행 읽기는 S8).

create table public.travel_times (
  candidate_id uuid not null references public.candidates (id) on delete cascade,
  place_id     uuid not null references public.places (id) on delete cascade,
  trip_id      uuid not null references public.trips (id) on delete cascade,
  minutes      int check (minutes >= 0),
  status       text not null check (status in ('ok', 'failed')),
  computed_at  timestamptz not null default now(),
  primary key (candidate_id, place_id),
  constraint travel_times_minutes_when_ok check ((status = 'ok') = (minutes is not null))
);
create index travel_times_trip_id_idx on public.travel_times (trip_id);

alter table public.travel_times enable row level security;

create policy "준비자는 자기 여행의 이동 시간을 읽는다"
  on public.travel_times for select to authenticated
  using ((select public.is_trip_owner(trip_id)));

revoke all on public.travel_times from anon, authenticated;
grant select on public.travel_times to authenticated;
