-- S12. 자기 의견을 고치거나 지운다 (고치기는 S9의 덮어쓰기로 이미 가능)

create policy "자기 의견만 지운다" on public.opinions for delete to authenticated
  using (user_id = (select auth.uid()));
grant delete on public.opinions to authenticated;
