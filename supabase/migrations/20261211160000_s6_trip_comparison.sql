-- S6. 후보를 세 값으로 나란히 비교한다
-- 뷰: trip_comparison (호출한 사람의 RLS를 그대로 따른다: security_invoker)

create view public.trip_comparison
with (security_invoker = true) as
select
  c.id   as candidate_id,
  c.trip_id,
  c.name,
  c.total_price,
  c.cancel_deadline,
  c.no_free_cancel,
  c.booking_url,
  c.created_at,
  round(avg(tt.minutes) filter (where tt.status = 'ok'))::int as avg_minutes,  -- 계산된 값만으로 평균
  count(tt.*) filter (where tt.status = 'ok')                as ok_count
from public.candidates c
left join public.travel_times tt on tt.candidate_id = c.id
group by c.id;

revoke all on public.trip_comparison from anon, authenticated;
grant select on public.trip_comparison to authenticated;
