-- S9. 동행이 후보마다 좋아요와 메모를 남긴다
-- 표: opinions  /  쓰기: 그 여행의 동행만, 자기 행만. 읽기: 준비자와 같은 여행의 동행.

create table public.opinions (
  id           uuid primary key default gen_random_uuid(),
  trip_id      uuid not null references public.trips (id) on delete cascade,
  candidate_id uuid not null,
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  liked        boolean not null default false,
  memo         text check (memo is null or char_length(memo) <= 100),   -- 한 줄, 최대 100자(가정)
  updated_at   timestamptz not null default now(),
  constraint opinions_one_per_user unique (candidate_id, user_id),
  -- 후보가 정말 그 여행의 후보인지 DB가 확인 (후보가 지워지면 의견도 지워짐)
  constraint opinions_candidate_in_trip foreign key (candidate_id, trip_id)
    references public.candidates (id, trip_id) on delete cascade
);
create index opinions_trip_id_idx on public.opinions (trip_id);

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = ''
as $$ begin new.updated_at := now(); return new; end; $$;
create trigger opinions_touch before update on public.opinions
  for each row execute function public.touch_updated_at();

alter table public.opinions enable row level security;

create policy "준비자와 동행은 의견을 읽는다" on public.opinions for select to authenticated
  using ((select public.can_read_trip(trip_id)));
create policy "동행은 자기 의견을 남긴다" on public.opinions for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.is_trip_member(trip_id)));
create policy "동행은 자기 의견을 덮어쓴다" on public.opinions for update to authenticated
  using (user_id = (select auth.uid()) and (select public.is_trip_member(trip_id)))
  with check (user_id = (select auth.uid()) and (select public.is_trip_member(trip_id)));

revoke all on public.opinions from anon, authenticated;
grant select, insert on public.opinions to authenticated;
grant update (trip_id, candidate_id, liked, memo) on public.opinions to authenticated;
