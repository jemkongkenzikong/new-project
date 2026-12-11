-- S3. 일정에 가는 장소를 넣는다
-- 표: places  /  쓰기: Edge Function `geocode`만(서버 비밀 키). 읽기: 준비자(동행 읽기는 S8에서 추가).

-- 공용 함수: 지금 로그인한 사람이 이 여행의 준비자인가
create or replace function public.is_trip_owner(p_trip_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.trips t where t.id = p_trip_id and t.owner_id = auth.uid());
$$;
revoke all on function public.is_trip_owner(uuid) from public, anon;
grant execute on function public.is_trip_owner(uuid) to authenticated;

create table public.places (
  id         uuid primary key default gen_random_uuid(),
  trip_id    uuid not null references public.trips (id) on delete cascade,
  name       text not null check (char_length(btrim(name)) between 1 and 100),
  address    text not null check (char_length(btrim(address)) between 1 and 300),
  lat        double precision not null check (lat between -90 and 90),
  lng        double precision not null check (lng between -180 and 180),
  created_at timestamptz not null default now()
);
create index places_trip_id_idx on public.places (trip_id, created_at);

-- 여행당 최대 5곳 (Q14). 같은 여행에 동시에 넣어도 넘지 않게 여행 행을 잠근다.
create or replace function public.enforce_max_5_per_trip()
returns trigger language plpgsql set search_path = ''
as $$
declare n int;
begin
  perform 1 from public.trips where id = new.trip_id for update;
  execute format('select count(*) from public.%I where trip_id = $1', tg_table_name) into n using new.trip_id;
  if n >= 5 then
    raise exception 'max_5_per_trip' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger places_max_5 before insert on public.places
  for each row execute function public.enforce_max_5_per_trip();

alter table public.places enable row level security;

create policy "준비자는 자기 여행의 장소를 읽는다"
  on public.places for select to authenticated
  using ((select public.is_trip_owner(trip_id)));

revoke all on public.places from anon, authenticated;
grant select on public.places to authenticated;
