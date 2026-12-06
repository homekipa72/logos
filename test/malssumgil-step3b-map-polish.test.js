'use strict';
// 말씀의 길 UI 변경 3단계b(순례 지도 다듬기 · v119).
// v118 지도가 설계도 5쪽과 너무 대조적으로 조잡해 보인다는 사용자 지적을 고친다.
// 설계도 5쪽: 가는 금선 하나가 73권의 순서를 잇는다. 굽이치는 금선 위에 책을
// 점으로 찍고, 현재 위치만 금색 테두리로 밝힌다. 점을 누르면 아래 상세 카드가
// 그 책으로 바뀐다. 범위 라벨은 여덟 범위를 나누되 색은 점과 라벨의 작은
// 지점에만 쓴다.
// 고친 것 4가지: (1) 점을 원으로 (2) 경로를 곡선 하나로 (3) 범위 라벨 위치
// 통일 (4) 상세 카드를 지도 바로 아래로. 진도 계산·점 상태 규칙·73개 점·
// 여덟 범위·이정표 문구·홈 오늘의 순례와의 현재 위치 일치는 그대로 둔다.
// E2E 동작은 test/ui-smoke.spec.js에서 CI가 확인한다.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const css = read('css/app.css');
const statsJs = read('js/stats.js');
const sw = read('sw.js');
const pkg = read('package.json');

const statsSection = html.slice(html.indexOf('<section id="stats"'), html.indexOf('</section>', html.indexOf('<section id="stats"')));

// --- 1) 점은 원이다: 너비와 높이가 같고, aspect-ratio 1로 고정한다 ---
{
  const rule = css.slice(css.indexOf('.pilgrim-dot{'), css.indexOf('}', css.indexOf('.pilgrim-dot{')) + 1);
  assert.ok(rule.includes('width:20px'), '점은 너비 20px');
  assert.ok(rule.includes('height:20px'), '점은 높이 20px — 너비와 같아야 원이다');
  assert.ok(/aspect-ratio:\s*1\/1/.test(rule), '점은 aspect-ratio 1/1로 어떤 화면 너비에서도 원을 유지한다');
  assert.ok(rule.includes('border-radius:50%'), '점은 border-radius 50%');
  assert.ok(!statsJs.includes('is-right'), '라벨 오른쪽 정렬(is-right)은 쓰지 않는다');
}

// --- 2) 상세 카드는 지도 바로 아래에 있다: 지도 → 상세 카드 → 범례 순서 ---
{
  const mapAt = statsSection.indexOf('id="pilgrimMap"');
  const detailAt = statsSection.indexOf('id="pilgrimMapDetail"');
  const legendAt = statsSection.indexOf('pilgrim-legend');
  assert.ok(mapAt >= 0 && detailAt > mapAt, '상세 카드는 지도 뒤에 있다');
  assert.ok(legendAt > detailAt, '상세 카드가 범례보다 먼저, 지도 바로 아래에 있다');
}

// --- 3) 캐시 버전과 테스트 연결 ---
assert.match(sw, /CACHE_VERSION = 'v119-malssumgil-step3b-map-polish'/, 'CACHE_VERSION은 v119-malssumgil-step3b-map-polish');
assert.ok(pkg.includes('node test/malssumgil-step3b-map-polish.test.js'), '신규 테스트를 npm test 체인에 연결한다');

// --- 4) 동작 테스트: vm으로 함수만 실행 (3단계 테스트와 같은 방식) ---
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
  out.__rows = vm.runInContext('PILGRIM_MAP_ROWS', ctx);
  return out;
}

const mapFns = loadMapFns(baseCtx());
const pts = mapFns.pilgrimMapPositions();

// 4a) 경로는 곡선 하나다: 직선(L) 구간이 없고, 3차 베지에(C) 곡선으로 잇는다.
{
  const d = mapFns.pilgrimMapPath(pts);
  assert.ok(d.startsWith('M'), '금선 경로는 M으로 시작한다');
  assert.ok(d.includes(' C'), '금선 경로는 베지에 곡선(C)으로 잇는다');
  assert.ok(!d.includes(' L'), '금선 경로에 직선 구간(L)이 남지 않는다');
  assert.ok(d.endsWith('332 458'), '곡선은 마지막 점(요한 묵시록)에서 끝난다');
  assert.equal(mapFns.pilgrimMapPath([]), '', '빈 점 목록은 빈 경로');
  assert.equal(mapFns.pilgrimMapPath([pts[0]]), 'M28 52', '한 개 점은 이동만 한다');
  assert.ok(mapFns.pilgrimMapPath(pts.slice(0, 3)).includes(' C'), '지나온 길(앞부분만 잘라도 곡선이다');
}

// 4b) 한 권짜리 줄은 가운데가 아니라 뱀이 들어오는 쪽 끝에 둔다.
{
  assert.equal(pts.length, 73, '점은 73개 그대로');
  pts.forEach((p, i) => assert.equal(p.bi, i, i + '번째 점은 ' + i + '번 책'));
  assert.equal(pts[50].x, 332, '사도행전(한 권)은 복음서 줄이 끝나는 오른쪽 끝에 둔다');
  assert.equal(pts[72].x, 332, '요한 묵시록(한 권)은 서간 줄이 끝나는 오른쪽 끝에 둔다');
  assert.equal(pts[49].x, pts[50].x, '복음서 끝에서 사도행전으로는 수직으로 떨어진다');
  assert.equal(pts[71].x, pts[72].x, '서간 끝에서 요한 묵시록으로는 수직으로 떨어진다');
  for (let i = 1; i < pts.length; i++) assert.ok(pts[i].y >= pts[i - 1].y, 'y는 책 순서대로 아래로만 흐른다');
}

// 4c) 범위 라벨 8개가 모두 같은 자리(왼쪽)에 있다.
{
  const inner = mapFns.pilgrimMapInnerHtml(1, 1);
  assert.ok(!inner.includes('is-right'), '라벨에 오른쪽 정렬이 남지 않는다');
  const labels = inner.match(/<span class="pilgrim-range" data-px="(\d+)" data-py="(\d+)"/g) || [];
  assert.equal(labels.length, 8, '범위 라벨 8개');
  labels.forEach((l) => assert.ok(l.includes('data-px="8"'), '라벨은 모두 왼쪽(x=8): ' + l));
  for (const label of ['모세오경', '역사서', '시서와 지혜서', '예언서', '복음서', '사도행전', '서간', '요한 묵시록']) {
    assert.ok(inner.includes(label), '범위 라벨: ' + label);
  }
  assert.equal((inner.match(/data-book="/g) || []).length, 73, '점 버튼 73개 그대로');
}

// 4d) 점을 누르면 상세 카드가 바뀌고, 카드가 보이도록 스크롤한다.
{
  const scrolls = [];
  const detail = {
    innerHTML: '',
    querySelector: () => null,
    scrollIntoView: (opts) => scrolls.push(opts),
  };
  const box = { innerHTML: '', querySelectorAll: () => [] };
  const milestone = { textContent: '' };
  const ctx = baseCtx({
    $: (id) => (id === 'pilgrimMap' ? box : id === 'pilgrimMapDetail' ? detail : id === 'pilgrimMapMilestone' ? milestone : null),
  });
  const f = loadMapFns(ctx);
  f.selectPilgrimBook(2);
  assert.ok(detail.innerHTML.includes('레위기'), '점을 누르면 상세 카드가 레위기로 바뀐다');
  assert.equal(scrolls.length, 1, '점을 누르면 상세 카드로 스크롤한다');
  eqJson(scrolls[0], { block: 'nearest' }, '필요할 때만(nearest) 스크롤한다');
}

console.log('malssumgil-step3b-map-polish tests: OK (round dots, curved path, left labels, detail below map)');
