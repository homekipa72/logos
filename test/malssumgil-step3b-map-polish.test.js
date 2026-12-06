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
// 5단계: v119의 aspect-ratio만으로는 원이 안 됐다. main button 규칙
// (min-height:40px·padding:10px 14px, 명시도 (0,2,2))이 .pilgrim-dot(0,1,0)을
// 이겨 실제 크기가 32×40이 됐다. 같은 명시도에 뒤에 두어 이기고
// min-width·min-height·padding을 0으로 못 박아야 진짜 원(20×20)이 된다.
{
  const ruleStart = css.indexOf('.pilgrim-dot{');
  const rule = css.slice(ruleStart, css.indexOf('}', ruleStart) + 1);
  const selector = css.slice(css.lastIndexOf('\n', ruleStart) + 1, ruleStart + '.pilgrim-dot'.length);
  assert.equal(selector.trim(), 'main .pilgrim-map button.pilgrim-dot', '점 규칙 선택자는 main button 규칙과 같은 명시도(0,2,2)로 뒤에 둔다');
  assert.ok(rule.includes('width:20px'), '점은 너비 20px');
  assert.ok(rule.includes('height:20px'), '점은 높이 20px — 너비와 같아야 원이다');
  assert.ok(rule.includes('min-width:0'), '점은 min-width를 0으로 못 박는다');
  assert.ok(rule.includes('min-height:0'), '점은 min-height를 0으로 못 박는다');
  assert.ok(rule.includes('padding:0'), '점은 padding을 0으로 못 박는다');
  assert.ok(/aspect-ratio:\s*1\/1/.test(rule), '점은 aspect-ratio 1/1로 어떤 화면 너비에서도 원을 유지한다');
  assert.ok(rule.includes('border-radius:50%'), '점은 border-radius 50%');
  assert.ok(/main button:not\(\.alt\):not\(\.chip\)\{\s*min-height:40px;/.test(css), 'main button 전역 규칙은 그대로 둔다(점만 국소적으로 이긴다)');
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
assert.match(sw, /CACHE_VERSION = 'v121-malssumgil-step5-map-plan-fix'/, 'CACHE_VERSION은 v121-malssumgil-step5-map-plan-fix (5단계에서 올림)');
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
  assert.ok(d.endsWith('28 458'), '곡선은 마지막 점(요한 묵시록, 5단계에서 왼쪽 끝)에서 끝난다');
  assert.equal(mapFns.pilgrimMapPath([]), '', '빈 점 목록은 빈 경로');
  assert.equal(mapFns.pilgrimMapPath([pts[0]]), 'M28 52', '한 개 점은 이동만 한다');
  assert.ok(mapFns.pilgrimMapPath(pts.slice(0, 3)).includes(' C'), '지나온 길(앞부분만 잘라도 곡선이다');
}

// 4b) 뱀 방향은 줄 홀짝이 아니라 앞 줄이 끝난 쪽으로 잇는다. 한 권짜리 줄은
// 방향을 바꾸지 않으므로, 홀짝으로 정하면 사도행전 다음 서간이 왼쪽에서
// 시작해 긴 대각선이 생겼다(5단계). 물결을 넣어 y가 줄 기준선에서 ±6까지
// 흔들리므로 단조 증가 대신 줄 밴드로 확인한다.
{
  assert.equal(pts.length, 73, '점은 73개 그대로');
  pts.forEach((p, i) => assert.equal(p.bi, i, i + '번째 점은 ' + i + '번 책'));
  assert.equal(pts[50].x, 332, '사도행전(한 권)은 복음서 줄이 끝나는 오른쪽 끝에 둔다');
  assert.equal(pts[51].x, 332, '서간(로마서)은 사도행전과 같은 오른쪽에서 시작한다 — 긴 대각선이 없다');
  assert.equal(pts[71].x, 28, '서간 끝(유다서)은 왼쪽 끝에 둔다');
  assert.equal(pts[72].x, 28, '요한 묵시록(한 권)은 서간 줄이 끝나는 왼쪽 끝에 둔다');
  assert.equal(pts[49].x, pts[50].x, '복음서 끝에서 사도행전으로는 수직으로 떨어진다');
  assert.equal(pts[50].x, pts[51].x, '사도행전에서 서간으로는 수직으로 떨어진다');
  assert.equal(pts[71].x, pts[72].x, '서간 끝에서 요한 묵시록으로는 수직으로 떨어진다');
  const rows = mapFns.__rows;
  pts.forEach((p) => {
    const ri = rows.findIndex((r) => p.bi >= r.range[0] && p.bi <= r.range[1]);
    assert.ok(ri >= 0, '점이 속한 범위가 있다');
    assert.ok(Math.abs(p.y - (52 + ri * 58)) <= 6, '점은 자기 줄 기준선 ±6 안에 있다');
  });
  /* 긴 대각선은 줄이 바뀌는 자리에서 생긴다. 줄 안에서는 책 수에 따라 간격이
   * 달라지므로(복음서 줄은 4권이라 간격이 101) 줄 경계에서만 본다. */
  let maxBoundaryDx = 0;
  for (let i = 1; i < pts.length; i++) {
    if (pts[i].era !== pts[i - 1].era) maxBoundaryDx = Math.max(maxBoundaryDx, Math.abs(pts[i].x - pts[i - 1].x));
  }
  assert.ok(maxBoundaryDx <= 1, '줄이 바뀌는 자리에서는 수직으로 떨어진다 — 긴 대각선이 없다 (실측 ' + maxBoundaryDx + ')');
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
