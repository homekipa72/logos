'use strict';
// 말씀의 길 UI 변경 3단계b(순례 지도 다듬기 · v119) + 6단계(범위별 진도).
// 6단계에서 뱀 지도(금선 곡선 하나로 73권을 잇는 구조)를 없애고 범위별 진도
// 카드로 바꿨다. 이 파일은 3단계b에서 다듬은 것 중 6단계에도 남는 것만 둔다.
// (1) 점은 원이다 — 5단계 교훈대로 main button 규칙을 같은 명시도에 뒤에 두어
//     이기고 min·padding을 0으로 못 박는다. (2) 상세 카드는 지도 바로 아래에
//     있다. 곡선 경로·뱀 방향·범위 라벨 왼쪽 통일 단언은 뱀 구조와 함께 없어지고,
//     범위 카드(진도 문구·막대·점 한 줄) 단언으로 바뀐다. 진도 계산·점 상태
//     규칙·73개 점·여덟 범위·이정표 문구·홈 오늘의 순례와의 현재 위치 일치는
//     그대로 둔다. E2E 동작은 test/ui-smoke.spec.js에서 CI가 확인한다.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const css = require('./css-all').readCss();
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
assert.match(sw, /CACHE_VERSION = 'v133-map-step2'/, 'CACHE_VERSION은 v133-map-step2');
assert.ok(read('scripts/run-tests.js').includes('test/malssumgil-step3b-map-polish.test.js'), '신규 테스트를 npm test 실행기 목록에 연결한다');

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
  'pilgrimCurrentBook', 'pilgrimBookState', 'planBookMap', 'getBookProgress', 'pilgrimEulo', 'pilgrimMilestone',
  'pilgrimFirstUnreadChapter', 'pilgrimDetailHtml',
  'pilgrimRangeProgress', 'pilgrimRangeCardHtml', 'pilgrimRangeMapInnerHtml',
  'pilgrimMapMode', 'pilgrimChronoPeriodProgress', 'pilgrimChronoPeriodLabel',
  'pilgrimChronoCardHtml', 'pilgrimChronoMapInnerHtml', 'pilgrimMapInnerHtml',
  'renderPilgrimMap', 'renderPilgrimMapDetail', 'selectPilgrimBook', 'openPilgrimBook',
];
function loadMapFns(ctx) {
  const consts = extractBlock(statsJs, 'const PILGRIM_MAP_ROWS', 'let pilgrimSelectedBook = null;')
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

// 4a) 6단계: 뱀 금선 경로 함수는 없다. 지도 HTML에 svg·금선 클래스가 없다.
{
  assert.ok(!statsJs.includes('function pilgrimMapPath('), '금선 경로 함수는 6단계에서 없앤다');
  assert.ok(!statsJs.includes('function pilgrimMapPositions(){'), '뱀 점 위치 함수는 6단계에서 없앤다');
  const inner = mapFns.pilgrimMapInnerHtml(1, 1);
  assert.ok(!inner.includes('<svg'), '지도 HTML에 svg가 없다');
  assert.ok(!inner.includes('pilgrim-route') && !inner.includes('pilgrim-traveled'), '지도 HTML에 금선 클래스가 없다');
  assert.ok(!inner.includes('data-px='), '지도 HTML에 절대 위치가 없다');
}

// 4b) 6단계: 범위 카드 8개가 순서대로 쌓인다. 긴 대각선·긴 빈 공간이 생길
// 자리가 없다 — 카드는 흐름대로 쌓이고, 점은 각 카드 안에서 한 줄로 나열된다.
{
  const inner = mapFns.pilgrimMapInnerHtml(1, 1);
  assert.equal((inner.match(/class="pilgrim-era-card"/g) || []).length, 8, '범위 카드 8개');
  assert.equal((inner.match(/data-book="/g) || []).length, 73, '점은 73개 그대로');
  const order = ['모세오경', '역사서', '시서와 지혜서', '예언서', '복음서', '사도행전', '서간', '요한 묵시록'];
  let prev = -1;
  for (const label of order) {
    const at = inner.indexOf(label);
    assert.ok(at > prev, '범위 카드 순서: ' + label);
    prev = at;
  }
  // 각 범위 카드의 점 수는 그 범위 책 수와 같다.
  const cards = inner.split('<article class="pilgrim-era-card"').slice(1);
  assert.equal(cards.length, 8, '카드 8개');
  const expected = [5, 16, 7, 18, 4, 1, 21, 1];
  cards.forEach((c, i) => assert.equal((c.match(/data-book="/g) || []).length, expected[i], order[i] + ' 카드의 점 수'));
}

// 4c) 범위 카드마다 진도 문구·진행 막대·시대 색 점이 있다.
{
  const inner = mapFns.pilgrimMapInnerHtml(1, 1);
  assert.ok(inner.includes('1/5권 읽음 · 다음 책 탈출기'), '모세오경 진도 문구');
  assert.ok(inner.includes('data-pct="20"'), '모세오경 진행 막대 20%');
  assert.ok(inner.includes('0/16권 읽음 · 다음 책 여호수아기'), '역사서 진도 문구');
  assert.equal((inner.match(/class="progress pilgrim-era-bar"/g) || []).length, 8, '범위 카드마다 진행 막대');
  for (const label of ['모세오경', '역사서', '시서와 지혜서', '예언서', '복음서', '사도행전', '서간', '요한 묵시록']) {
    assert.ok(inner.includes(label), '범위 이름: ' + label);
  }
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

console.log('malssumgil-step3b-map-polish tests: OK (round dots, range cards, detail below map)');
