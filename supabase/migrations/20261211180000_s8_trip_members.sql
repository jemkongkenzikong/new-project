-- S8. 동행이 링크로 들어와 같은 비교를 본다
-- 표: trip_members, trips.first_member_joined_at  /  RPC: share_link_status, join_trip
-- 권한: trips·places·candidates·travel_times 읽기에 "동행도 읽기"를 더한다. 동행은 이 표들을 바꿀 수 없다.

create table public.trip_members (
  trip_id   uuid not null references public.trips (id) on delete cascade,
  user_id   uuid not null references auth.users (id) on delete cascade,
  nickname  text not null check (char_length(btrim(nickname)) between 1 and 20),
  joined_at timestamptz not null default now(),
  primary key (trip_id, user_id)
);
create index trip_members_user_id_idx on public.trip_members (user_id);

alter table public.trips add column first_member_joined_at timestamptz;  -- Q15 (화면에 보이지 않음)

create or replace function public.is_trip_member(p_trip_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.trip_members m where m.trip_id = p_trip_id and m.user_id = auth.uid());
$$;

create or replace function public.can_read_trip(p_trip_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.is_trip_owner(p_trip_id) or public.is_trip_member(p_trip_id);
$$;
revoke all on function public.is_trip_member(uuid) from public, anon;
revoke all on function public.can_read_trip(uuid) from public, anon;
grant execute on function public.is_trip_member(uuid) to authenticated;
grant execute on function public.can_read_trip(uuid) to authenticated;

-- 읽기 규칙: 준비자 또는 동행
drop policy "준비자는 자기 여행을 읽는다" on public.trips;
create policy "준비자와 동행은 여행을 읽는다" on public.trips for select to authenticated
  using (owner_id = (select auth.uid()) or (select public.is_trip_member(id)));

drop policy "준비자는 자기 여행의 장소를 읽는다" on public.places;
create policy "준비자와 동행은 장소를 읽는다" on public.places for select to authenticated
  using ((select public.can_read_trip(trip_id)));

drop policy "준비자는 자기 여행의 후보를 읽는다" on public.candidates;
create policy "준비자와 동행은 후보를 읽는다" on public.candidates for select to authenticated
  using ((select public.can_read_trip(trip_id)));

drop policy "준비자는 자기 여행의 이동 시간을 읽는다" on public.travel_times;
create policy "준비자와 동행은 이동 시간을 읽는다" on public.travel_times for select to authenticated
  using ((select public.can_read_trip(trip_id)));

alter table public.trip_members enable row level security;
create policy "같은 여행의 준비자와 동행은 참여자 닉네임을 읽는다" on public.trip_members for select to authenticated
  using ((select public.can_read_trip(trip_id)));
revoke all on public.trip_members from anon, authenticated;
grant select on public.trip_members to authenticated;   -- 쓰기는 join_trip RPC로만

-- 링크를 열었을 때 상태: 없는 링크(행 없음) / owner / member(이미 참여) / new(처음 방문)
create or replace function public.share_link_status(p_token text)
returns table (trip_id uuid, trip_name text, role text)
language sql stable security definer set search_path = ''
as $$
  select t.id, t.name,
         case when t.owner_id = auth.uid() then 'owner'
              when exists (select 1 from public.trip_members m where m.trip_id = t.id and m.user_id = auth.uid()) then 'member'
              else 'new' end
    from public.trips t
   where p_token is not null and t.share_token = p_token;
$$;

create or replace function public.join_trip(p_token text, p_nickname text)
returns uuid
language plpgsql volatile security definer set search_path = ''
as $$
declare v_trip public.trips%rowtype;
begin
  if auth.uid() is null then raise exception 'unauthorized' using errcode = '42501'; end if;
  select * into v_trip from public.trips where p_token is not null and share_token = p_token for update;
  if not found then raise exception 'invalid_link' using errcode = 'P0002'; end if;
  -- 준비자 본인이 링크를 열면 동행으로 넣지 않는다
  if v_trip.owner_id = auth.uid() then return v_trip.id; end if;
  if char_length(btrim(coalesce(p_nickname, ''))) not between 1 and 20 then
    raise exception 'invalid_nickname' using errcode = '22023';
  end if;
  insert into public.trip_members (trip_id, user_id, nickname)
  values (v_trip.id, auth.uid(), btrim(p_nickname))
  on conflict (trip_id, user_id) do nothing;
  update public.trips set first_member_joined_at = now()
   where id = v_trip.id and first_member_joined_at is null;   -- Q15: 첫 동행만
  return v_trip.id;
end;
$$;
revoke all on function public.share_link_status(text) from public, anon;
revoke all on function public.join_trip(text, text) from public, anon;
grant execute on function public.share_link_status(text) to authenticated;
grant execute on function public.join_trip(text, text) to authenticated;
