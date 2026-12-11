-- S2. 여행을 만든다
-- 표: trips  /  권한: 준비자(owner)만 자기 여행을 만들고 읽는다.
-- 수정·삭제 정책은 일부러 만들지 않는다(S14·S15 이후). RLS가 켜져 있고 정책이 없으면 막힌다.

create table public.trips (
  id          uuid primary key default gen_random_uuid(),
  -- 브라우저가 보낸 값을 믿지 않는다: 기본값 auth.uid() + 아래 insert 정책으로 본인만 허용
  owner_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 1 and 100),
  check_in    date not null,
  check_out   date not null,
  currency    text not null check (currency ~ '^[A-Z]{3}$'),          -- 예: KRW, JPY, USD (Q7)
  travel_mode text not null default 'transit'
              check (travel_mode in ('transit', 'walking', 'driving')), -- Q9
  created_at  timestamptz not null default now(),                       -- Q15 '비교 생성 시각'
  constraint trips_check_out_after_check_in check (check_out > check_in)
);

comment on table public.trips is 'S2: 여행 1개 = 숙소 비교 1개 (Q1)';

create index trips_owner_id_idx on public.trips (owner_id, created_at desc);

-- 권한 (RLS)
alter table public.trips enable row level security;

create policy "준비자는 자기 여행을 읽는다"
  on public.trips for select
  to authenticated
  using (owner_id = (select auth.uid()));

create policy "준비자는 자기 이름으로만 여행을 만든다"
  on public.trips for insert
  to authenticated
  with check (owner_id = (select auth.uid()));

-- 로그인하지 않은 요청(anon)은 이 표에 아무 권한이 없다.
revoke all on public.trips from anon;
-- 로그인한 사용자(익명 계정 포함)는 읽기·만들기만. 실제로 어떤 행인지는 위 RLS가 거른다.
revoke all on public.trips from authenticated;
grant select, insert on public.trips to authenticated;
