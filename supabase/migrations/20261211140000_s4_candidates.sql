-- S4. 후보 숙소를 넣는다
-- 표: candidates  /  쓰기: Edge Function `geocode`만. 읽기: 준비자(동행 읽기는 S8).

create table public.candidates (
  id              uuid primary key default gen_random_uuid(),
  trip_id         uuid not null references public.trips (id) on delete cascade,
  name            text not null check (char_length(btrim(name)) between 1 and 100),
  address         text not null check (char_length(btrim(address)) between 1 and 300),
  lat             double precision not null check (lat between -90 and 90),
  lng             double precision not null check (lng between -180 and 180),
  booking_url     text not null check (booking_url ~* '^https?://[^\s]+$' and char_length(booking_url) <= 2000),
  total_price     numeric(14, 2) not null check (total_price >= 0),  -- 세금·수수료 포함 총액 (Q7)
  cancel_deadline date,
  no_free_cancel  boolean not null default false,
  created_at      timestamptz not null default now(),
  -- 무료 취소 마감일과 '무료 취소 불가' 중 정확히 하나 (Q8)
  constraint candidates_cancel_exactly_one check (
    (no_free_cancel and cancel_deadline is null) or (not no_free_cancel and cancel_deadline is not null)
  ),
  -- 의견(opinions)이 다른 여행의 후보를 가리키지 못하게 하는 복합 키용
  constraint candidates_id_trip_unique unique (id, trip_id)
);
create index candidates_trip_id_idx on public.candidates (trip_id, created_at);

create trigger candidates_max_5 before insert on public.candidates
  for each row execute function public.enforce_max_5_per_trip();

alter table public.candidates enable row level security;

create policy "준비자는 자기 여행의 후보를 읽는다"
  on public.candidates for select to authenticated
  using ((select public.is_trip_owner(trip_id)));

revoke all on public.candidates from anon, authenticated;
grant select on public.candidates to authenticated;
