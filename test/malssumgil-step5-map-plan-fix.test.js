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
const css = read('css/app.css');
const statsJs = read('js/stats.js');
const storageJs = read('js/plans-storage.js');
const uiJs = read('js/plans-ui.js');
const backupJs = read('js/backup.js');
const cloudJs = read('js/cloud-account.js');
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
assert.match(sw, /CACHE_VERSION = 'v121-malssumgil-step5-map-plan-fix'/, 'CACHE_VERSION은 v121-malssumgil-step5-map-plan-fix');
assert.ok(pkg.includes('node test/malssumgil-step5-map-plan-fix.test.js'), '신규 테스트를 npm test 체인에 연결한다');

// --- 3) 동작 테스트: 지도 기하 (3단계 테스트와 같은 vm 방식) ---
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
function baseCtx(extra) {
  return Object.assign({
    books: fixtureBooks,
    chapterRead: {},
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

{
  const mapFns = loadMapFns(baseCtx());
  const pts = mapFns.pilgrimMapPositions();
  const rows = mapFns.__rows;
  assert.equal(pts.length, 73, '점은 73개');
  // 3a) 뱀 방향은 앞 줄이 끝난 쪽으로 잇는다 — 긴 대각선이 없다.
  assert.equal(pts[50].x, 332, '사도행전은 복음서 줄이 끝나는 오른쪽 끝');
  assert.equal(pts[51].x, 332, '서간(로마서)은 사도행전과 같은 오른쪽에서 시작한다');
  assert.equal(pts[71].x, 28, '서간 끝(유다서)은 왼쪽 끝');
  assert.equal(pts[72].x, 28, '요한 묵시록은 서간 줄이 끝나는 왼쪽 끝');
  /* 긴 대각선은 줄이 바뀌는 자리에서 생긴다. 줄 안에서는 책 수에 따라 간격이
   * 달라지므로(복음서 줄은 4권이라 간격이 101) 줄 경계에서만 본다. */
  let maxBoundaryDx = 0;
  for (let i = 1; i < pts.length; i++) {
    if (pts[i].era !== pts[i - 1].era) maxBoundaryDx = Math.max(maxBoundaryDx, Math.abs(pts[i].x - pts[i - 1].x));
  }
  assert.ok(maxBoundaryDx <= 1, '줄이 바뀌는 자리에서는 수직으로 떨어진다 — 긴 대각선이 없다 (실측 ' + maxBoundaryDx + ')');
  // 3b) 줄마다 완만한 물결: 직선 행이 되지 않는다.
  pts.forEach((p) => {
    const ri = rows.findIndex((r) => p.bi >= r.range[0] && p.bi <= r.range[1]);
    assert.ok(Math.abs(p.y - (52 + ri * 58)) <= 6, '점은 자기 줄 기준선 ±6 안에 있다');
  });
  assert.equal(pts[1].y, 58, '모세오경 줄 둘째 점은 물결 위쪽(+6)');
  assert.equal(pts[3].y, 46, '모세오경 줄 넷째 점은 물결 아래쪽(−6)');
  assert.equal(pts[0].y, 52, '줄 시작점은 물결이 0이라 기준선 그대로');
  assert.equal(pts[4].y, 52, '줄 끝점은 물결이 0이라 기준선 그대로');
  // 3c) 경로는 곡선 하나로, 마지막 점에서 끝난다.
  const d = mapFns.pilgrimMapPath(pts);
  assert.ok(d.startsWith('M28 52'), '금선은 첫 점에서 시작한다');
  assert.ok(d.endsWith('28 458'), '금선은 마지막 점(요한 묵시록, 왼쪽 끝)에서 끝난다');
  assert.ok(d.includes(' C') && !d.includes(' L'), '금선은 베지에 곡선 하나다');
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

console.log('malssumgil-step5-map-plan-fix tests: OK (round dots, snake + wave path, plan stays deleted)');
