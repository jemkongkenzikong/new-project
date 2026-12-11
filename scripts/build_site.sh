#!/usr/bin/env bash
# docs/*.md 를 읽어 index.html 한 장으로 만든다. (pandoc 필요)
# 사용법: bash scripts/build_site.sh
set -euo pipefail
cd "$(dirname "$0")/.."

order=(05_progress-summary 04_prd decisions 01_market 02_survey-questions 02_interview 03_domain-story 02_handoff)
labels=("진행 요약" "PRD 초안" "결정 사항" "시장·경쟁 조사" "설문 질문지" "인터뷰 정리" "도메인 스토리" "옛 인수인계")

nav=""; body=""
for i in "${!order[@]}"; do
  id="${order[$i]}"; label="${labels[$i]}"
  nav+="<a href=\"#${id}\" data-id=\"${id}\">${label}</a>"
  html=$(pandoc -f gfm -t html5 --shift-heading-level-by=0 "docs/${id}.md")
  body+="<section id=\"${id}\" class=\"doc\"><div class=\"meta\"><a href=\"https://github.com/jemkongkenzikong/new-project/blob/main/docs/${id}.md\">docs/${id}.md</a></div>${html}</section>"
done

cat > public/docs/index.html <<HTML
<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>저장한 숙소 한 번에 비교 · 기획 문서</title>
<style>
:root{--bg:#f7f7f5;--card:#fff;--ink:#1f2328;--muted:#6a737d;--line:#e3e3df;--accent:#2f6fde}
*{box-sizing:border-box}
body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Pretendard","Noto Sans KR","Malgun Gothic",sans-serif;background:var(--bg);color:var(--ink);line-height:1.7}
header{background:var(--card);border-bottom:1px solid var(--line);padding:28px 20px 0}
.wrap{max-width:880px;margin:0 auto}
h1.site{margin:0 0 6px;font-size:1.6rem}
p.lead{margin:0 0 18px;color:var(--muted)}
nav{display:flex;gap:4px;flex-wrap:wrap}
nav a{padding:10px 14px;text-decoration:none;color:var(--muted);border-bottom:2px solid transparent;font-weight:600;font-size:.95rem}
nav a.on{color:var(--accent);border-color:var(--accent)}
main{padding:24px 20px 60px}
.doc{display:none;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:28px 32px}
.doc.on{display:block}
.meta{font-size:.8rem;margin-bottom:8px}
.meta a{color:var(--muted)}
.doc h1{font-size:1.45rem;margin-top:0}
.doc h2{font-size:1.15rem;margin-top:1.8em;padding-bottom:4px;border-bottom:1px solid var(--line)}
.doc h3{font-size:1rem}
blockquote{margin:1em 0;padding:10px 16px;background:#eef3fc;border-left:4px solid var(--accent);border-radius:4px}
blockquote p{margin:0}
table{border-collapse:collapse;width:100%;margin:1em 0;font-size:.92rem;display:block;overflow-x:auto}
th,td{border:1px solid var(--line);padding:8px 10px;text-align:left;vertical-align:top}
th{background:#f2f2ef}
code{background:#f2f2ef;padding:1px 5px;border-radius:4px;font-size:.88em}
a{color:var(--accent)}
footer{color:var(--muted);font-size:.8rem;text-align:center;padding-bottom:30px}
@media (max-width:600px){.doc{padding:20px 18px}}
</style>
</head>
<body>
<header><div class="wrap">
<h1 class="site">저장한 숙소 한 번에 비교</h1>
<p class="lead">자유여행 숙소 비교 MVP 기획 문서. 후보 숙소의 최종 가격, 일정상 이동 시간, 취소 마감일을 나란히 보고 동행과 함께 한 곳을 정하게 돕습니다.</p>
<nav id="nav">${nav}</nav>
</div></header>
<main><div class="wrap">${body}</div></main>
<footer>소스: <a href="https://github.com/jemkongkenzikong/new-project">github.com/jemkongkenzikong/new-project</a></footer>
<script>
function show(){var id=location.hash.slice(1);var secs=document.querySelectorAll('.doc');if(!document.getElementById(id)||!document.getElementById(id).classList.contains('doc'))id=secs[0].id;
secs.forEach(function(s){s.classList.toggle('on',s.id===id)});
document.querySelectorAll('#nav a').forEach(function(a){a.classList.toggle('on',a.dataset.id===id)});window.scrollTo(0,0)}
window.addEventListener('hashchange',show);show();
</script>
</body>
</html>
HTML
echo "index.html 생성 완료"
