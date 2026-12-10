# Project1: 저장한 숙소 한 번에 비교 (자유여행 숙소 비교 MVP)

> 자유여행 숙소 비교 MVP 기획 프로젝트. **처음이라면 [docs/05_progress-summary.md](docs/05_progress-summary.md)부터 읽으세요.** 지금까지 한 일, 결정, 열린 문제, 다음 단계, 새 채팅용 컨텍스트가 모두 들어 있습니다.

- 마지막 정리: 2026-12-10
- 메인 저장소: https://github.com/jemkongkenzikong/new-project
- 배포 화면: https://newproject-1-jemkongkenzikong.vercel.app (Vercel 프로젝트 `newproject-1`)

## 읽는 순서

파일 앞 번호는 기획 단계입니다. 같은 번호(02)는 같은 단계(인터뷰)의 파일입니다.

| # | 파일 | 단계 | 내용 | 상태 |
|---|---|---|---|---|
| 0 | [docs/05_progress-summary.md](docs/05_progress-summary.md) | 요약 | 전체 진행 요약과 인수인계, 새 채팅용 컨텍스트 | **최신 (12-10)** |
| 1 | [docs/01_market.md](docs/01_market.md) | 1. 시장조사 | 직접·간접 경쟁, 현상 유지와 실제 사용자 불만(출처·날짜) | 완료 (12-06) |
| 2 | [docs/02_survey-questions.md](docs/02_survey-questions.md) | 2. 인터뷰 | 12문항 보기형 설문 질문지와 타이틀 | 완료 (12-06, 12-10에 파일로 저장) |
| 3 | [docs/02_interview.md](docs/02_interview.md) | 2. 인터뷰 | 설문 7명 결과 정리, 시장조사 가설 대비 같은 점·다른 점 | 완료 (12-06) |
| 4 | [docs/03_domain-story.md](docs/03_domain-story.md) | 3. 도메인 스토리 | '지금 방식' 7문장과 '바뀐 방식' 3문장 | 완료 (12-06) |
| 5 | [docs/04_prd.md](docs/04_prd.md) | 4. PRD | 1페이지 PRD 초안 (지표, 안 만들 것, 지킬 것) | 초안 (12-06) |
| – | [docs/02_handoff.md](docs/02_handoff.md) | 참고 | 인터뷰 전 시점의 옛 인수인계 메모 | **지난 문서**, 05로 대체 |

## 로컬 폴더로 옮길 때 권장 구조

```
project1/
├── README.md                     (이 파일)
├── docs/
│   ├── 01_market.md
│   ├── 02_survey-questions.md
│   ├── 02_interview.md
│   ├── 02_handoff.md             (지난 문서)
│   ├── 03_domain-story.md
│   ├── 04_prd.md
│   └── 05_progress-summary.md
└── private/                      (git에 올리지 않음, .gitignore에 추가)
    └── survey_responses_2026-12-06.csv
```

## 웹 화면 (Vercel)

`index.html`은 위 문서를 한 페이지로 모아 보여 주는 정적 페이지입니다. 문서를 고친 뒤 `bash scripts/build_site.sh`(pandoc 필요)로 다시 만들고 커밋하면 Vercel이 그대로 배포합니다. 빌드 설정은 `vercel.json`에 있습니다.

설문 응답 원본은 개인 응답 데이터라 이 공개 저장소에 올리지 않습니다.
