# Supabase 마이그레이션

슬라이스마다 DB 표와 권한(RLS)을 SQL 파일로 남긴다. 파일 이름은 `YYYYMMDDHHMMSS_s{번호}_{내용}.sql`.

| 슬라이스 | SQL 파일 | 비고 |
|---|---|---|
| S1 익명 로그인 | 없음 | 새 테이블이 없다. `auth.users`에 익명 사용자 행만 생긴다. 대신 Supabase 대시보드에서 **Anonymous sign-ins**를 켜야 한다(아래). |

## S1: 익명 로그인 켜기 (SQL이 아니라 설정)

1. https://supabase.com/dashboard/project/pmpwamhytdyhitmzwhlz/auth/providers 를 연다.
2. **Allow anonymous sign-ins**를 켜고 **Save changes**를 누른다.

## 앞으로 SQL 파일을 적용하는 방법

1. Supabase 대시보드 → 왼쪽 **SQL Editor** → **New query**.
2. 이 폴더의 `.sql` 파일 내용을 붙여 넣고 **Run**.
3. **Table Editor**에서 표가 생겼는지, **Authentication → Policies**에서 RLS 정책이 생겼는지 확인한다.
