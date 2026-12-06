'use strict';
// 순례 지도 상세 카드 알약 버튼 + 홈 오늘의 말씀 보기 노란색 알약.
// - 상세 카드: 책 이름 옆에 이어서 읽기/통독 완료 알약 + 인증서 발급/보기 알약.
//   네 알약은 통독 현황 행의 알약(.badge-cert-chip)과 같은 크기·형태다.
//   다 읽은 책의 '통독 완료' 버튼도 이어서 읽기 액션을 쓴다(다 읽은 책은
//   1장부터 다시 읽는다). 인증서 알약은 통독 현황 행과 같은
//   readBookCertHtml을 쓴다(완독 책만 발급/보기 버튼이 생긴다).
// - 홈 오늘의 말씀 보기: 노란색(#C9A227)으로 채운 알약. 둥글기(999px)와
//   지금 크기(전역 alt 버튼의 40px·10px 14px)는 그대로 둔다.
// E2E 동작은 test/ui-smoke.spec.js에서 CI가 확인한다.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const css = require('./css-all').readCss();
const statsJs = read('js/stats.js');
const homeCss = read('css/home.css');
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
    unit: (bi) => (fixtureBooks[bi][3] === 'Ps' ? '편' : '장'),
    chLabel: (bi, ch) => fixtureBooks[bi][0] + ' ' + ch + (fixtureBooks[bi][3] === 'Ps' ? '편' : '장'),
    safe: (s) => String(s),
    eraLabelForBook: (bi) => {
      if (bi <= 4) return '모세오경';
      if (bi <= 20) return '역사서';
      return '시서와 지혜서';
    },
    getActivePlan: () => null,
    buildSeqForPlan: () => [],
    planProgress: () => ({ seq: [] }),
    planChapterDone: () => false,
    savedPlans: [],
    // 실제 readBookCertHtml과 같은 조건: 완독 책만 발급/보기 알약을 낸다.
    readBookCertHtml: (defId, done, total) => {
      if (done < total) return '';
      return '<div class="read-book-cert"><span>CERT:' + defId + ':' + done + '/' + total + '</span></div>';
    },
  }, extra || {});
}
const DETAIL_FNS = [
  'pilgrimEraForBook', 'pilgrimBookDone', 'pilgrimCurrentBook',
  'pilgrimBookState', 'planBookMap', 'getBookProgress', 'pilgrimDetailHtml',
];
function loadDetailFns(ctx) {
  const consts = extractBlock(statsJs, 'const PILGRIM_MAP_ROWS', 'let pilgrimSelectedBook = null;')
    + 'let pilgrimSelectedBook = null;\n';
  const fns = DETAIL_FNS.map((n) => extractFn(statsJs, n)).join('\n');
  vm.createContext(ctx);
  vm.runInContext(consts + fns, ctx);
  const out = {};
  for (const n of DETAIL_FNS) out[n] = ctx[n];
  return out;
}

const fns = loadDetailFns(baseCtx());

// --- 1) 다 읽은 책: '통독 완료' 알약 + 인증서 알약, 이어서 읽기 액션 유지 ---
{
  const done = fns.pilgrimDetailHtml(0);
  assert.ok(done.includes('모세오경'), '상세 카드에 범위 이름');
  assert.ok(done.includes('창세기'), '상세 카드에 책 이름');
  assert.ok(done.includes('다 읽었습니다 · 50/50장'), '완독 상태와 장 수');
  assert.ok(done.includes('통독 완료'), '다 읽은 책은 통독 완료 알약');
  assert.ok(done.includes('badge-cert-chip read-cert-done'), '통독 완료 알약은 현황 알약과 같은 크기');
  assert.ok(done.includes('pilgrim-pill-done'), '통독 완료 알약은 현황의 초록 배지와 같은 색 규칙을 쓴다');
  assert.ok(done.includes('data-action="openPilgrimBook" data-book="0"'), '통독 완료 버튼도 이어서 읽기 액션');
  assert.ok(!done.includes('이어서 읽기'), '다 읽은 책에는 이어서 읽기 문구가 없다');
  assert.ok(done.includes('CERT:book_0:50/50'), '완독 책은 인증서 알약(readBookCertHtml)을 낸다');
  assert.ok(done.includes('pilgrim-detail-head'), '책 이름과 알약을 한 줄로 묶는다');
  assert.ok(done.includes('pilgrim-detail-actions'), '알약 줄이 있다');
}

// --- 2) 읽는 중인 책·안 읽은 책: '이어서 읽기' 알약, 인증서 알약 없음 ---
{
  const cur = fns.pilgrimDetailHtml(1);
  assert.ok(cur.includes('지금 읽는 책입니다 · 5/40장'), '읽는 중인 책 상태');
  assert.ok(cur.includes('이어서 읽기'), '읽는 중인 책은 이어서 읽기 알약');
  assert.ok(cur.includes('badge-cert-chip read-cert-ready'), '이어서 읽기 알약은 현황 알약과 같은 크기');
  assert.ok(cur.includes('data-action="openPilgrimBook" data-book="1"'), '이어서 읽기 액션');
  assert.ok(!cur.includes('통독 완료'), '읽는 중인 책에는 통독 완료 문구가 없다');
  assert.ok(!cur.includes('CERT:'), '미완독 책에는 인증서 알약이 없다');
  const todo = fns.pilgrimDetailHtml(2);
  assert.ok(todo.includes('아직 읽지 않았습니다 · 0/27장'), '아직 안 읽은 책 상태');
  assert.ok(todo.includes('이어서 읽기'), '안 읽은 책도 이어서 읽기 알약');
}

// --- 3) 소스 연결: 인증서 발급 버튼이 바로 동작하게 증표 수여를 먼저 한다 ---
assert.ok(statsJs.includes("readBookCertHtml('book_'+bi"), '상세 카드가 통독 현황 행과 같은 인증서 알약을 쓴다');
assert.ok(
  extractFn(statsJs, 'renderPilgrimMapDetail').includes("if(typeof checkBadgeAwards==='function') checkBadgeAwards();"),
  '상세 카드 렌더 전에 완료된 권의 증표를 먼저 수여한다',
);

// --- 4) CSS: 알약 줄 배치 + 홈 오늘의 말씀 보기 노란색 알약 ---
for (const cls of ['.pilgrim-detail-head{', '.pilgrim-detail-actions{']) {
  assert.ok(css.includes(cls), 'CSS에 ' + cls + ' 규칙이 있다');
}
assert.ok(css.includes('.pilgrim-detail-actions .read-book-cert{margin-top:0}'), '알약 줄 안의 인증서 알약 여백을 0으로 한다');
assert.ok(css.includes('main button.badge-cert-chip.read-cert-done.pilgrim-pill-done{color:var(--ok-text)}'), '통독 완료 알약은 초록색이다(인증서 보기 버튼의 금색과 구분)');
const pillStart = homeCss.indexOf('main .home-hero button.home-word-pill{');
assert.ok(pillStart >= 0, '홈 오늘의 말씀 알약 규칙은 전역 alt 규칙을 이기는 명시도여야 한다');
const pillRule = homeCss.slice(pillStart, homeCss.indexOf('}', pillStart));
assert.ok(pillRule.includes('background:#C9A227'), '오늘의 말씀 보기는 노란색으로 채운다');
assert.ok(pillRule.includes('border-radius:999px'), '오늘의 말씀 보기는 알약 둥글기를 유지한다');
assert.ok(pillRule.includes('color:#16233C'), '오늘의 말씀 보기 글자는 남색이다');
assert.ok(!pillRule.includes('min-height'), '오늘의 말씀 보기 크기는 전역 alt 버튼 규칙에 맡긴다(지금 크기 유지)');
assert.ok(homeCss.includes('main .home-hero button.home-word-pill:hover'), '다크에서 alt 호버가 금색을 덮지 않게 호버 규칙도 둔다');

// --- 5) 캐시 버전과 테스트 연결 ---
assert.match(sw, /CACHE_VERSION = 'v135-map-step4'/, 'CACHE_VERSION은 v135-map-step4');
assert.ok(read('scripts/run-tests.js').includes('test/pilgrim-detail-pill-buttons.test.js'), '신규 테스트를 npm test 실행기 목록에 연결한다');
