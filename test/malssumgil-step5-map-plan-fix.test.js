'use strict';
// 말씀의 길 UI 변경 5단계(순례 지도·순례 계획 카드 수정 · v121).
// 사용자 지적 두 가지:
// (1) v119 다듬기 패치를 적용했는데도 순례 지도가 마음에 안 든다 — 점이
//     여전히 세로 타원이고, 행이 직선 점선에 직각 꺾임이며, 복음서→사도행전→
//     서간으로 긴 대각선이 있다.
// (2) 순례의 길 계획 카드가 삭제가 안 되고 계속 자동 생성된다.
// 원인 (1): v119의 aspect-ratio 추가만으로는 안 됐다. main button 규칙
//     (main button:not(.alt):not(.chip), 명시도 (0,2,2))이
//     .pilgrim-dot(0,1,0)을 이겨 min-height:40px·padding:10px 14px을 입혔고,
//     실제 점 크기가 32×40이 됐다. 구버전 서비스 워커 캐시가 아니다 — 배포된
//     sw.js의 CACHE_VERSION은 v120이었고, Chromium 실측에서도 현재 코드가
//     32×40을 냈다.
//     경로가 직선+직각으로 보이는 원인: Catmull-Rom은 일직선 점들 사이에서는
//     직선이 되므로 행 자체가 직선 점선으로 보인다. 긴 대각선의 원인: 뱀
//     방향을 줄 홀짝으로 정했기 때문에, 한 권짜리 줄(사도행전)이 방향을 안
//     바꾸는 사이 다음 줄(서간)이 왼쪽에서 시작해 지도 전체를 가로질렀다.
// 원인 (2): 구버전 단일 계획 이관(plans-storage.js)이 매 로드마다 발동했다.
//     savedPlans가 비었고 store.planType·store.start가 있으면 새 id로 계획을
//     다시 만들었는데, 키를 지우지 않았고 plans-ui.js 저장·backup 복원이
//     그 키를 매번 다시 썼다. 삭제(deleteSavedPlan)는 savedPlans만 지웠으므로
//     다음 로드에 계획이 되살아났다. 클라우드 동기화는 세 갈래 병합이라 로컬
//     삭제를 이긴다(mergeThreeWay: local이 MISSING이면 MISSING을 돌려준다).
// 고친 것: 점을 main button 규칙과 같은 명시도에 뒤에 두어 min-height·
//     min-width·padding을 0으로 못 박고, 뱀 방향을 앞 줄이 끝난 쪽으로 잇고,
//     줄마다 완만한 물결(진폭 6)을 주고, 이관 원인 키를 매 로드 치우고
//     저장·복원에서 낡은 키를 다시 쓰지 않는다. 저장 키 변경 없음. data.js
//     건드리지 않음. E2E 동작은 test/ui-smoke.spec.js에서 CI가 확인한다.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const css = require('./css-all').readCss();
const statsJs = read('js/stats.js');
const storageJs = read('js/plans-storage.js');
const uiJs = read('js/plans-ui.js');
const backupJs = read('js/backup.js');
const cloudJs = read('js/cloud-sync.js'); // 모듈화 3차: 세 갈래 병합은 cloud-sync.js로 moved
const sw = read('sw.js');
const pkg = read('package.json');

// --- 1) 점은 진짜 원이다: main button 규칙을 이기는 선택자 + 0 고정 ---
{
  const ruleStart = css.indexOf('.pilgrim-dot{');
  assert.ok(ruleStart >= 0, '점 규칙이 있다');
  const rule = css.slice(ruleStart, css.indexOf('}', ruleStart) + 1);
  const selector = css.slice(css.lastIndexOf('\n', ruleStart) + 1, ruleStart + '.pilgrim-dot'.length).trim();
  assert.equal(selector, 'main .pilgrim-map button.pilgrim-dot', '점 규칙 선택자는 main button 규칙과 같은 명시도(0,2,2)');
  assert.ok(css.indexOf(selector) > css.indexOf('main button:not(.alt):not(.chip)'), '점 규칙이 main button 규칙보다 뒤에 있어 동점(同點)에서 이긴다');
  assert.ok(rule.includes('width:20px') && rule.includes('height:20px'), '점은 20×20');
  assert.ok(rule.includes('min-width:0') && rule.includes('min-height:0'), '점은 min을 0으로 못 박는다');
  assert.ok(rule.includes('padding:0'), '점은 padding을 0으로 못 박는다');
  assert.ok(/aspect-ratio:\s*1\/1/.test(rule), '점은 aspect-ratio 1/1');
  assert.ok(/main button:not\(\.alt\):not\(\.chip\)\{\s*min-height:40px;/.test(css), 'main button 전역 규칙은 그대로 둔다');
}

// --- 2) 캐시 버전과 테스트 연결 ---
assert.match(sw, /CACHE_VERSION = 'v134-map-step3'/, 'CACHE_VERSION은 v134-map-step3');
assert.ok(read('scripts/run-tests.js').includes('test/malssumgil-step5-map-plan-fix.test.js'), '신규 테스트를 npm test 실행기 목록에 연결한다');

// --- 3) 동작 테스트: 지도 기하 (6단계: 뱀 구조가 없어지고 범위 카드가 된다) ---
// 뱀 방향·물결·긴 대각선 단언은 5단계의 것이다. 6단계에서는 범위 카드가
// 흐름대로 쌓이고 점은 각 카드 안에서 한 줄로 나열되므로, 대각선이 생길
// 자리가 없다. 대신 카드 순서·점 수·진도 문구를 확인한다.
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
function baseCtx(extra) {
  return Object.assign({
    books: fixtureBooks,
    periods: fixturePeriods,
    chronoRanges: fixtureChronoRanges,
    chapterRead: {},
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

{
  const mapFns = loadMapFns(baseCtx());
  const inner = mapFns.pilgrimMapInnerHtml(0, 0);
  const rows = mapFns.__rows;
  assert.ok(!statsJs.includes('function pilgrimMapPositions(){'), '뱀 점 위치 함수가 없다');
  assert.ok(!statsJs.includes('function pilgrimMapPath('), '뱀 금선 경로 함수가 없다');
  assert.ok(!statsJs.includes('PILGRIM_MAP_W'), '뱀 지도 너비 상수가 없다');
  assert.ok(!inner.includes('<svg'), '지도에 금선 svg가 없다');
  assert.ok(!inner.includes('data-px='), '지도에 절대 위치가 없다');
  assert.equal((inner.match(/class="pilgrim-era-card"/g) || []).length, 8, '범위 카드 8개');
  assert.equal((inner.match(/data-book="/g) || []).length, 73, '점은 73개');
  // 점은 여전히 진짜 원이다: 5단계의 점 규칙은 6단계에서도 그대로 둔다.
  const cards = inner.split('<article class="pilgrim-era-card"').slice(1);
  const expected = [5, 16, 7, 18, 4, 1, 21, 1];
  cards.forEach((c, i) => assert.equal((c.match(/data-book="/g) || []).length, expected[i], rows[i].label + ' 카드의 점 수'));
}

// --- 4) 동작 테스트: 계획 삭제 뒤 다시 들어와도 되살아나지 않는다 ---
// plans-storage.js 전체를 vm으로 로드한다. 가짜 store는 실제 store 래퍼와
// 같이 프로퍼티 읽기/쓰기와 removeItem을 제공한다.
function makeStore(seed) {
  const store = Object.assign({}, seed || {});
  store.removeItem = function (k) { delete this[k]; };
  store.getItem = function (k) { return this[k] == null ? null : String(this[k]); };
  store.setItem = function (k, v) { this[k] = String(v); };
  return store;
}
function loadPlansStorage(store) {
  const ctx = {
    store,
    books: fixtureBooks,
    window: {},
    jget: (key, fallback, check) => {
      const raw = store[key];
      if (raw == null) return fallback;
      try {
        const v = JSON.parse(raw);
        return check && !check(v) ? fallback : v;
      } catch (_) { return raw; }
    },
  };
  vm.createContext(ctx);
  vm.runInContext(storageJs, ctx);
  return ctx;
}
const LEGACY_PLAN = {
  id: 'p1', name: '전체통독', planType: 'all', days: 365, start: '2026-01-01',
  customPeriodSet: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  customBookSet: Array.from({ length: 73 }, (_, i) => i),
};

{
  // 4a) 낡은 키만 있고 계획이 없을 때: 이관이 한 번 일어나고 키는 치워진다.
  const store = makeStore({ planType: 'all', start: '2026-01-01', days: '365' });
  const ctx = loadPlansStorage(store);
  const plans = vm.runInContext('savedPlans', ctx);
  assert.equal(plans.length, 1, '이관이 계획을 한 번 만든다');
  assert.equal(plans[0].planType, 'all', '이관된 계획은 낡은 planType을 쓴다');
  assert.equal(store.planType, undefined, '이관 뒤 planType 키는 치워진다');
  assert.equal(store.start, undefined, '이관 뒤 start 키는 치워진다');
  // 4b) 사용자가 그 계획을 삭제하고 다시 들어오면 되살아나지 않는다.
  vm.runInContext('savedPlans.length = 0; persistPlans();', ctx);
  assert.equal(store.savedPlans, '[]', '삭제가 저장된다');
  const ctx2 = loadPlansStorage(store);
  assert.equal(vm.runInContext('savedPlans', ctx2).length, 0, '다시 들어와도 계획이 되살아나지 않는다');
  // 4c) 계획이 남아 있는 로드에서도 키를 치워야 한다. 안 그러면 나중에
  //     마지막 계획을 삭제한 뒤 다시 들어올 때 이관이 다시 발동한다.
  const store3 = makeStore({
    planType: 'all', start: '2026-01-01', days: '365',
    savedPlans: JSON.stringify([LEGACY_PLAN]),
  });
  const ctx3 = loadPlansStorage(store3);
  assert.equal(vm.runInContext('savedPlans', ctx3).length, 1, '계획이 남아 있으면 이관은 안 한다');
  assert.equal(store3.planType, undefined, '계획이 남아 있어도 planType 키는 치워진다');
  assert.equal(store3.start, undefined, '계획이 남아 있어도 start 키는 치워진다');
  vm.runInContext('savedPlans.length = 0; persistPlans();', ctx3);
  const ctx4 = loadPlansStorage(store3);
  assert.equal(vm.runInContext('savedPlans', ctx4).length, 0, '나중에 마지막 계획을 삭제해도 되살아나지 않는다');
}

// --- 5) 낡은 키를 다시 쓰는 곳이 남지 않는다 ---
assert.ok(!/store\.days\s*=|store\.start\s*=|store\.planType\s*=/.test(uiJs), '계획 저장에서 낡은 단일 계획 키를 다시 쓰지 않는다');
assert.ok(!/store\.days\s*=|store\.start\s*=|store\.planType\s*=/.test(backupJs), '백업 복원에서 낡은 단일 계획 키를 다시 쓰지 않는다');
assert.ok(storageJs.includes("store.removeItem('planType')") && storageJs.includes("store.removeItem('start')"), '이관 원인 키를 매 로드 치운다');
assert.ok(cloudJs.includes('if (local === MISSING && base !== MISSING) return MISSING;'), '클라우드 세 갈래 병합은 로컬 삭제를 이긴다');

// --- 6) 저장 키 변경 없음·data.js 무관 ---
assert.ok(!storageJs.includes('savedPlans_v2') && !uiJs.includes('savedPlans_v2'), '새 저장 키를 만들지 않는다');
assert.ok(!statsJs.includes('const books='), '지도 코드가 books를 재정의하지 않는다');

console.log('malssumgil-step5-map-plan-fix tests: OK (round dots, range cards, plan stays deleted)');
