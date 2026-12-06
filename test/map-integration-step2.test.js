'use strict';
// 순례 지도 통합 2단계 — 범위·시대 카드 펼치기 + 진행 중 카드 정리 (설계서 4.3·4.4절).
// - 범위 카드와 시대 카드에 "책 목록 보기" 토글을 둔다. 펼치면 그 범위·시대의
//   책 목록이 나온다. 각 행은 현황 행과 같은 형태다(책 이름·n/m장 · %·막대·
//   통독 완료 칩·인증서 버튼). 행을 누르면 상세 카드가 그 책을 표시한다.
// - 진행 중 카드의 책별 진도 행을 삭제한다. 오늘 목록은 남기고, "지도에서 보기"
//   버튼을 둔다. 누르면 순례 지도로 이동해 해당 계획의 첫 미완독 책을 표시한다.
// E2E 동작은 test/ui-smoke.spec.js에서 CI가 확인한다.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const statsJs = read('js/stats.js');
const plansUi = read('js/plans-ui.js');
const appJs = read('js/app.js');
const css = require('./css-all').readCss();
const sw = read('sw.js');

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
// 73권 더미: 앞 세 권만 실제 이름·장 수, 나머지는 10장짜리.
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
// 시대 1: 창세기 1–11장 + 탈출기 1–5장. 시대 2: 레위기 1–3장.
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
    // 실제 readBookCertHtml과 같은 조건: 완독 책만 발급/보기 알약을 낸다.
    readBookCertHtml: (defId, done, total) => {
      if (done < total) return '';
      return '<div class="read-book-cert"><button type="button" class="badge-cert-chip read-cert-ready">인증서 발급</button></div>';
    },
  }, extra || {});
}
const MAP_FNS = [
  'pilgrimEraForBook', 'pilgrimBookDone',
  'pilgrimCurrentBook', 'pilgrimBookState', 'planBookMap', 'getBookProgress',
  'pilgrimEulo', 'pilgrimMilestone', 'pilgrimFirstUnreadChapter',
  'pilgrimBookRowHtml', 'pilgrimRangeBookListHtml',
  'pilgrimChronoBookProgress', 'pilgrimChronoBookListHtml',
  'togglePilgrimRange', 'togglePilgrimPeriod',
  'pilgrimRangeProgress', 'pilgrimRangeCardHtml', 'pilgrimRangeMapInnerHtml',
  'pilgrimMapMode', 'pilgrimChronoPeriodProgress', 'pilgrimChronoPeriodLabel',
  'pilgrimChronoCardHtml', 'pilgrimChronoMapInnerHtml', 'pilgrimMapInnerHtml',
  'renderPilgrimMap',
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

// --- 1) 범위 카드는 처음에는 접혀 있다 ---
{
  const fns = loadMapFns(baseCtx());
  const card = fns.pilgrimRangeCardHtml(fns.__rows[0], 1, 1);
  assert.ok(card.includes('1/5권 읽음 · 다음 책 탈출기'), '카드에 n/m권 읽음 · 다음 책');
  assert.equal((card.match(/data-book="/g) || []).length, 0, '접힌 범위 카드에 책 점이 없다');
  assert.ok(card.includes('책 목록 보기 · 5권'), '처음에는 책 목록 보기 토글');
  assert.ok(card.includes('data-action="togglePilgrimRange"'), '토글은 펼치기 액션');
  assert.ok(card.includes('aria-expanded="false"'), '처음에는 접힌 상태');
  assert.ok(!card.includes('pilgrim-book-list'), '처음에는 책 목록이 없다');
  assert.ok(!card.includes('data-book="'), '접힌 범위 카드에는 책 선택 버튼이 없다(책 점은 없앤다)');
}

// --- 2) 토글하면 책 목록이 펼쳐진다. 행은 현황 행과 같은 형태 ---
{
  const fns = loadMapFns(baseCtx());
  fns.togglePilgrimRange('pentateuch');
  const card = fns.pilgrimRangeCardHtml(fns.__rows[0], 1, 1);
  assert.ok(card.includes('책 목록 접기'), '펼친 뒤에는 접기 토글');
  assert.ok(card.includes('aria-expanded="true"'), '펼친 상태');
  assert.equal((card.match(/<div class="pilgrim-book-row/g) || []).length, 5, '모세오경 책 행 5개');
  assert.ok(card.includes('창세기'), '첫 행은 창세기');
  assert.ok(card.includes('50/50 · 100%'), '창세기는 50/50 · 100%');
  assert.ok(card.includes('통독 완료'), '다 읽은 책에는 통독 완료 칩');
  assert.ok(card.includes('인증서 발급'), '다 읽은 책에는 인증서 버튼');
  assert.ok(card.includes('5/40 · 13%'), '탈출기는 5/40 · 13%');
  assert.ok(card.includes('0/27 · 0%'), '레위기는 0/27 · 0%');
  assert.ok(card.includes('data-action="selectPilgrimBook" data-book="1"'), '행은 상세 카드 표시 액션');
  // 인증서 버튼은 행 버튼 밖에 있다(버튼 안에 버튼을 넣지 않는다).
  const firstRow = card.indexOf('<div class="pilgrim-book-row');
  const genesisRow = card.slice(firstRow, card.indexOf('<div class="pilgrim-book-row', firstRow + 1));
  assert.ok(genesisRow.indexOf('인증서 발급') > genesisRow.indexOf('</button>'), '인증서 버튼은 행 버튼 밖에 있다');
  // 다시 접는다.
  fns.togglePilgrimRange('pentateuch');
  const folded = fns.pilgrimRangeCardHtml(fns.__rows[0], 1, 1);
  assert.ok(!folded.includes('pilgrim-book-list'), '다시 접으면 책 목록이 없다');
}

// --- 3) 시대 카드도 펼친다. 행 값은 시대 분량 기준 ---
{
  const fns = loadMapFns(baseCtx());
  const folded = fns.pilgrimChronoCardHtml(fixturePeriods[0], 1);
  assert.ok(folded.includes('책 목록 보기 · 2권'), '시대 1은 책 2권');
  assert.ok(!folded.includes('pilgrim-book-list'), '처음에는 책 목록이 없다');
  fns.togglePilgrimPeriod(1);
  const card = fns.pilgrimChronoCardHtml(fixturePeriods[0], 1);
  assert.equal((card.match(/<div class="pilgrim-book-row/g) || []).length, 2, '시대 1 책 행 2개');
  assert.ok(card.includes('11/11 · 100%'), '창세기 시대 분량 11/11');
  assert.ok(card.includes('5/5 · 100%'), '탈출기 시대 분량 5/5');
  // 시대 분량은 다 읽었지만 탈출기 책 자체는 5/40이라 인증서 버튼은 창세기에만 있다.
  assert.equal((card.match(/인증서 발급/g) || []).length, 1, '인증서 버튼은 책 전체를 다 읽은 창세기에만 있다');
  assert.ok(card.includes('이 시대 본문을 모두 읽었습니다'), '시대 분량을 다 읽었으면 완료 문구가 뜬다');
  const p2 = fns.pilgrimChronoCardHtml(fixturePeriods[1], 1);
  assert.ok(p2.includes('다음 본문'), '시대 카드의 다음 본문은 그대로 둔다');
  assert.ok(p2.includes('이어서 읽기'), '다음 본문이 있으면 이어서 읽기 버튼이 있다');
  fns.togglePilgrimPeriod(2);
  const p2open = fns.pilgrimChronoCardHtml(fixturePeriods[1], 1);
  assert.ok(p2open.includes('0/3 · 0%'), '레위기 시대 분량 0/3');
  assert.ok(!p2open.includes('통독 완료'), '시대 분량을 안 읽었으면 통독 완료 칩이 없다');
}

// --- 4) 진행 중 카드: 책별 행은 없고 오늘 목록과 지도에서 보기가 있다 ---
{
  const boxEl = { innerHTML: '' };
  const labelEl = { textContent: '' };
  const plan = { id: 'p1', name: '검증용', planType: 'customBooks', start: '2026-12-06', days: 365, skipSundays: false, paceMode: 'fixed' };
  const ctx = {
    $: (id) => (id === 'planItemProgress' ? boxEl : id === 'planProgressLabel' ? labelEl : null),
    savedPlans: [plan],
    books: fixtureBooks,
    safe: (s) => String(s),
    verseKey: (b, c) => b + ':' + c,
    planChapterDone: () => false,
    planProgress: () => ({
      done: 2, total: 50, pct: 4, day: 1, endStr: '2027-12-05', baseEndStr: '2027-12-05',
      extensionDays: 0, status: '진행 중 · 1일차', backlog: [], skipped: 0,
      seq: [{ book: 0, chapter: 1 }, { book: 0, chapter: 2 }],
    }),
    planOtNtProgress: () => ({ otD: 2, otT: 50, otP: 4, ntD: 0, ntT: 0, ntP: 0 }),
    todayItemsForPlan: () => [{ label: '창세기 3장', done: false }],
    planTypeLabel: () => '전체통독',
    planPaceMode: () => 'fixed',
  };
  vm.createContext(ctx);
  vm.runInContext(extractFn(plansUi, 'planSummaryHtml'), ctx);
  vm.runInContext(extractFn(plansUi, 'renderPlanItemProgress'), ctx);
  vm.runInContext('renderPlanItemProgress()', ctx);
  assert.ok(boxEl.innerHTML.includes('지도에서 보기'), '진행 중 카드에 지도에서 보기 버튼');
  assert.ok(boxEl.innerHTML.includes('data-action="viewPilgrimMapForPlan"'), '지도에서 보기는 순례 지도 이동 액션');
  assert.ok(boxEl.innerHTML.includes('오늘 목록'), '오늘 목록 접기는 남는다');
  assert.ok(boxEl.innerHTML.includes('오늘</b> · 창세기 3장'), '오늘 목록 내용이 있다');
  assert.ok(!boxEl.innerHTML.includes('stats-book-row'), '책별 진도 행은 없다');
  assert.ok(!boxEl.innerHTML.includes('책별 진도'), '책별 진도 접기는 없다');
  assert.ok(plansUi.includes('function viewPilgrimMapForPlan('), '지도에서 보기 함수가 있다');
  assert.ok(!plansUi.includes('stats-book-row'), '진행 중 카드에 책별 행 렌더링이 없다');
  assert.ok(appJs.includes('viewPilgrimMapForPlan:'), 'ACTIONS에 지도에서 보기 연결이 있다');
  assert.ok(appJs.includes('togglePilgrimRange:'), 'ACTIONS에 범위 펼치기 연결이 있다');
  assert.ok(appJs.includes('togglePilgrimPeriod:'), 'ACTIONS에 시대 펼치기 연결이 있다');
}

// --- 5) 지도에서 보기: 해당 계획의 첫 미완독 책을 선택해 순례 지도로 간다 ---
{
  const plan = { id: 'p1', planType: 'customBooks' };
  const selected = [];
  const viewed = [];
  const ctx = {
    savedPlans: [plan],
    buildSeqForPlan: () => [{ book: 1, chapter: 1 }, { book: 1, chapter: 2 }],
    planChapterDone: (pid, key) => key === '1:1',
    verseKey: (b, c) => b + ':' + c,
    pilgrimCurrentBook: () => 5,
    selectPilgrimBook: (bi) => { selected.push(bi); },
    view: (id) => { viewed.push(id); },
  };
  vm.createContext(ctx);
  vm.runInContext(extractFn(plansUi, 'viewPilgrimMapForPlan'), ctx);
  vm.runInContext("viewPilgrimMapForPlan('p1')", ctx);
  assert.deepEqual(selected, [1], '계획의 첫 미완독 분량 책(탈출기)을 선택한다');
  assert.deepEqual(viewed, ['stats'], '순례 지도 화면으로 이동한다');
  // 계획 분량을 다 읽었으면 지금 위치로 떨어진다.
  const ctx2 = Object.assign({}, ctx, { planChapterDone: () => true });
  const selected2 = [];
  ctx2.selectPilgrimBook = (bi) => { selected2.push(bi); };
  vm.createContext(ctx2);
  vm.runInContext(extractFn(plansUi, 'viewPilgrimMapForPlan'), ctx2);
  vm.runInContext("viewPilgrimMapForPlan('p1')", ctx2);
  assert.deepEqual(selected2, [5], '계획 분량을 다 읽었으면 지금 위치를 보여준다');
}

// --- 6) 소스 연결 + CSS ---
assert.ok(statsJs.includes('function pilgrimBookRowHtml('), '책 행 함수가 있다');
assert.ok(statsJs.includes('function pilgrimChronoBookProgress('), '시대 책별 분량 함수가 있다');
assert.ok(statsJs.includes('function togglePilgrimRange('), '범위 펼치기 함수가 있다');
assert.ok(statsJs.includes('function togglePilgrimPeriod('), '시대 펼치기 함수가 있다');
assert.ok(css.includes('.pilgrim-era-toggle{'), '펼치기 토글 CSS가 있다');
assert.ok(css.includes('.pilgrim-book-list{'), '책 목록 CSS가 있다');
assert.ok(css.includes('main button.pilgrim-book-row-btn{'), '책 행 버튼 CSS가 있다(다크 버튼 규칙을 이기는 명시도)');

// --- 7) 캐시 버전과 테스트 연결 ---
assert.match(sw, /CACHE_VERSION = 'v136-map-fixes'/, 'CACHE_VERSION은 v136-map-fixes');
assert.ok(read('scripts/run-tests.js').includes('test/map-integration-step2.test.js'), '신규 테스트를 npm test 실행기 목록에 연결한다');

console.log('map-integration-step2 tests: OK (range/period expand, plan card, view map)');
