'use strict';
// 지도·증표함·계획 다듬기 6개 항목 (2026-12-06 사용자 요청).
// 1. 증표함 필터 칩 순서: [전체][범위]…[권별] (범위·전체 자리 바꿈).
// 2. 증표 모달의 인증서 보기·권별/범위 인증서 발급 버튼을 닫기와 같은
//    alt 형태로 한다 (8단계의 노란 알약 결정을 뒤집는다).
// 3. 연대순 카드의 이어서 읽기 버튼을 책 목록 접기 버튼 위에서 시대 이름
//    옆 알약 자리로 옮기고, 통독 완료와 같은 하나의 알약으로 통일한다
//    (미완독 → 이어서 읽기 금색, 완독 → 통독 완료 초록).
//    상세 카드의 '다 읽었습니다 · 40/40장 · 100%' 문구는 책 이름 줄과
//    한 줄로 합치고, 막대 아래 계획/누적 둘 다 표시 줄은 없앤다.
// 4. 순례 만들기(계획 저장) 옆에 말씀의 길 걷기 버튼을 둔다.
// 5. 범위 카드 막대 밑의 책 점(원)을 전부 없앤다. 웹에서는 통독 완료·
//    발급 완료·인증서 보기가 같은 줄에 보인다(상세 카드 알약 줄 +
//    책 행 인증서). 상세 카드 아래 범례는 없앤다(점이 없어져서).
// 6. 진행 중인 말씀의 길의 자동 재배분 켜기/끄기 버튼이 실제로 동작하게
//    setCatchUp이 통계 화면도 다시 그리게 한다.
// E2E 동작(통계 화면 토글)은 test/ui-smoke.spec.js에서 CI가 확인한다.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const statsJs = read('js/stats.js');
const plansUi = read('js/plans-ui.js');
const css = require('./css-all').readCss();
const sw = read('sw.js');

assert.match(sw, /CACHE_VERSION = 'v136-map-fixes'/, 'CACHE_VERSION은 v136-map-fixes');

function extractBlock(src, startMarker, endMarker) {
  const start = src.indexOf(startMarker);
  assert.ok(start >= 0, startMarker + ' 를 찾을 수 있어야 한다');
  const end = endMarker ? src.indexOf(endMarker, start + startMarker.length) : src.length;
  return src.slice(start, end === -1 ? src.length : end);
}
function extractFn(src, name) {
  const start = src.indexOf('function ' + name + '(');
  assert.ok(start >= 0, name + ' 함수를 찾을 수 있어야 한다');
  const next = src.indexOf('\nfunction ', start + 1);
  return src.slice(start, next === -1 ? undefined : next);
}

// --- 1) 증표함 필터 칩 순서: 전체가 범위보다 앞에 있다 ---
{
  const rowStart = html.indexOf('id="badgeFilterTabs"');
  const row = html.slice(rowStart, html.indexOf('</div>', rowStart));
  const order = ['전체', '범위', '모세오경', '역사서', '지혜서', '예언서', '복음서', '사도행전', '서간', '묵시록', '권별'];
  let last = -1;
  for (const label of order) {
    const at = row.indexOf('>' + label + '<');
    assert.ok(at > last, '필터 순서: ' + label + '은 앞 칩보다 뒤에 있다');
    last = at;
  }
  assert.ok(html.includes('data-badge-view="all" data-action="resetBadgeFilters">전체</button>'), '전체 칩은 보기와 시대를 함께 전체로 되돌린다');
}

// --- 2) 증표 모달의 인증서 버튼은 닫기와 같은 alt 형태다 ---
{
  const issueBtn = html.match(/<button[^>]*id="badgeIssueCertBtn"[^>]*>/);
  assert.ok(issueBtn, '모달에 인증서 발급 버튼이 있어야 한다');
  assert.ok(issueBtn[0].includes('class="alt"'), '모달 인증서 발급 버튼은 닫기와 같은 alt 형태다');
  assert.ok(!issueBtn[0].includes('badge-cert-chip'), '모달 인증서 발급 버튼은 알약 형태가 아니다');
  const viewBtn = html.match(/<button[^>]*id="badgeViewCertBtn"[^>]*>/);
  assert.ok(viewBtn, '모달에 인증서 보기 버튼이 있어야 한다');
  assert.ok(viewBtn[0].includes('class="alt'), '모달 인증서 보기 버튼은 닫기와 같은 alt 형태다');
  assert.ok(!viewBtn[0].includes('badge-cert-chip'), '모달 인증서 보기 버튼은 알약 형태가 아니다');
  assert.ok(html.includes('data-action="closeBadgeModal">닫기</button>'), '닫기 버튼은 그대로 있다');
  // 지도·읽기 화면의 인증서 알약은 그대로 알약이다(모달만 바꾼다).
  assert.ok(statsJs.includes('readBookCertHtml'), '상세 카드·책 행은 readBookCertHtml 알약을 쓴다');
}

// --- 4) 순례 만들기: 계획 저장 옆에 말씀의 길 걷기 버튼 ---
{
  const saveAt = html.indexOf('id="planSaveBtn"');
  assert.ok(saveAt >= 0, '계획 저장 버튼이 있어야 한다');
  const walkBtn = html.match(/<button[^>]*data-action="view" data-arg="read">말씀의 길 걷기<\/button>/);
  assert.ok(walkBtn, '계획 저장 옆에 말씀의 길 걷기 버튼이 있어야 한다');
  assert.ok(walkBtn[0].includes('class="alt"'), '말씀의 길 걷기 버튼은 보조(alt) 형태다');
  assert.ok(html.indexOf('말씀의 길 걷기</button>', saveAt) < html.indexOf('id="cancelPlanEditBtn"', saveAt), '걷기 버튼은 계획 저장과 편집 취소 사이에 있다');
}

// --- 5) 범례는 없다 (점이 없어져서) ---
{
  assert.ok(!html.includes('pilgrimMapLegend'), '범례 자리는 없어야 한다');
  assert.ok(!statsJs.includes('pilgrimMapLegend'), '범례를 그리는 코드가 없어야 한다');
  assert.ok(!css.includes('.pilgrim-legend'), '범례 CSS가 없어야 한다');
  assert.ok(!css.includes('점 테두리 색'), '점 범례 문구가 없어야 한다');
}

// --- 5) 웹에서 인증서 3종이 한 줄에 보인다: 알약 줄 줄바꿈 금지 + 책 행 flex ---
{
  assert.ok(css.includes('@media(min-width:761px){.pilgrim-detail-actions{flex-wrap:nowrap}}'), '웹에서는 상세 카드 알약 줄이 줄바꿈하지 않는다');
  assert.ok(css.includes('.pilgrim-book-row{display:flex'), '책 행은 행 버튼과 인증서가 한 줄을 이룬다');
  assert.ok(css.includes('.pilgrim-book-row .read-book-cert{margin-top:0'), '책 행의 인증서는 이름 줄과 같은 높이에 있다');
}

// --- 6) setCatchUp은 통계 화면도 다시 그린다 ---
{
  const fn = extractFn(plansUi, 'setCatchUp');
  assert.ok(fn.includes('stats();'), 'setCatchUp은 통계 화면(stats)을 다시 그려야 지도 계획 카드가 바뀐다');
  assert.ok(fn.includes('renderReadPlanPreview();'), '읽기 화면 미리보기도 그대로 다시 그린다');
  assert.ok(fn.includes('dashboard();'), '홈도 그대로 다시 그린다');
}

// --- 3·5) 지도 함수 vm 검사 ---
const NAMES = ['창세기', '탈출기', '레위기', '민수기', '신명기', '여호수아기', '판관기'];
const fixtureBooks = Array.from({ length: 73 }, (_, i) => [
  NAMES[i] || ('책' + (i + 1)), 0, i === 0 ? 50 : i === 1 ? 40 : i === 2 ? 27 : 10, 'X',
]);
function fixtureChapterRead() {
  const cr = {};
  for (let c = 1; c <= 50; c++) cr['0:' + c] = true; // 창세기 완독
  for (let c = 1; c <= 5; c++) cr['1:' + c] = true; // 탈출기 5/40
  return cr;
}
const fixturePeriods = [
  { id: 1, name: '시대 1', color: '#dc2626' },
  { id: 2, name: '시대 2', color: '#16a34a' },
];
// 시대 1: 창세기 1–11장 + 탈출기 1–5장(전부 읽음). 시대 2: 레위기 1–3장(안 읽음).
const fixtureChronoRanges = [[0, 1, 11, 1], [1, 1, 5, 1], [2, 1, 3, 2]];
function baseCtx(extra) {
  return Object.assign({
    books: fixtureBooks,
    chapterRead: fixtureChapterRead(),
    verseKey: (b, c) => b + ':' + c,
    unit: () => '장',
    chLabel: (bi, ch) => fixtureBooks[bi][0] + ' ' + ch + '장',
    safe: (s) => String(s),
    eraLabelForBook: (bi) => {
      if (bi <= 4) return '모세오경';
      if (bi <= 20) return '역사서';
      return '시서와 지혜서';
    },
    getActivePlan: () => null,
    planProgress: () => ({ seq: [] }),
    planChapterDone: () => false,
    buildSeqForPlan: () => [],
    savedPlans: [],
    periods: fixturePeriods,
    chronoRanges: fixtureChronoRanges,
    $: () => null,
    readBookCertHtml: (defId, done, total) => {
      if (done < total) return '';
      return '<div class="read-book-cert"><span>CERT:' + defId + ':' + done + '/' + total + '</span></div>';
    },
  }, extra || {});
}
const MAP_FNS = [
  'pilgrimEraForBook', 'pilgrimBookDone',
  'pilgrimCurrentBook', 'pilgrimBookState', 'planBookMap', 'getBookProgress',
  'pilgrimEulo', 'pilgrimMilestone', 'pilgrimFirstUnreadChapter',
  'pilgrimDetailHtml',
  'pilgrimBookRowHtml', 'pilgrimRangeBookListHtml',
  'pilgrimChronoBookProgress', 'pilgrimChronoBookListHtml',
  'togglePilgrimRange', 'togglePilgrimPeriod',
  'pilgrimRangeProgress', 'pilgrimRangeCardHtml', 'pilgrimRangeMapInnerHtml',
  'pilgrimMapMode', 'pilgrimChronoPeriodProgress', 'pilgrimChronoPeriodLabel',
  'pilgrimChronoCardHtml', 'pilgrimChronoMapInnerHtml', 'pilgrimMapInnerHtml',
];
function loadMapFns(ctx) {
  const consts = extractBlock(statsJs, 'const PILGRIM_MAP_ROWS', 'let pilgrimSelectedBook = null;')
    + 'let pilgrimSelectedBook = null;\n';
  const fns = MAP_FNS.map((n) => extractFn(statsJs, n)).join('\n');
  vm.createContext(ctx);
  vm.runInContext(consts + fns, ctx);
  const out = {};
  for (const n of MAP_FNS) out[n] = ctx[n];
  out.__rows = vm.runInContext('PILGRIM_MAP_ROWS', ctx);
  return out;
}

// --- 5) 범위 카드에 책 점이 없다 ---
{
  const fns = loadMapFns(baseCtx());
  const card = fns.pilgrimRangeCardHtml(fns.__rows[0], 1, 1);
  assert.ok(!card.includes('pilgrim-dot'), '범위 카드에 책 점이 없어야 한다');
  assert.ok(!card.includes('pilgrim-book-dots'), '책 점 한 줄 자리가 없어야 한다');
  assert.ok(!card.includes('data-book="'), '접힌 범위 카드에는 책 선택 버튼이 없다(책 목록 행으로 선택한다)');
  assert.ok(card.includes('책 목록 보기 · 5권'), '책 목록 보기 토글은 그대로 있다');
  assert.ok(!statsJs.includes('pilgrim-dot'), '점 색을 입히는 코드가 없어야 한다');
  assert.ok(!css.includes('.pilgrim-dot{'), '점 CSS가 없어야 한다');
  assert.ok(!css.includes('.pilgrim-book-dots{'), '점 한 줄 CSS가 없어야 한다');
}

// --- 3) 연대순 카드: 이어서 읽기/통독 완료가 시대 이름 옆 하나의 알약이다 ---
{
  const fns = loadMapFns(baseCtx());
  // 시대 2(안 읽음): 금색 이어서 읽기 알약이 이름 옆에 있다.
  const p2 = fns.pilgrimChronoCardHtml(fixturePeriods[1], 1);
  assert.ok(p2.includes('이어서 읽기'), '안 읽은 시대에는 이어서 읽기 알약이 있다');
  assert.ok(p2.includes('badge-cert-chip read-cert-ready'), '이어서 읽기 알약은 상세 카드의 알약과 같은 크기·형태다');
  assert.ok(!p2.includes('pilgrim-era-cta'), '이어서 읽기 버튼을 감싸는 별도 줄이 없어야 한다');
  assert.ok(!p2.includes('통독 완료'), '안 읽은 시대에는 통독 완료 문구가 없다');
  const headAt = p2.indexOf('pilgrim-era-head');
  assert.ok(p2.indexOf('이어서 읽기', headAt) < p2.indexOf('pilgrim-era-count', headAt), '이어서 읽기 알약은 시대 이름 옆, 진도 수 앞에 있다');
  assert.ok(p2.indexOf('이어서 읽기') < p2.indexOf('책 목록 보기'), '이어서 읽기 알약은 책 목록 토글보다 위에 있다');
  // 시대 1(전부 읽음): 초록 통독 완료 알약이 같은 자리에 있다.
  const p1 = fns.pilgrimChronoCardHtml(fixturePeriods[0], 1);
  assert.ok(p1.includes('통독 완료'), '다 읽은 시대에는 통독 완료 알약이 있다');
  assert.ok(p1.includes('pilgrim-pill-done'), '통독 완료 알약은 초록 배지 색 규칙을 쓴다');
  assert.ok(!p1.includes('이어서 읽기'), '다 읽은 시대에는 이어서 읽기 문구가 없다');
  assert.ok(p1.includes('data-action="openPilgrimBook" data-book="0"'), '통독 완료 알약은 시대 첫 책(창세기)으로 이어서 읽기 액션을 쓴다');
}

// --- 3) 상세 카드: 상태 문구는 책 이름 줄과 한 줄, 막대 아래 문구는 없다 ---
{
  const fns = loadMapFns(baseCtx());
  const done = fns.pilgrimDetailHtml(0);
  assert.ok(done.includes('다 읽었습니다 · 50/50장'), '완독 상태와 장 수가 보인다');
  assert.ok(done.includes('<span class="pilgrim-detail-state">'), '상태 문구는 머리줄 안의 span이다(별도 상태 줄이 아니다)');
  assert.ok(!done.includes('<p class="pilgrim-detail-state">'), '상태 문구를 별도 줄로 두지 않는다');
  assert.ok(done.indexOf('pilgrim-detail-state') > done.indexOf('창세기'), '상태 문구는 책 이름 뒤에 있다');
  assert.ok(done.indexOf('pilgrim-detail-state') < done.indexOf('pilgrim-detail-actions'), '상태 문구는 알약 줄 앞에 있다');
  assert.ok(!done.includes('pilgrim-detail-plan'), '계획/누적 둘 다 표시 줄이 없어야 한다');
  assert.ok(!css.includes('.pilgrim-detail-plan{'), '계획/누적 둘 다 표시 줄 CSS가 없어야 한다');
  const todo = fns.pilgrimDetailHtml(2);
  assert.ok(todo.includes('아직 읽지 않았습니다 · 0/27장 · 0%'), '안 읽은 책도 상태 문구가 이름 줄과 한 줄이다');
  assert.ok(todo.includes('<span class="pilgrim-detail-state">'), '안 읽은 책도 상태 문구는 머리줄 안의 span이다');
}
