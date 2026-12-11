-- 트리거 전용 함수는 API(/rest/v1/rpc/...)로 직접 부를 수 없게 막는다(트리거로는 계속 동작).
revoke all on function public.clear_travel_times_on_mode_change() from public, anon, authenticated;
revoke all on function public.enforce_max_5_per_trip() from public, anon, authenticated;
revoke all on function public.touch_updated_at() from public, anon, authenticated;
