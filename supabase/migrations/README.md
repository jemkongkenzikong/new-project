# Supabase 마이그레이션

슬라이스마다 DB 표와 권한(RLS)을 SQL 파일로 남긴다. 파일 이름은 `YYYYMMDDHHMMSS_s{번호}_{내용}.sql`.

| 슬라이스 | SQL 파일 | 비고 |
|---|---|---|
| S1 익명 로그인 | 없음 | 새 테이블이 없다. `auth.users`에 익명 사용자 행만 생긴다. 대신 Supabase 대시보드에서 **Anonymous sign-ins**를 켜야 한다(아래). |
| S2 여행 만들기 | `20261211120000_s2_trips.sql` | `trips` 표 + RLS(준비자만 자기 여행 읽기·만들기). 2026-12-11 적용됨. |
| S3 장소 | `20261211130000_s3_places.sql` | `places` 표, 여행당 5곳 제한 트리거, 준비자 읽기. 쓰기는 Edge Function `geocode`만. |
| S4 후보 | `20261211140000_s4_candidates.sql` | `candidates` 표(취소 마감일·'무료 취소 불가' 중 하나만), 5곳 제한. 쓰기는 `geocode`만. |
| S5 이동 시간 | `20261211150000_s5_travel_times.sql` | `travel_times` 표. 쓰기는 Edge Function `compute_travel_times`만. |
| S6 비교 | `20261211160000_s6_trip_comparison.sql` | 뷰 `trip_comparison`(호출한 사람 RLS를 따름). |
| S7 공유 링크 | `20261211170000_s7_share_link.sql` | `share_token` + RPC `create_share_link`. 토큰 칼럼은 표에서 직접 못 읽음. |
| S8 동행 참여 | `20261211180000_s8_trip_members.sql` | `trip_members`, RPC `share_link_status`·`join_trip`, 모든 표 읽기에 "동행도". |
| S9 의견 | `20261211190000_s9_opinions.sql` | `opinions`(동행만 자기 행 쓰기). |
| S10 확정 | `20261211200000_s10_decide.sql` | 확정 칼럼 + RPC `decide_candidate`. |
| S11 준비자 의견 | `20261211210000_s11_owner_opinions.sql` | 의견 쓰기에 준비자 추가. |
| S12 의견 지우기 | `20261211220000_s12_delete_opinion.sql` | 자기 의견만 지우기. |
| S13 장소·이동 수단 수정 | `20261211230000_s13_edit_places_mode.sql` | 장소 지우기, 이동 수단 수정(바뀌면 이동 시간 삭제 트리거). |
| S14 후보 수정·삭제 | `20261211240000_s14_edit_candidates.sql` | 후보 지우기(이동 시간·의견 함께 삭제, 확정 풀림). |
| S15 여행 삭제 | `20261211250000_s15_delete_trip.sql` | 준비자만 여행 지우기(하위 표 모두 함께 삭제). |
| 공통 | `20261211255900_service_role_grants.sql` | 서버(Edge Function)용 service_role 권한. |
| 공통 | `20261211256000_revoke_trigger_functions.sql` | 트리거 전용 함수를 API로 못 부르게 막기. |

> Supabase에 실제 적용된 이력 이름은 파일과 조금 다르다: S9~S15는 `s9_to_s15_opinions_decide_edits_delete` 한 번에 적용했다(내용은 같음). 모두 2026-12-11 적용됨.

## Edge Function (서버 함수)

| 함수 | 파일 | 하는 일 |
|---|---|---|
| `geocode` | `supabase/functions/geocode/index.ts` | 주소 → 좌표(Google Geocoding) 후 장소·후보 저장·수정. 준비자 확인. |
| `compute_travel_times` | `supabase/functions/compute_travel_times/index.ts` | 빠진 (후보, 장소) 쌍만 Google Routes API로 편도 시간 계산·저장. 준비자 확인. |

- 두 함수 모두 `verify_jwt = false`로 배포하고, 함수 안에서 로그인 사용자를 직접 확인한다(새 API 키 방식 권장).
- 필요한 비밀값: `GOOGLE_MAPS_API_KEY` (Supabase 대시보드 → Edge Functions → Secrets). 코드·브라우저에는 넣지 않는다.
- 배포: Supabase CLI가 있으면 `supabase functions deploy geocode --no-verify-jwt`(compute_travel_times도 같음). 대시보드에서는 Edge Functions → 함수 선택 → 코드 붙여 넣고 Deploy.

## S1: 익명 로그인 켜기 (SQL이 아니라 설정)

1. https://supabase.com/dashboard/project/pmpwamhytdyhitmzwhlz/auth/providers 를 연다.
2. **Allow anonymous sign-ins**를 켜고 **Save changes**를 누른다.

## 앞으로 SQL 파일을 적용하는 방법

1. Supabase 대시보드 → 왼쪽 **SQL Editor** → **New query**.
2. 이 폴더의 `.sql` 파일 내용을 붙여 넣고 **Run**.
3. 여러 파일이 있으면 **파일 이름의 날짜 순서대로** 하나씩 실행한다. 이미 적용한 파일을 다시 실행하면 "already exists" 오류가 난다(정상, 건너뛰면 됨).
4. **Table Editor**에서 표가 생겼는지, **Authentication → Policies**에서 RLS 정책이 생겼는지 확인한다.
