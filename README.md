# Project1: 저장한 숙소 한 번에 비교 (자유여행 숙소 비교 MVP)

여행을 준비하는 사람이 후보 숙소의 최종 가격, 일정상 이동 시간, 취소 마감일을 나란히 보고 동행과 함께 한 곳을 정하게 돕는 서비스를 기획하는 프로젝트입니다.

## 문서

| 문서 | 내용 |
|---|---|
| [01_market.md](docs/01_market.md) | 시장·경쟁 조사 |
| [02_handoff.md](docs/02_handoff.md) | 인수인계 메모 |
| [02_interview.md](docs/02_interview.md) | 인터뷰 메모 정리 (7명) |
| [03_domain-story.md](docs/03_domain-story.md) | 도메인 스토리: 지금 방식과 바뀐 방식 |
| [04_prd.md](docs/04_prd.md) | PRD 초안 (1페이지) |

## 웹 화면 (Vercel)

`index.html`은 위 문서를 한 페이지로 모아 보여 주는 정적 페이지입니다. 문서를 고친 뒤 `bash scripts/build_site.sh`(pandoc 필요)로 다시 만들고 커밋하면 Vercel이 그대로 배포합니다. 빌드 설정은 `vercel.json`에 있습니다.
