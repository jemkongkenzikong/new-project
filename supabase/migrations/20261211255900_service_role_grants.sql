-- 서버(Edge Function)가 쓰는 service_role 권한
-- 이 프로젝트는 새 표에 service_role 읽기·쓰기 권한이 자동으로 붙지 않아서 명시적으로 준다.
-- service_role은 서버 비밀 키로만 쓰이고 브라우저에는 없다. 브라우저(anon·authenticated) 권한은 바뀌지 않는다.
-- (S3~S9 파일보다 나중 순서로 실행해야 한다: 표가 모두 있어야 함)

grant select, insert, update, delete
  on public.trips, public.places, public.candidates, public.travel_times, public.trip_members, public.opinions
  to service_role;
grant select on public.trip_comparison to service_role;
