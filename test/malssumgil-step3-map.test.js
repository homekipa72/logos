'use strict';
// 말씀의 길 UI 변경 3단계(순례 지도 · 통독 현황 A) + 6단계(범위별 진도).
// 6단계에서 한 줄 뱀 지도(73권을 금선 곡선 하나로 잇는 구조)를 없애고 범위별
// 진도 카드로 바꿨다: 범위 8개마다 카드(범위 이름 + 시대 색 점 + 진행 막대 +
// "n/m권 읽음 · 다음 책" + 책 점 한 줄). 이정표 문구·이어서 읽기는 그대로 둔다.
// 진도 데이터는 그대로 쓴다(책별 완료=전역 통독 기록, 현재 위치=
// 활성 계획의 첫 미완독 분량). 홈의 오늘의 순례·걷기 버튼, 증표함·인증서함,
// 읽기 화면, 글꼴 바는 건드리지 않는다. 상세 카드는 인증서 문구·버튼 정리에서
// 없앴다(책 행을 누르면 바로 읽기 화면으로 간다). E2E 동작은 test/ui-smoke.spec.js에서
// CI가 확인한다.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const css = require('./css-all').readCss();
const statsJs = read('js/stats.js');
const appJs = read('js/app.js');
const guideJs = read('js/guide.js');
const sw = read('sw.js');
const pkg = read('package.json');
const spec = read('test/ui-smoke.spec.js');

const statsSection = html.slice(html.indexOf('<section id="stats"'), html.indexOf('</section>', html.indexOf('<section id="stats"')));

// --- 1) 현황 화면은 "나의 순례 지도"가 되고, 네비 문구도 바뀐다 ---
assert.match(statsSection, /<h1 class="h1" tabindex="-1" id="statsTitle">말씀의 길 순례 지도<\/h1>/, '통독 현황 화면 제목은 프로그램별 순례 지도');
assert.ok(html.includes('<button type="button" data-v="stats">순례 지도</button>'), '사이드 네비 문구는 순례 지도');
assert.ok(!html.includes('<nav class="bottom-nav"'), '하단 메뉴는 없다 (v197)');
assert.ok(!html.includes('<span class="nav-label">통계</span>'), '옛 통계 문구가 남지 않는다');
assert.ok(html.includes('id="stats"'), '섹션 id는 stats 그대로 둔다(라우팅·테스트 유지)');
assert.ok(guideJs.includes("title:'순례 지도'"), '말씀의 길 안내 04번 주제도 순례 지도로 맞춘다');

// --- 2) 지도 뼈대가 있고, 기존 통계 내용은 아래에 그대로 둔다 ---
assert.ok(statsSection.includes('id="pilgrimMapMilestone"'), '이정표 문구 자리가 있다');
assert.ok(statsSection.includes('id="pilgrimMap"'), '지도 자리가 있다');
assert.ok(!statsSection.includes('id="pilgrimMapDetail"'), '상세 카드 자리는 없어야 한다');
assert.ok(statsSection.includes('73권 · 여덟 범위'), '지도에 73권·여덟 범위 안내가 있다');
for (const id of ['planItemProgress', 'weeklySummary', 'backupReminder']) {
  assert.ok(statsSection.includes('id="' + id + '"'), '순례 지도 내용(' + id + ')은 그대로 둔다');
}
for (const id of ['overallRing', 'testamentProgress', 'verseHistory']) {
  assert.ok(!statsSection.includes('id="' + id + '"'), '전체 누적 내용(' + id + ')은 순례 지도에서 뺀다');
  assert.ok(html.includes('id="' + id + '"'), '전체 누적 내용(' + id + ')은 환경 설정에 둔다');
}
/* 6단계: 범위 카드마다 얇은 진행 막대가 있다. 뱀 지도의 "지도 카드 안에 굵은
 * 진행 바를 두지 않는다"는 옛 단언은 범위별 지도에서는 맞지 않아 뺀다. */
assert.ok(statsSection.includes('id="pilgrimMapSubtitle"'), '지도 부제(73권·여덟 범위 / 12시대·핵심 본문) 자리가 있다');

// --- 3) CSS: 범위 카드·막대 문법 (책 점과 범례는 없앤다) ---
for (const cls of ['.pilgrim-map{', '.pilgrim-era-card{', '.pilgrim-era-head{', '.pilgrim-era-bar{', '.pilgrim-milestone{']) {
  assert.ok(css.includes(cls), 'CSS에 ' + cls + ' 규칙이 있다');
}
for (const cls of ['.pilgrim-book-dots{', '.pilgrim-dot{', '.pilgrim-legend{', '.pilgrim-detail{']) {
  assert.ok(!css.includes(cls), 'CSS에 책 점·범례·상세 카드 규칙이 남지 않는다: ' + cls);
}
/* 6단계: 뱀 금선(svg 경로·점선·라벨 절대 배치) 규칙은 남지 않는다. */
for (const cls of ['.pilgrim-svg{', '.pilgrim-route{', '.pilgrim-traveled{', '.pilgrim-range{']) {
  assert.ok(!css.includes(cls), 'CSS에 뱀 지도 규칙이 남지 않는다: ' + cls);
}
assert.ok(!css.includes('aspect-ratio:360/520'), '지도 종횡비(360/520) 규칙은 남지 않는다');

// --- 4) stats.js: 범위·시대 색·함수, 현황 진입에서 지도를 그린다 ---
assert.ok(statsJs.includes('function renderPilgrimMap(){'), '순례 지도 렌더가 있다');
assert.ok(statsJs.includes('renderPilgrimMap();'), 'stats()가 순례 지도를 그린다');
assert.ok(!statsJs.includes('function pilgrimMapPositions(){'), '뱀 점 위치 계산은 6단계에서 없앤다');
assert.ok(!statsJs.includes('function pilgrimMapPath('), '뱀 금선 경로 계산은 6단계에서 없앤다');
assert.ok(!statsJs.includes('PILGRIM_MAP_W'), '뱀 지도 너비 상수는 남지 않는다');
assert.ok(statsJs.includes('function pilgrimRangeCardHtml('), '범위 카드 HTML이 있다');
assert.ok(statsJs.includes('function pilgrimMapMode(){'), '계획 종류별 지도 분기가 있다');
assert.ok(statsJs.includes('function pilgrimChronoCardHtml('), '연대순 시대 카드 HTML이 있다');
assert.ok(statsJs.includes('function pilgrimCurrentBook(){'), '현재 위치 계산이 있다');
assert.ok(statsJs.includes('function pilgrimMilestone('), '이정표 문구가 있다');
assert.ok(statsJs.includes('function pilgrimBookRowHtml('), '책 행 HTML이 있다');
assert.ok(!statsJs.includes('function pilgrimDetailHtml('), '상세 카드 HTML은 없어야 한다');
assert.ok(!statsJs.includes('function selectPilgrimBook('), '책 선택 함수는 없어야 한다(행은 바로 읽기 화면으로 간다)');
assert.ok(statsJs.includes('function openPilgrimBook('), '이어서 읽기가 있다');
assert.ok(statsJs.includes("data-action=\"openPilgrimBook\""), '지도에 이어서 읽기 액션이 있다');
assert.ok(statsJs.includes('function pilgrimFirstUnreadChapter('), '첫 안 읽은 장을 고른다');
assert.ok(!/store\.|localStorage/.test(statsJs.slice(statsJs.indexOf('/* ── 말씀의 길 6단계 순례 지도'), statsJs.indexOf('function stats(){'))), '새 코드는 저장소를 만지지 않는다(새 저장 키 없음)');
assert.ok(!statsJs.includes('const books='), '새 코드가 books를 재정의하지 않는다');
assert.ok(!appJs.includes('selectPilgrimBook:'), 'data-action selectPilgrimBook 연결은 없어야 한다');
assert.match(appJs, /openPilgrimBook: function\(el\)\{ openPilgrimBook\(Number\(el\.dataset\.book\)\); \}/, 'data-action openPilgrimBook이 연결된다');
assert.ok(spec.includes("['stats', '말씀의 길 순례 지도']"), 'E2E 제목 단언도 새 제목으로 맞춘다');
assert.ok(spec.includes('순례 지도'), 'E2E에 순례 지도 테스트가 있다');

// --- 5) 캐시 버전과 테스트 연결 ---
assert.match(sw, /CACHE_VERSION = 'v201-library-menu-signature'/, 'CACHE_VERSION은 v137-map-cert-labels');
assert.ok(read('scripts/run-tests.js').includes('test/malssumgil-step3-map.test.js'), '신규 테스트를 npm test 실행기 목록에 연결한다');

// --- 6) 동작 테스트: vm으로 함수만 실행 ---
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
// 연대순 더미: 1시대 창세기 1–11장, 2시대 창세기 12–50장, 3시대 탈출기.
const fixturePeriods = [
  { id: 1, name: '초기 세계', color: '#0d9488', desc: '창조와 인류의 시작' },
  { id: 2, name: '성조 시대', color: '#6b21a8', desc: '아브라함과 계약' },
  { id: 3, name: '이집트와 탈출', color: '#dc2626', desc: '해방과 구원' },
];
const fixtureChronoRanges = [[0, 1, 11, 1], [0, 12, 50, 2], [1, 1, 40, 3]];
function fixtureChapterRead() {
  const cr = {};
  for (let c = 1; c <= 50; c++) cr['0:' + c] = true; // 창세기 완독
  for (let c = 1; c <= 5; c++) cr['1:' + c] = true; // 탈출기 5/40
  return cr;
}
// vm 영역에서 만든 객체·배열은 deepStrictEqual이 안 통하므로 JSON으로 비교한다.
function eqJson(a, b, msg) { assert.equal(JSON.stringify(a), JSON.stringify(b), msg); }
function baseCtx(extra) {
  return Object.assign({
    books: fixtureBooks,
    periods: fixturePeriods,
    chronoRanges: fixtureChronoRanges,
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
    view: () => {},
    selectBook: () => {},
    selectChapter: () => {},
    renderReadPlanPreview: () => {},
    $: () => null,
  }, extra || {});
}
const ALL_MAP_FNS = [
  'pilgrimEraForBook', 'pilgrimBookDone',
  'pilgrimCurrentPlan', 'pilgrimCurrentBook', 'pilgrimBookState', 'planBookMap', 'getBookProgress', 'pilgrimEulo', 'pilgrimMilestone',
  'pilgrimFirstUnreadChapter', 'pilgrimBookRowHtml',
  'pilgrimRangeProgress', 'pilgrimRangeCardHtml', 'pilgrimRangeMapInnerHtml',
  'pilgrimMapMode', 'pilgrimChronoPeriodProgress', 'pilgrimChronoPeriodLabel',
  'pilgrimChronoCardHtml', 'pilgrimChronoMapInnerHtml', 'pilgrimMapInnerHtml',
  'renderPilgrimMap', 'openPilgrimBook',
];
function loadMapFns(ctx) {
  const consts = extractBlock(statsJs, 'const PILGRIM_MAP_ROWS', 'let pilgrimSelectedBook = null;')
    + 'let pilgrimSelectedBook = null;\n';
  const fns = ALL_MAP_FNS.map((n) => extractFn(statsJs, n)).join('\n');
  vm.createContext(ctx);
  vm.runInContext(consts + fns, ctx);
  const out = {};
  for (const n of ALL_MAP_FNS) out[n] = ctx[n];
  // const로 선언한 범위는 전역 객체에 붙지 않으므로 식으로 직접 읽는다.
  out.__rows = vm.runInContext('PILGRIM_MAP_ROWS', ctx);
  return out;
}

const mapFns = loadMapFns(baseCtx());

// 6a) 8개 범위가 0~72권을 빠짐없이 이어진다. 시대 색은 설계도 2쪽 표와 같다.
{
  const rows = mapFns.__rows;
  assert.equal(rows.length, 8, '범위는 여덟 개');
  assert.equal(rows.map((r) => r.id).join(','), 'pentateuch,history,wisdom,prophets,gospels,acts,epistles,revelation', '범위 순서');
  assert.equal(rows[0].range[0], 0, '첫 범위는 0번 책부터');
  for (let i = 1; i < rows.length; i++) assert.equal(rows[i].range[0], rows[i - 1].range[1] + 1, rows[i].id + ' 범위가 앞 범위와 이어진다');
  assert.equal(rows[7].range[1], 72, '마지막 범위는 72번 책까지');
  const colors = Object.fromEntries(rows.map((r) => [r.id, r.color]));
  eqJson(colors, {
    pentateuch: '#dc2626', history: '#16a34a', wisdom: '#7c3aed', prophets: '#0ea5e9',
    gospels: '#C9A227', acts: '#d8d5cc', epistles: '#d8d5cc', revelation: '#d8d5cc',
  }, '시대 색은 설계도 2쪽 표와 같다');
}

// 6b) 범위 카드 8개: 범위마다 이름·진도·다음 책이 있다. 책 점은 없다.
{
  const rows = mapFns.__rows;
  /* fixture: 창세기 50/50(다 읽음), 탈출기 5/40(지금 읽는 책), 레위기 0/27. */
  eqJson(mapFns.pilgrimRangeProgress(rows[0]), { doneBooks: 1, totalBooks: 5, nextBook: 1 }, '모세오경 1/5권 · 다음 책 탈출기');
  eqJson(mapFns.pilgrimRangeProgress(rows[1]), { doneBooks: 0, totalBooks: 16, nextBook: 5 }, '역사서 0/16권 · 다음 책 여호수아기');
  eqJson(mapFns.pilgrimRangeProgress(rows[4]), { doneBooks: 0, totalBooks: 4, nextBook: 46 }, '복음서 0/4권 · 다음 책은 46번 책');
  const card = mapFns.pilgrimRangeCardHtml(rows[0], 1, 1);
  assert.ok(card.includes('모세오경'), '카드에 범위 이름');
  assert.ok(card.includes('1/5권 읽음 · 다음 책 탈출기'), '카드에 n/m권 읽음 · 다음 책');
  assert.ok(card.includes('data-pct="20"'), '카드에 진행 막대(1/5=20%)');
  assert.ok(!card.includes('pilgrim-dot'), '범위 카드에 책 점이 없어야 한다');
  assert.ok(!card.includes('pilgrim-book-dots'), '책 점 한 줄 자리가 없어야 한다');
  assert.equal((card.match(/data-book="/g) || []).length, 1, '접힌 범위 카드에는 범위 알약(이어서 읽기) 하나만 있다');
  assert.ok(!card.includes('<svg'), '범위 카드에는 금선 svg가 없다');
  assert.ok(!card.includes('data-px='), '범위 카드에는 절대 위치(data-px)가 없다');
  // 범위 전체가 다 읽히면 다음 책은 "모두 읽음"이다.
  const allDoneCtx = baseCtx({ chapterRead: (() => { const cr = {}; for (let b = 0; b < 5; b++) for (let c = 1; c <= fixtureBooks[b][2]; c++) cr[b + ':' + c] = true; return cr; })() });
  const f2 = loadMapFns(allDoneCtx);
  eqJson(f2.pilgrimRangeProgress(rows[0]), { doneBooks: 5, totalBooks: 5, nextBook: null }, '모세오경 전권 완독');
  assert.ok(f2.pilgrimRangeCardHtml(rows[0], null, 0).includes('5/5권 읽음 · 모두 읽음'), '전권 완독이면 모두 읽음');
  assert.ok(f2.pilgrimRangeCardHtml(rows[0], null, 0).includes('통독 완료'), '전권 완독이면 통독 완료 알약');
}

// 6c) 책별 완료 수와 현재 위치.
{
  eqJson(mapFns.pilgrimBookDone(0), { done: 50, total: 50 }, '창세기 50/50');
  eqJson(mapFns.pilgrimBookDone(1), { done: 5, total: 40 }, '탈출기 5/40');
  eqJson(mapFns.pilgrimBookDone(2), { done: 0, total: 27 }, '레위기 0/27');
  assert.equal(mapFns.pilgrimCurrentBook(), 1, '계획이 없으면 누적 기록의 첫 미완독 책(탈출기)이 현재 위치');
  assert.equal(mapFns.pilgrimBookState(0, 1), 'done', '다 읽은 책은 done');
  assert.equal(mapFns.pilgrimBookState(1, 1), 'current', '지금 읽는 책은 current');
  assert.equal(mapFns.pilgrimBookState(2, 1), 'unread', '아직 안 읽은 책은 unread');
  assert.equal(mapFns.pilgrimFirstUnreadChapter(1), 6, '탈출기의 첫 안 읽은 장은 6장');
  assert.equal(mapFns.pilgrimFirstUnreadChapter(0), 1, '다 읽은 책은 1장부터 다시 읽는다');
}

// 6d) 현재 위치는 활성 계획의 첫 미완독 분량을 먼저 본다.
{
  const plan = { id: 'p1', name: '전체통독' };
  const ctx = baseCtx({
    getActivePlan: () => plan,
    buildSeqForPlan: () => [{ book: 2, chapter: 1 }, { book: 2, chapter: 2 }],
    planChapterDone: () => false,
    savedPlans: [plan],
  });
  const f = loadMapFns(ctx);
  assert.equal(f.pilgrimCurrentBook(), 2, '활성 계획의 첫 미완독 분량(레위기)이 현재 위치');
  ctx.planChapterDone = () => true;
  assert.equal(f.pilgrimCurrentBook(), 1, '계획 분량을 다 읽었으면 누적 기록의 첫 미완독 책으로 떨어진다');
  ctx.chapterRead = {};
  for (let b = 0; b < 73; b++) for (let c = 1; c <= (b === 0 ? 50 : b === 1 ? 40 : b === 2 ? 27 : 10); c++) ctx.chapterRead[b + ':' + c] = true;
  assert.equal(f.pilgrimCurrentBook(), null, '73권을 다 읽었으면 현재 위치는 null');
}

// 6e) 이정표 문구는 숫자보다 다음 책 문장을 앞세운다.
{
  assert.equal(mapFns.pilgrimMilestone(1), '다음 이정표 · 탈출기에서 레위기로', '다음 이정표 문구');
  assert.equal(mapFns.pilgrimMilestone(72), '마지막 이정표 · 책73을 읽고 있습니다', '마지막 책은 마지막 이정표');
  assert.equal(mapFns.pilgrimMilestone(null), '73권을 모두 읽었습니다 · 새로운 순례를 시작해 보세요', '완독 문구');
  assert.equal(mapFns.pilgrimEulo('레위기'), '로', '받침 없는 책 이름은 로');
  assert.equal(mapFns.pilgrimEulo('시편'), '으로', '받침 있는 책 이름은 으로');
  assert.equal(mapFns.pilgrimEulo('요한 묵시록'), '으로', '묵시록은 으로');
}

// 6f) 책 행: 책 이름·진도·읽기 액션 + 범위 카드 알약.
{
  const done = mapFns.pilgrimBookRowHtml(mapFns.getBookProgress(0), null);
  assert.ok(done.includes('창세기'), '책 행에 책 이름');
  assert.ok(done.includes('50/50 · 100%'), '완독 책 행에 장 수·%');
  assert.ok(done.includes('통독 완료'), '완독 책 행에 통독 완료 칩');
  assert.ok(done.includes('data-action="openPilgrimBook" data-book="0"'), '책 행은 바로 읽기 화면 액션이다');
  const cur = mapFns.pilgrimBookRowHtml(mapFns.getBookProgress(1), null);
  assert.ok(cur.includes('5/40 · 13%'), '읽는 중인 책 행에 장 수·%');
  assert.ok(cur.includes('data-action="openPilgrimBook" data-book="1"'), '읽는 중인 책 행도 읽기 화면 액션이다');
  const todo = mapFns.pilgrimBookRowHtml(mapFns.getBookProgress(2), null);
  assert.ok(todo.includes('0/27 · 0%'), '안 읽은 책 행에 장 수·%');
  // 범위 카드 알약: 모세오경은 다음 책 탈출기로 이어서 읽기.
  const card = mapFns.pilgrimRangeCardHtml(mapFns.__rows[0], 1, 1);
  assert.ok(card.includes('이어서 읽기'), '범위 카드에 이어서 읽기 알약');
  assert.ok(card.includes('data-action="openPilgrimBook" data-book="1"'), '범위 알약은 다음 책으로 간다');
}

// 6g) 지도 HTML: 범위 카드 8개·진행 막대·다음 책. 금선은 없다. 점도 없다.
{
  const inner = mapFns.pilgrimMapInnerHtml(1, 1);
  assert.equal((inner.match(/class="pilgrim-era-card"/g) || []).length, 8, '범위 카드 8개');
  assert.equal((inner.match(/data-book="/g) || []).length, 8, '접힌 지도에는 범위 알약 8개만 있다(책 행은 없다)');
  for (const label of ['모세오경', '역사서', '시서와 지혜서', '예언서', '복음서', '사도행전', '서간', '요한 묵시록']) {
    assert.ok(inner.includes(label), '범위 이름: ' + label);
  }
  assert.ok(inner.includes('1/5권 읽음 · 다음 책 탈출기'), '모세오경 카드 진도 문구');
  assert.ok(inner.includes('0/16권 읽음 · 다음 책 여호수아기'), '역사서 카드 진도 문구');
  assert.ok(inner.includes('class="progress pilgrim-era-bar"'), '범위 카드마다 진행 막대');
  assert.ok(!inner.includes('<svg'), '지도에 금선 svg가 없다');
  assert.ok(!inner.includes('pilgrim-route'), '지나온 금선 클래스가 없다');
  assert.ok(!inner.includes('pilgrim-traveled'), '전체 금선 클래스가 없다');
  assert.ok(!inner.includes('data-px='), '절대 위치(data-px)가 없다');
  assert.ok(!inner.includes('pilgrim-dot'), '지도에 책 점이 없어야 한다');
  assert.ok(!inner.includes('pilgrim-book-dots'), '책 점 한 줄 자리가 없어야 한다');
  assert.ok(!inner.includes('pilgrim-book-row'), '접힌 지도에는 책 행이 없어야 한다');
}

// 6h) 이어서 읽기: 책을 포함한 계획 범위로, 없으면 계획 없이 전체 범위로.
{
  function runOpen(bi, plans) {
    const calls = [];
    const ctx = baseCtx({
      savedPlans: plans,
      buildSeqForPlan: (p) => (p.id === 'p1' ? [{ book: 5, chapter: 1 }] : []),
      view: (v, arg) => calls.push(['view', v, arg]),
      selectBook: (b) => calls.push(['selectBook', b]),
      selectChapter: (c) => calls.push(['selectChapter', c]),
      renderReadPlanPreview: () => calls.push(['renderReadPlanPreview']),
    });
    const f = loadMapFns(ctx);
    f.openPilgrimBook(bi);
    return calls;
  }
  const plan = { id: 'p1', name: '전체통독' };
  let calls = runOpen(5, [plan]);
  eqJson(calls[0], ['view', 'read', 'p1'], '책을 포함한 계획 범위로 읽기 화면에 들어간다');
  eqJson(calls[1], ['selectBook', 5], '그 책을 연다');
  eqJson(calls[2], ['selectChapter', 1], '첫 안 읽은 장으로 간다');
  calls = runOpen(60, [plan]);
  eqJson(calls[0], ['view', 'read', undefined], '어느 계획에도 없으면 계획 없이 전체 범위로 간다');
  eqJson(calls[1], ['selectBook', 60], '그 책을 연다');
}

// 6i) 지도 렌더: 이정표·범위 카드가 들어가고, 책 행은 읽기 화면 액션이다.
{
  const box = { innerHTML: '', querySelectorAll: () => [] };
  const milestone = { textContent: '' };
  const ctx = baseCtx({
    $: (id) => (id === 'pilgrimMap' ? box : id === 'pilgrimMapMilestone' ? milestone : null),
  });
  const f = loadMapFns(ctx);
  f.renderPilgrimMap();
  assert.equal(milestone.textContent, '다음 이정표 · 탈출기에서 레위기로', '지도 렌더 시 이정표 문구가 들어간다');
  assert.ok(!box.innerHTML.includes('pilgrim-book-row'), '지도 렌더 시 접힌 범위 카드에는 책 행이 없다');
  assert.ok(box.innerHTML.includes('모세오경'), '지도 렌더 시 범위 카드가 들어간다');
  assert.ok(box.innerHTML.includes('data-action="openPilgrimBook"'), '범위 카드 알약이 읽기 화면 액션을 쓴다');
  // 잘못된 책 번호는 무시한다.
  const calls = [];
  const ctx2 = baseCtx({
    view: (v, arg) => calls.push(['view', v, arg]),
    selectBook: (b) => calls.push(['selectBook', b]),
    selectChapter: (c) => calls.push(['selectChapter', c]),
    renderReadPlanPreview: () => calls.push(['renderReadPlanPreview']),
  });
  const f2 = loadMapFns(ctx2);
  f2.openPilgrimBook(99);
  assert.equal(calls.length, 0, '잘못된 책 번호는 무시한다');
}

console.log('malssumgil-step3-map tests: OK (range cards, milestone, book rows, read entry)');
