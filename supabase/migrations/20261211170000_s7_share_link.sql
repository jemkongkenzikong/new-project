-- S7. 공유 링크를 만들어 동행에게 보낸다
-- trips.share_token 추가 + RPC create_share_link. 토큰은 준비자만 RPC로 받는다(표에서 직접 읽을 수 없게 칼럼 권한을 막음).

alter table public.trips add column share_token text unique;

-- 표 전체 읽기 권한 대신 칼럼별 읽기 권한 (share_token은 빼고)
revoke select on public.trips from authenticated;
grant select (id, owner_id, name, check_in, check_out, currency, travel_mode, created_at)
  on public.trips to authenticated;

create or replace function public.create_share_link(p_trip_id uuid)
returns text
language plpgsql volatile security definer set search_path = ''
as $$
declare v_token text;
begin
  select share_token into v_token from public.trips
   where id = p_trip_id and owner_id = auth.uid()
   for update;
  if not found then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if v_token is null then
    -- 추측하기 어려운 무작위 값 (UUID v4 두 개 = 약 244비트). 만료 없음 (Q4)
    v_token := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
    update public.trips set share_token = v_token where id = p_trip_id;
  end if;
  return v_token;
end;
$$;
revoke all on function public.create_share_link(uuid) from public, anon;
grant execute on function public.create_share_link(uuid) to authenticated;
