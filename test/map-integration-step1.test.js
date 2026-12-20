'use strict';
// 순례 지도 통합 1단계 — 책별 진도 모델 + 지도 상세 흡수 (설계서 3·4.1·4.2절).
// - getBookProgress(bi): 누적 기록(chapterRead) 기준 + 활성 계획 오버레이.
//   "이 책을 다 읽었나"의 정본은 누적 기록이라 state는 누적 기준으로 정하고,
//   표시 기준(done/total·pct)은 계획 진도를 쓴다. 누적과 다르면 둘 다 돌려준다.
// - 지도 상세 카드: 진도 막대·%·계획/누적 둘 다 표시·인증서 버튼을 흡수한다.
//   인증서 버튼은 누적 기준(cumDone/cumTotal)으로 그린다(발급 조건이 누적 기준).
// - '나의 성경 통독 현황' 카드와 renderStatsBooksStatus()를 삭제한다.
// E2E 동작은 test/ui-smoke.spec.js에서 CI가 확인한다.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const statsJs = read('js/stats.js');
const html = read('index.html');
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
function baseCtx(extra) {
  return Object.assign({
    books: fixtureBooks,
    chapterRead: fixtureChapterRead(),
    verseKey: (b, c) => b + ':' + c,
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
    // 실제 readBookCertHtml과 같은 조건: 완독 책만 발급/보기 알약을 낸다.
    readBookCertHtml: (defId, done, total) => {
      if (done < total) return '';
      return '<div class="read-book-cert"><span>CERT:' + defId + ':' + done + '/' + total + '</span></div>';
    },
  }, extra || {});
}
// vm에서 만든 객체는 프로토타입이 달라 deepEqual이 실패하므로 JSON으로 비교한다.
function eqJson(a, b, msg) {
  assert.deepEqual(JSON.parse(JSON.stringify(a)), b, msg);
}
const MODEL_FNS = [
  'pilgrimEraForBook', 'pilgrimBookDone',
  'pilgrimCurrentPlan', 'pilgrimCurrentBook', 'pilgrimBookState', 'planBookMap', 'getBookProgress',
  'pilgrimBookRowHtml', 'pilgrimRangeProgress',
];
function loadFns(ctx) {
  const consts = extractBlock(statsJs, 'const PILGRIM_MAP_ROWS', 'let pilgrimSelectedBook = null;')
    + 'let pilgrimSelectedBook = null;\n';
  const fns = MODEL_FNS.map((n) => extractFn(statsJs, n)).join('\n');
  vm.createContext(ctx);
  vm.runInContext(consts + fns, ctx);
  const out = {};
  for (const n of MODEL_FNS) out[n] = ctx[n];
  out.__rows = vm.runInContext('PILGRIM_MAP_ROWS', ctx);
  return out;
}

// --- 1) 계획이 없으면 누적 그대로 ---
{
  const fns = loadFns(baseCtx());
  eqJson(fns.getBookProgress(0), {
    book: 0, done: 50, total: 50, pct: 100, state: 'done',
    inPlan: false, planDone: 0, planTotal: 0, cumDone: 50, cumTotal: 50, certDefId: 'book_0',
  }, '계획이 없으면 창세기는 누적 50/50');
  eqJson(fns.getBookProgress(1), {
    book: 1, done: 5, total: 40, pct: 13, state: 'current',
    inPlan: false, planDone: 0, planTotal: 0, cumDone: 5, cumTotal: 40, certDefId: 'book_1',
  }, '계획이 없으면 탈출기는 누적 5/40 · 지금 읽는 책');
  assert.equal(fns.getBookProgress(2).state, 'unread', '계획이 없으면 레위기는 아직 안 읽은 책');
}

// --- 2) 계획에 든 책은 계획 진도를 표시하고, 누적과 다르면 둘 다 돌려준다 ---
{
  const plan = { id: 'p1', planType: 'customBooks' };
  const seq = [
    { book: 1, chapter: 1 }, { book: 1, chapter: 2 }, { book: 1, chapter: 3 },
    { book: 2, chapter: 1 },
  ];
  const ctx = baseCtx({
    getActivePlan: () => plan,
    planProgress: () => ({ seq }),
    planChapterDone: (pid, key) => key === '1:1' || key === '1:2',
  });
  const f = loadFns(ctx);
  const m1 = f.getBookProgress(1);
  assert.equal(m1.inPlan, true, '탈출기는 활성 계획에 든다');
  assert.equal(m1.done, 2, '표시 기준은 계획 진도(2장)');
  assert.equal(m1.total, 3, '표시 전체는 계획 분량(3장)');
  assert.equal(m1.pct, 67, '표시 %는 계획 기준(2/3)');
  assert.equal(m1.planDone, 2, '계획 읽은 장');
  assert.equal(m1.planTotal, 3, '계획 전체 장');
  assert.equal(m1.cumDone, 5, '누적 읽은 장');
  assert.equal(m1.cumTotal, 40, '누적 전체 장');
  assert.equal(m1.state, 'current', '완독 여부의 정본은 누적이라 계획 2/3이어도 done이 아니다');
  const m2 = f.getBookProgress(2);
  assert.equal(m2.done, 0, '레위기 계획 진도 0장');
  assert.equal(m2.total, 1, '레위기 계획 분량 1장');
  assert.equal(m2.state, 'unread', '레위기는 아직 안 읽은 책');
  const m0 = f.getBookProgress(0);
  assert.equal(m0.inPlan, false, '창세기는 계획에 없으면 누적만 본다');
  assert.equal(m0.done, 50, '계획 밖의 책은 누적 50장');
  assert.equal(m0.total, 50, '계획 밖의 책은 누적 전체 50장');
  assert.equal(m0.state, 'done', '계획 밖의 책도 누적 완독이면 done');
}

// --- 3) 계획만 다 읽었어도 누적 미완독이면 통독 완료가 아니고 인증서 버튼도 없다 ---
{
  const plan = { id: 'p1', planType: 'customBooks' };
  const ctx = baseCtx({
    getActivePlan: () => plan,
    planProgress: () => ({ seq: [{ book: 1, chapter: 1 }, { book: 1, chapter: 2 }, { book: 1, chapter: 3 }] }),
    planChapterDone: () => true,
  });
  const f = loadFns(ctx);
  const m = f.getBookProgress(1);
  assert.equal(m.planDone, 3, '계획은 3/3장');
  assert.equal(m.pct, 100, '계획 기준 100%');
  assert.equal(m.state, 'current', '누적 5/40이라 통독 완료가 아니다');
  const row = f.pilgrimBookRowHtml(m, null);
  assert.ok(row.includes('3/3 · 100%'), '책 행에 계획 진도·%');
  assert.ok(!row.includes('계획 3/3장 · 누적 5/40장'), '계획/누적 둘 다 표시 줄은 없앤다(막대 아래 문구 없음)');
  assert.ok(!row.includes('CERT:'), '계획만 다 읽은 책에는 인증서 버튼이 없다(누적 기준)');
  assert.ok(!row.includes('통독 완료'), '계획만 다 읽은 책에는 통독 완료 문구가 없다');
}

// --- 4) 책 행이 통독 현황 행을 흡수한다: 진도 막대·%·인증서 버튼 ---
{
  const fns = loadFns(baseCtx());
  const done = fns.pilgrimBookRowHtml(fns.getBookProgress(0), null);
  assert.ok(done.includes('50/50 · 100%'), '완독 책 행에 장 수·%');
  assert.ok(done.includes('<div class="progress"><span data-pct="100" class="progress-fill"></span></div>'), '책 행에 진도 막대');
  assert.ok(done.includes('CERT:book_0:50/50'), '완독 책은 인증서 알약(누적 기준)');
  assert.ok(!done.includes('pilgrim-detail-plan'), '계획/누적 둘 다 표시 줄은 없어야 한다(막대 아래 문구 없음)');
  const cur = fns.pilgrimBookRowHtml(fns.getBookProgress(1), null);
  assert.ok(cur.includes('5/40 · 13%'), '읽는 중인 책 행에 장 수·%');
  assert.ok(cur.includes('data-pct="13"'), '읽는 중인 책 진도 막대 %');
  assert.ok(!cur.includes('CERT:'), '미완독 책에는 인증서 알약이 없다');
}

// --- 5) 범위 진도는 모델을 합산해도 숫자가 같다 ---
{
  const fns = loadFns(baseCtx());
  eqJson(
    fns.pilgrimRangeProgress(fns.__rows[0]),
    { doneBooks: 1, totalBooks: 5, nextBook: 1 },
    '모세오경 1/5권 · 다음 책 탈출기',
  );
  const plan = { id: 'p1', planType: 'customBooks' };
  const ctx = baseCtx({
    getActivePlan: () => plan,
    planProgress: () => ({ seq: [{ book: 1, chapter: 1 }, { book: 1, chapter: 2 }, { book: 1, chapter: 3 }] }),
    planChapterDone: () => true,
  });
  const f = loadFns(ctx);
  eqJson(
    f.pilgrimRangeProgress(f.__rows[0]),
    { doneBooks: 1, totalBooks: 5, nextBook: 1 },
    '계획이 있어도 범위 진도는 누적 기준이라 같다',
  );
}

// --- 6) 통독 현황은 삭제됐다 ---
assert.ok(!html.includes('id="statsBooksStatus"'), '순례 지도 화면에 통독 현황 자리가 없다');
assert.ok(!html.includes('<h3 class="m-0">나의 성경 통독 현황</h3>'), '순례 지도 화면에 통독 현황 제목이 없다');
assert.ok(!statsJs.includes('function renderStatsBooksStatus(){'), '통독 현황 렌더링 함수는 없다');
assert.ok(!statsJs.includes('statsBooksStatus'), 'stats.js에 통독 현황 참조가 없다');
assert.ok(statsJs.includes('function getBookProgress('), '책별 진도 모델이 있다');
assert.ok(statsJs.includes('function planBookMap('), '계획 책별 집계 함수가 있다');
assert.ok(!css.includes('.pilgrim-detail-plan{'), '계획/누적 둘 다 표시 줄 CSS가 없어야 한다');

// --- 7) 캐시 버전과 테스트 연결 ---
assert.match(sw, /CACHE_VERSION = 'v208-today-note-web-simplify'/, 'CACHE_VERSION은 v137-map-cert-labels');
assert.ok(read('scripts/run-tests.js').includes('test/map-integration-step1.test.js'), '신규 테스트를 npm test 실행기 목록에 연결한다');

console.log('map-integration-step1 tests: OK (model, row absorb, range sum, status removed)');
