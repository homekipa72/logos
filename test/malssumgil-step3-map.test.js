'use strict';
// 말씀의 길 UI 변경 3단계(순례 지도 · 통독 현황 A).
// 통독 현황 화면(#stats)의 얼굴을 카드 목록에서 금선 지도로 바꾼다.
// 설계도 5쪽: 굽이치는 금선 위 73권, 점 상태(다 읽음=시대 색 채움, 지금 읽는 책=금색
// 테두리, 아직=흐림), 시대 색은 점과 라벨에만, 이정표 문구를 숫자보다 앞에,
// 점을 누르면 아래 상세 카드가 그 책으로 바뀌고 "이어서 읽기"로 읽기 화면에 들어간다.
// 진도 데이터는 그대로 쓴다(책별 완료=전역 통독 기록, 현재 위치=활성 계획의 첫 미완독
// 분량). 홈의 오늘의 순례·걷기 버튼, 증표함·인증서함, 읽기 화면, 글꼴 바는 건드리지
// 않는다. E2E 동작은 test/ui-smoke.spec.js에서 CI가 확인한다.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const css = read('css/app.css');
const statsJs = read('js/stats.js');
const appJs = read('js/app.js');
const guideJs = read('js/guide.js');
const sw = read('sw.js');
const pkg = read('package.json');
const spec = read('test/ui-smoke.spec.js');

const statsSection = html.slice(html.indexOf('<section id="stats"'), html.indexOf('</section>', html.indexOf('<section id="stats"')));

// --- 1) 현황 화면은 "나의 순례 지도"가 되고, 네비 문구도 바뀐다 ---
assert.match(statsSection, /<h1 class="h1" tabindex="-1">나의 순례 지도<\/h1>/, '통독 현황 화면 제목은 나의 순례 지도');
assert.ok(html.includes('<button type="button" data-v="stats">순례 지도</button>'), '사이드 네비 문구는 순례 지도');
assert.ok(html.includes('<span class="nav-label">순례 지도</span>'), '하단 네비 문구는 순례 지도');
assert.ok(!html.includes('<span class="nav-label">통계</span>'), '하단 네비에 옛 통계 문구가 남지 않는다');
assert.ok(html.includes('id="stats"'), '섹션 id는 stats 그대로 둔다(라우팅·테스트 유지)');
assert.ok(guideJs.includes("title:'나의 순례 지도'"), '사용방법 06번 주제도 순례 지도로 맞춘다');

// --- 2) 지도 뼈대가 있고, 기존 통계 내용은 아래에 그대로 둔다 ---
assert.ok(statsSection.includes('id="pilgrimMapMilestone"'), '이정표 문구 자리가 있다');
assert.ok(statsSection.includes('id="pilgrimMap"'), '지도 자리가 있다');
assert.ok(statsSection.includes('id="pilgrimMapDetail"'), '상세 카드 자리가 있다');
assert.ok(statsSection.includes('73권 · 여덟 범위'), '지도에 73권·여덟 범위 안내가 있다');
for (const id of ['planItemProgress', 'weeklySummary', 'backupReminder', 'overallRing', 'testamentProgress', 'verseHistory']) {
  assert.ok(statsSection.includes('id="' + id + '"'), '기존 통계 내용(' + id + ')은 그대로 둔다');
}
const mapCard = statsSection.slice(statsSection.indexOf('pilgrim-map-card'), statsSection.indexOf('</div>', statsSection.indexOf('id="pilgrimMapDetail"')));
assert.ok(!mapCard.includes('class="progress"'), '지도 카드 안에는 굵은 진행 바를 두지 않는다(얇은 금선만 쓴다)');

// --- 3) CSS: 가는 금선·점·라벨 문법 ---
for (const cls of ['.pilgrim-map{', '.pilgrim-route{', '.pilgrim-traveled{', '.pilgrim-dot{', '.pilgrim-range{', '.pilgrim-milestone{', '.pilgrim-detail{', '.pilgrim-legend{']) {
  assert.ok(css.includes(cls), 'CSS에 ' + cls + ' 규칙이 있다');
}
assert.ok(css.includes('stroke-width:2;'), '금선은 얇게(2) 그린다');
assert.ok(css.includes('stroke-width:2.4;'), '지나온 길도 얇게(2.4) 그린다');

// --- 4) stats.js: 범위·시대 색·함수, 현황 진입에서 지도를 그린다 ---
assert.ok(statsJs.includes('function renderPilgrimMap(){'), '순례 지도 렌더가 있다');
assert.ok(statsJs.includes('renderPilgrimMap();'), 'stats()가 순례 지도를 그린다');
assert.ok(statsJs.includes('function pilgrimMapPositions(){'), '점 위치 계산이 있다');
assert.ok(statsJs.includes('function pilgrimCurrentBook(){'), '현재 위치 계산이 있다');
assert.ok(statsJs.includes('function pilgrimMilestone('), '이정표 문구가 있다');
assert.ok(statsJs.includes('function pilgrimDetailHtml('), '상세 카드 HTML이 있다');
assert.ok(statsJs.includes('function selectPilgrimBook('), '점 선택이 있다');
assert.ok(statsJs.includes('function openPilgrimBook('), '이어서 읽기가 있다');
assert.ok(statsJs.includes("data-action=\"openPilgrimBook\""), '상세 카드에 이어서 읽기 액션이 있다');
assert.ok(statsJs.includes('function pilgrimFirstUnreadChapter('), '첫 안 읽은 장을 고른다');
assert.ok(!/store\.|localStorage/.test(statsJs.slice(statsJs.indexOf('const PILGRIM_MAP_W'), statsJs.indexOf('function stats(){'))), '새 코드는 저장소를 만지지 않는다(새 저장 키 없음)');
assert.ok(!statsJs.includes('const books='), '새 코드가 books를 재정의하지 않는다');
assert.match(appJs, /selectPilgrimBook: function\(el\)\{ selectPilgrimBook\(Number\(el\.dataset\.book\)\); \}/, 'data-action selectPilgrimBook이 연결된다');
assert.match(appJs, /openPilgrimBook: function\(el\)\{ openPilgrimBook\(Number\(el\.dataset\.book\)\); \}/, 'data-action openPilgrimBook이 연결된다');
assert.ok(spec.includes("['stats', '나의 순례 지도']"), 'E2E 제목 단언도 새 제목으로 맞춘다');
assert.ok(spec.includes('순례 지도'), 'E2E에 순례 지도 테스트가 있다');

// --- 5) 캐시 버전과 테스트 연결 ---
assert.match(sw, /CACHE_VERSION = 'v121-malssumgil-step5-map-plan-fix'/, 'CACHE_VERSION은 v121-malssumgil-step5-map-plan-fix (5단계에서 올림)');
assert.ok(pkg.includes('node test/malssumgil-step3-map.test.js'), '신규 테스트를 npm test 체인에 연결한다');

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
    chapterRead: fixtureChapterRead(),
    verseKey: (b, c) => b + ':' + c,
    safe: (s) => String(s),
    eraLabelForBook: (bi) => {
      if (bi <= 4) return '모세오경';
      if (bi <= 20) return '역사서';
      return '시서와 지혜서';
    },
    getActivePlan: () => null,
    buildSeqForPlan: () => [],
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
  'pilgrimEraForBook', 'pilgrimMapPositions', 'pilgrimMapPath', 'pilgrimBookDone',
  'pilgrimCurrentBook', 'pilgrimBookState', 'pilgrimEulo', 'pilgrimMilestone',
  'pilgrimFirstUnreadChapter', 'pilgrimDetailHtml', 'pilgrimMapInnerHtml',
  'renderPilgrimMap', 'renderPilgrimMapDetail', 'selectPilgrimBook', 'openPilgrimBook',
];
function loadMapFns(ctx) {
  const consts = extractBlock(statsJs, 'const PILGRIM_MAP_W', 'let pilgrimSelectedBook = null;')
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

// 6b) 점 73개가 책 순서대로 구불구불 이어진다.
{
  const pts = mapFns.pilgrimMapPositions();
  assert.equal(pts.length, 73, '점은 73개');
  pts.forEach((p, i) => assert.equal(p.bi, i, i + '번째 점은 ' + i + '번 책'));
  pts.forEach((p) => {
    assert.ok(p.x >= 0 && p.x <= 360, 'x가 지도 안에 있다');
    assert.ok(p.y >= 0 && p.y <= 520, 'y가 지도 안에 있다');
  });
  /* 5단계: 물결을 넣어 y가 줄 기준선에서 ±6까지 흔들리므로 단조 증가 대신
   * 줄 밴드로 확인한다. 줄은 여전히 위에서 아래로 흐른다. */
  const rows = mapFns.__rows;
  pts.forEach((p) => {
    const ri = rows.findIndex((r) => p.bi >= r.range[0] && p.bi <= r.range[1]);
    assert.ok(ri >= 0, '점이 속한 범위가 있다');
    assert.ok(Math.abs(p.y - (52 + ri * 58)) <= 6, '점은 자기 줄 기준선 ±6 안에 있다');
  });
  assert.ok(mapFns.pilgrimMapPath(pts).startsWith('M'), '금선 경로는 M으로 시작한다');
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

// 6f) 상세 카드: 범위 이름·읽기 상태·이어서 읽기 버튼.
{
  const done = mapFns.pilgrimDetailHtml(0);
  assert.ok(done.includes('모세오경'), '상세 카드에 범위 이름');
  assert.ok(done.includes('창세기'), '상세 카드에 책 이름');
  assert.ok(done.includes('다 읽었습니다 · 50/50장'), '완독 상태와 장 수');
  assert.ok(done.includes('data-action="openPilgrimBook" data-book="0"'), '이어서 읽기 버튼');
  const cur = mapFns.pilgrimDetailHtml(1);
  assert.ok(cur.includes('지금 읽는 책입니다 · 5/40장'), '읽는 중인 책 상태');
  const todo = mapFns.pilgrimDetailHtml(2);
  assert.ok(todo.includes('아직 읽지 않았습니다 · 0/27장'), '아직 안 읽은 책 상태');
}

// 6g) 지도 HTML: 점 73개·범위 라벨 8개·금선 두 가닥·점 상태.
{
  const inner = mapFns.pilgrimMapInnerHtml(1, 1);
  assert.equal((inner.match(/data-book="/g) || []).length, 73, '점 버튼 73개');
  for (const label of ['모세오경', '역사서', '시서와 지혜서', '예언서', '복음서', '사도행전', '서간', '요한 묵시록']) {
    assert.ok(inner.includes(label), '범위 라벨: ' + label);
  }
  assert.ok(inner.includes('class="pilgrim-route"'), '전체 금선(점선)');
  assert.ok(inner.includes('class="pilgrim-traveled"'), '지나온 금선(실선)');
  assert.ok(inner.includes('class="pilgrim-dot is-done"'), '다 읽은 점');
  assert.ok(inner.includes('class="pilgrim-dot is-current is-selected"'), '지금 읽는 점이 기본 선택');
  assert.ok(inner.includes('class="pilgrim-dot is-unread"'), '아직 안 읽은 점');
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

// 6i) 점을 누르면 상세 카드가 그 책으로 바뀐다. 잘못된 책 번호는 무시한다.
{
  const detail = { innerHTML: '', querySelector: () => null };
  const box = { innerHTML: '', querySelectorAll: () => [] };
  const milestone = { textContent: '' };
  const ctx = baseCtx({
    $: (id) => (id === 'pilgrimMap' ? box : id === 'pilgrimMapDetail' ? detail : id === 'pilgrimMapMilestone' ? milestone : null),
  });
  const f = loadMapFns(ctx);
  f.renderPilgrimMap();
  assert.equal(milestone.textContent, '다음 이정표 · 탈출기에서 레위기로', '지도 렌더 시 이정표 문구가 들어간다');
  assert.ok(box.innerHTML.includes('data-book="72"'), '지도 렌더 시 73개 점이 들어간다');
  assert.ok(detail.innerHTML.includes('탈출기'), '기본 선택은 현재 위치(탈출기)');
  f.selectPilgrimBook(2);
  assert.ok(detail.innerHTML.includes('레위기'), '점을 누르면 상세 카드가 레위기로 바뀐다');
  assert.ok(detail.innerHTML.includes('data-book="2"'), '상세 카드의 이어서 읽기 버튼도 레위기');
  f.selectPilgrimBook(99);
  assert.ok(detail.innerHTML.includes('레위기'), '잘못된 책 번호는 무시한다');
}

console.log('malssumgil-step3-map tests: OK (pilgrim map, milestone, detail card, read entry)');
