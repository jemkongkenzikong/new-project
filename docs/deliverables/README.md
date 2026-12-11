# 산출물 모음 (2026-12-11)

## 1. 버티컬 슬라이스 문서 2개

| 문서 | 내용 |
|---|---|
| [decisions.md](../decisions.md) | 구현 전 결정 사항 Q1~Q16 (모두 확정) |
| [slices.md](../slices.md) | 슬라이스 S1~S15 (화면·서버·DB·권한·완료 조건). 전부 상태 [O] |

## 2. 슬라이스로 구현된 기능 코드

| 슬라이스 | 화면(app/) | 그 밖의 코드 |
|---|---|---|
| S1 익명 로그인 | `app/page.tsx`, `app/layout.tsx` | `lib/supabase.ts` |
| S2 여행 만들기 | `app/trips/new/page.tsx`, `app/trips/new/new-trip-form.tsx`, `app/my-trips.tsx`, `app/trips/[tripId]/page.tsx` | `lib/trips.ts`, `supabase/migrations/20261211120000_s2_trips.sql` |
| S3 장소 넣기 | `app/trips/[tripId]/places-section.tsx` | `supabase/functions/geocode/`, `…_s3_places.sql` |
| S4 후보 숙소 넣기 | `app/trips/[tripId]/candidates-section.tsx` | `supabase/functions/geocode/`, `…_s4_candidates.sql` |
| S5 이동 시간 계산 | `app/trips/[tripId]/trip-view.tsx`, `candidates-section.tsx` | `supabase/functions/compute_travel_times/`, `…_s5_travel_times.sql` |
| S6 나란히 비교 | `app/trips/[tripId]/compare/page.tsx`, `compare-view.tsx` | `lib/use-trip.ts`, `…_s6_trip_comparison.sql` |
| S7 공유 링크 | `app/trips/[tripId]/compare/share-panel.tsx` | `…_s7_share_link.sql` |
| S8 동행 참여 | `app/s/[token]/page.tsx`, `app/s/[token]/join-view.tsx` | `…_s8_trip_members.sql` |
| S9 동행 의견 | `app/trips/[tripId]/compare/opinion-cell.tsx` | `…_s9_opinions.sql` |
| S10 확정·예약 페이지 | `compare-view.tsx` (확정 칸) | `…_s10_decide.sql` |
| S11 준비자 의견 | `opinion-cell.tsx` | `…_s11_owner_opinions.sql` |
| S12 의견 고치기·지우기 | `opinion-cell.tsx` | `…_s12_delete_opinion.sql` |
| S13 장소·이동 수단 수정 | `trip-view.tsx`, `places-section.tsx` | `…_s13_edit_places_mode.sql` |
| S14 후보 수정·삭제 | `candidates-section.tsx` | `…_s14_edit_candidates.sql` |
| S15 여행 삭제 | `trip-view.tsx` | `…_s15_delete_trip.sql` |

SQL 파일은 모두 `supabase/migrations/`에 있다. 적용 방법은 [supabase/migrations/README.md](../../supabase/migrations/README.md).

## 3. 슬라이스별 커밋 화면

![GitHub 커밋 목록](03_github-commits.jpg)

| 커밋 | 슬라이스 |
|---|---|
| `d1d75d5` | S1 익명 로그인 |
| `714893d` | S2 여행 만들기 |
| `07a9ab5` | S3~S15 (한 커밋에 함께 들어감) |
| `64e92cb` | S3·S4·S5·S13 완료 조건 확인 후 [O] |

## 4. RLS 점검 화면

![Supabase RLS 정책](04_rls-policies.jpg)

- `public` 표 6개(trips, places, candidates, travel_times, trip_members, opinions) 모두 RLS 켜짐, 정책 14개.
- 화면의 "API DISABLED" 표시는 표 전체 권한 대신 필요한 칼럼·동작만 열어 둔 상태라는 뜻이다(예: 공유 토큰 칼럼은 직접 못 읽음). 앱은 정상 동작한다.
- 동행 계정으로 직접 API를 불러 점검한 결과: 확정·공유 링크 만들기·이동 수단 변경·여행 삭제·서버 함수 호출은 거부, 후보·장소 삭제는 0건 처리(데이터 그대로).
