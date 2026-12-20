'use strict';
// 순례 지도 통합 3단계 — 계획 요약 공용 부품 planSummaryHtml (설계서 5절).
// - planSummaryHtml(p, mode): 순례 지도 진행 중 카드와 읽기 화면 계획 카드가
//   같은 요약을 쓴다. 전체형(순례 지도): 이름·범위·시작일·종료일·진도·상태·
//   오늘·밀림·건너뜀 + 구약·신약 미니 막대. 축소형(읽기 화면): 이름·범위·
//   시작일·진도·상태 한 줄. 기간·종료일은 전체형에서만 본다.
// - 읽기 화면 카드는 축소형 + 수정 버튼만 남기고, 아랫줄(read-plan-sub)은 없앤다.
// E2E 동작은 test/ui-smoke.spec.js에서 CI가 확인한다.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const plansUi = read('js/plans-ui.js');
const preview = read('js/read-preview.js');
const css = require('./css-all').readCss();
const sw = read('sw.js');

function extractFn(src, name) {
  const start = src.indexOf('function ' + name + '(');
  assert.ok(start >= 0, name + ' 함수를 찾을 수 있어야 한다');
  const next = src.indexOf('\nfunction ', start + 1);
  return src.slice(start, next === -1 ? undefined : next);
}
const plan = { id: 'p1', name: '나의 첫 통독', planType: 'all', start: '2026-12-06', days: 365, skipSundays: false };
function baseCtx(extra) {
  return Object.assign({
    planProgress: () => ({
      done: 10, total: 100, pct: 10, status: '진행 중',
      endStr: '2027-12-05', baseEndStr: '2027-12-05', extensionDays: 0,
      backlog: [{ book: 0, chapter: 1 }], skipped: 0,
    }),
    planOtNtProgress: () => ({ otD: 10, otT: 39, otP: 26, ntD: 0, ntT: 27, ntP: 0 }),
    todayItemsForPlan: () => [{ label: '창세기 3장', done: false }, { label: '창세기 4장', done: true }],
    planTypeLabel: () => '전체통독',
    planPaceMode: () => 'fixed',
    safe: (s) => String(s == null ? '' : s),
  }, extra || {});
}
function runSummary(p, mode) {
  const ctx = baseCtx();
  vm.createContext(ctx);
  vm.runInContext(extractFn(plansUi, 'planSummaryHtml'), ctx);
  return vm.runInContext(`planSummaryHtml(${JSON.stringify(p)}, ${JSON.stringify(mode)})`, ctx);
}

// --- 1) 전체형: 순례 지도 진행 중 카드의 요약과 같다 ---
{
  const html = runSummary(plan);
  assert.ok(html.includes('나의 첫 통독'), '전체형에 계획 이름');
  assert.ok(html.includes('전체통독'), '전체형에 범위');
  assert.ok(html.includes('2026-12-06 시작'), '전체형에 시작일');
  assert.ok(html.includes('2027-12-05까지'), '전체형에 종료일');
  assert.ok(html.includes('<b>10</b><span class="muted"> / 100장</span>'), '전체형에 진도 n/m장');
  assert.ok(html.includes('10%'), '전체형에 %');
  assert.ok(html.includes('진행 중'), '전체형에 상태');
  // v150: 전체형에서 오늘·밀림 행은 감춘다.
  assert.ok(!html.includes('오늘 <b>1/2</b>'), '전체형에 오늘 n/m은 없다 (v150)');
  assert.ok(!html.includes('밀림 <b>1</b>'), '전체형에 밀림 n은 없다 (v150)');
  assert.ok(html.includes('구약'), '전체형에 구약 미니 막대');
  assert.ok(html.includes('10/39 · 26%'), '전체형에 구약 진도');
  assert.ok(html.includes('신약'), '전체형에 신약 미니 막대');
  assert.ok(html.includes('0/27 · 0%'), '전체형에 신약 진도');
}

// --- 2) 축소형: 읽기 화면 계획 카드, 미리보기 형식(화면 정리 B) ---
{
  const html = runSummary(plan, 'compact');
  assert.ok(html.includes('나의 첫 통독'), '축소형에 계획 이름');
  assert.ok(html.includes('전체통독'), '축소형에 범위');
  assert.ok(html.includes('2026-12-06 시작'), '축소형에 시작일');
  assert.ok(html.includes('총 100개 분량'), '축소형 큰 제목에 총 분량');
  assert.ok(html.includes('<b>10</b>'), '축소형에 진도');
  assert.ok(html.includes('10%'), '축소형에 진도율');
  assert.ok(html.includes('진행 중'), '축소형에 상태');
  assert.ok(html.includes('read-plan-title'), '축소형은 미리보기 형식 큰 제목');
  assert.ok(!html.includes('2027-12-05까지'), '축소형에 종료일이 없다 (전체형에서 본다)');
  assert.ok(!html.includes('read-plan-sub'), '축소형에 아랫줄이 없다');
  // 이름이 범위와 같으면 한 번만 보인다.
  const dup = runSummary(Object.assign({}, plan, { name: '전체통독' }), 'compact');
  assert.equal((dup.match(/전체통독/g) || []).length, 1, '이름과 범위가 같으면 한 번만 보인다');
}

// --- 3) 두 카드가 공용 부품을 쓴다 ---
assert.ok(plansUi.includes('function planSummaryHtml(p, mode)'), '공용 부품 함수가 있다');
assert.ok(plansUi.includes('planSummaryHtml(p)'), '진행 중 카드는 전체형 공용 부품을 쓴다');
assert.ok(!preview.includes("planSummaryHtml(p,'compact')"), 'v206: 상세 메타는 요약 중복 없이 범위만 보인다');
assert.ok(preview.includes('btnEditPlan'), '수정 버튼은 계획 카드 오른쪽 위에 있다 (v151)');
assert.ok(!preview.includes('read-plan-sub'), '읽기 화면 카드에 아랫줄이 없다');
assert.ok(!preview.includes('durText'), '읽기 화면 카드에 기간을 직접 적지 않는다');
assert.ok(!preview.includes('endText'), '읽기 화면 카드에 종료일을 직접 적지 않는다');
assert.ok(!css.includes('.read-plan-sub{'), '아랫줄 CSS는 삭제한다');

// --- 4) 캐시 버전과 테스트 연결 ---
assert.match(sw, /CACHE_VERSION = 'v208-today-note-web-simplify'/, 'CACHE_VERSION은 v137-map-cert-labels');
assert.ok(read('scripts/run-tests.js').includes('test/map-integration-step3.test.js'), '신규 테스트를 npm test 실행기 목록에 연결한다');

console.log('map-integration-step3 tests: OK (plan summary full/compact, both cards)');
