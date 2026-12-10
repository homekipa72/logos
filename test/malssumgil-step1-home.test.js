'use strict';
// 말씀의 길 UI 변경 1단계(홈 개정) — 조합형 설계도 3쪽 홈 확정안.
// 홈을 고정 순서(금선 성경 아이콘 → 말씀의 길 → 시편 119,105 → 알약 버튼 → 오늘의 순례와
// 얇은 진행선 → 히어로 하단 버튼 하나)로 맞춘다. 2단계b에서 큰 금색 "오늘의 말씀 보기"
// 버튼은 알약형과 중복이라 없애고, 하단 버튼 하나가 계획 없으면 "순례 만들기",
// 있으면 "말씀의 길 걷기"로 바뀐다.
// E2E 동작은 test/ui-smoke.spec.js에서 CI가 확인한다.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const css = require('./css-all').readCss();
const plansUi = read('js/plans-ui.js');
const homeJs = read('js/home.js');
const sw = read('sw.js');
const pkg = read('package.json');

// --- 1) 홈 히어로 고정 순서 ---
const homeSection = html.slice(html.indexOf('<section id="home">'), html.indexOf('</section>', html.indexOf('<section id="home">')));
const order = ['home-hero-title', 'home-hero-signature', 'home-hero-verse', 'homeTodayCta', 'homeHeroPlanBtn', 'homeHeroSubBtn', 'home-guide-btn'];
let prev = -1;
for (const cls of order) {
  const idx = homeSection.indexOf(cls);
  assert.ok(idx > prev, `홈 고정 순서: ${cls}가 앞 요소보다 뒤에 있어야 한다`);
  prev = idx;
}
assert.match(homeSection, /<h1 class="h1 home-hero-title sr-only" tabindex="-1">말씀의 길<\/h1>/, '히어로 제목은 말씀의 길');
assert.match(homeSection, /당신의 말씀은 제 발에 등불, 제 길에 빛입니다\./, '메인 구절 기본값은 시편 119,105 (v155·v156)');
assert.equal((homeJs.match(/\{sentence:'/g)||[]).length,30,'메인 구절은 인증서 구절 중 짧은 30개 (v156)');
assert.match(homeJs,/Math\.random\(\)/,'접속할 때마다 무작위로 고른다 (v156)');
assert.match(homeJs,/function fitHomeVerse/,'구절 칸에 맞게 글자 크기를 자동 조절한다 (v157)');
assert.match(homeSection, /시편 119,105/, '말씀 출처 시편 119,105');
assert.match(homeSection, /id="today"/, '날짜(#today)는 히어로 안에 둔다');

// --- 2) 오늘의 말씀 보기 버튼은 홈에 있다 (9단계: 홈 섹션을 다시 보이고 메뉴에서는 숨긴다) ---
// 사용방법 안내 버튼은 히어로 하단 주 버튼 아래에 보조 버튼으로 둔다.
// v150: 알약 버튼은 중복이라 삭제. 오늘의 말씀 진입은 대표·보조 버튼이 맡는다.
assert.equal((homeSection.match(/오늘의 말씀 보기<\/button>/g) || []).length, 0, '홈 정적 HTML에 오늘의 말씀 보기 버튼은 없다 (런타임 문구로 표시)');
assert.ok(!homeSection.includes('home-word-pill'), '홈 오늘의 말씀 알약 버튼은 삭제됐다 (v150)');
assert.ok(!plansUi.includes("sub.textContent='오늘의 말씀 보기'"), '진행 중에는 보조 오늘의 말씀 보기를 숨긴다 (v161)');
assert.match(homeSection, /<button type="button" class="alt home-guide-btn" data-action="view" data-arg="guide">말씀의 길 안내<\/button>/, '홈 히어로 하단에 사용방법 안내 버튼이 있다');
assert.ok(!homeSection.includes('class="home-word-main" data-action="view" data-arg="missa"'), '큰 금색 오늘의 말씀 보기 버튼은 없어져야 한다');
assert.ok(!homeSection.includes('오늘의 기도'), '옛 문구 오늘의 기도는 홈에 남지 않아야 한다');

// --- 3) 히어로 하단 대표 버튼은 하나 — 설계 3 단계 1: 문구는 상태별로 바뀐다 ---
// 정적 HTML의 기본 문구는 순례 만들기(첫 진입·JS 실행 전)이고, 보조 버튼(#homeHeroSubBtn)은
// 숨긴 채로 순례 만들기 기본 문구를 둔다. 실행 중에는 renderHomeHeroPlanBtn()이 둘 다
// 상태에 맞게 바꾸고, 보이는 순례 만들기 버튼은 언제나 하나뿐이다.
assert.match(homeSection, /<button type="button" class="home-word-main" id="homeHeroPlanBtn" data-action="homeHeroPlan">순례 만들기<\/button>/, '히어로 하단 대표 버튼 하나(큰 금색, 기본 문구는 순례 만들기)');
assert.match(homeSection, /<button type="button" class="alt home-hero-sub-btn hidden" id="homeHeroSubBtn" data-action="homeHeroSub">순례 만들기<\/button>/, '상태별 보조 버튼이 대표 버튼 아래에 있다(기본 숨김)');
assert.ok(!html.includes('home-plan-create-btn'), '옛 순례 만들기 버튼 클래스(home-plan-create-btn)는 없어져야 한다');
assert.equal((homeSection.match(/>순례 만들기<\/button>/g) || []).length, 2, '정적 HTML의 순례 만들기 문구는 대표 기본값 + 숨긴 보조 버튼 2개다');
assert.ok(!html.includes('homePlanShortcut'), '② 카드(homePlanShortcut)는 제거된다');
assert.ok(!homeJs.includes('homePlanShortcut'), 'home.js도 ② 카드 토글을 하지 않는다');

// --- 4) 오늘의 순례는 실제 통독 기록으로 렌더한다 ---
assert.match(plansUi, /function eraLabelForBook\(bi\)/, '범위 이름은 CERT_ERAS에서 찾는다');
assert.match(plansUi, /function todayPortionLabel\(items\)/, '오늘 분량은 같은 책의 연속 장이면 범위로 묶는다');
assert.match(plansUi, /오늘의 순례/, '오늘의 순례 블록');
assert.match(plansUi, /home-today-progress/, '얇은 금색 진행선');
assert.match(plansUi, /전체 '\+pr\.pct\+'%/, '전체 진행률은 planProgress에서 읽는다');
assert.match(plansUi, /오늘의 묵상 작성/, '묵상 안내는 문장으로만 잇는다 (notes-workflow 계약)');
const ctaStart = plansUi.indexOf('function renderHomeTodayCta(){');
const ctaEnd = plansUi.indexOf('\nfunction ', ctaStart + 1);
const ctaBody = plansUi.slice(ctaStart, ctaEnd);
assert.ok(!ctaBody.includes('openPlanReading'), '오늘의 순례 블록에는 오늘 분량 읽기 바로가기 버튼이 없다');
assert.ok(!ctaBody.includes('순례 만들기</button>'), '오늘의 순례 블록에는 중복 순례 만들기 버튼이 없다');

// --- 5) 색 토큰과 대비 (설계도 2쪽) ---
for (const token of ['#16233C', '#C9A227', '#E6CF8F', '#FDFBF5', '#9AA8C0']) {
  assert.ok(css.includes(token), `홈 히어로에 색 토큰 ${token}이 있어야 한다`);
}
assert.ok(!/\.home-hero[^{]*\{[^}]*시대/.test(css), '홈 히어로에 시대 색을 쓰지 않는다');
function lum(hex) {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i + 1, i + 3), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(a, b) {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
for (const [fg, bg, label] of [
  ['#C9A227', '#16233C', '금색 제목·진행선'],
  ['#FDFBF5', '#16233C', '말씀·오늘의 순례 글자'],
  ['#9AA8C0', '#16233C', '흐린 글자'],
  ['#16233C', '#C9A227', '큰 금색 버튼 글자'],
]) {
  assert.ok(ratio(fg, bg) >= 4.5, `${label} 대비 ${fg} on ${bg} = ${ratio(fg, bg).toFixed(2)} (4.5 이상이어야 한다)`);
}

// --- 6) 캐시 버전과 테스트 연결 ---
// CACHE_VERSION은 단계마다 한 번씩 올린다 (2단계에서 v116으로 올림). 1단계 테스트는
// 버전을 고정하지 않고, 1단계(v115) 이후의 단계 버전인지만 확인한다.
// (모듈화 3차: 버전 이름이 malssumgil-step 형식이 아닐 수도 있어 접미사는 묻지 않는다.)
const versionMatch = sw.match(/CACHE_VERSION = 'v(\d+)-/);
assert.ok(versionMatch && +versionMatch[1] >= 115, 'CACHE_VERSION은 1단계(v115) 이후 단계 버전이어야 한다');
assert.ok(read('scripts/run-tests.js').includes('test/malssumgil-step1-home.test.js'), '신규 테스트를 npm test 실행기 목록에 연결한다');

console.log('malssumgil-step1-home tests: OK (hero order, word buttons, single create entry, today pilgrimage, tokens, cache)');
