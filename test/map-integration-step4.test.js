'use strict';
// 순례 지도 통합 4단계 — 오늘 분량·재분배 가시성 (설계서 6절).
// - 밀린 분량 섹션은 항상 표시한다 (없으면 '밀린 분량 없음' + 모드 문구).
// - 계획 요약(공용 부품)에 재분배 모드 표시 + 켜기/끄기 버튼.
// - 두 재분배 버튼 문구·동작을 setCatchUp 하나로 통일한다.
//   rebalanceRemainingPlan은 삭제한다.
// - 오늘 배정이 없을 때 이유를 표시한다 (주일 제외·시작 전·다 읽음).
// - syncBooksTypebar 죽은 코드를 삭제한다.
// E2E 동작은 test/ui-smoke.spec.js에서 CI가 확인한다.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const plansUi = read('js/plans-ui.js');
const preview = read('js/read-preview.js');
const appJs = read('js/app.js');
const sw = read('sw.js');

function extractFn(src, name) {
  const start = src.indexOf('function ' + name + '(');
  assert.ok(start >= 0, name + ' 함수를 찾을 수 있어야 한다');
  const next = src.indexOf('\nfunction ', start + 1);
  return src.slice(start, next === -1 ? undefined : next);
}

// --- 1) 재분배 모드 표시 + 토글 (공용 부품) ---
{
  const plan = { id: 'p1', name: '나의 첫 통독', planType: 'all', start: '2026-12-06', days: 365, skipSundays: false, catchUp: 'follow' };
  const ctx = {
    planProgress: () => ({ done: 10, total: 100, pct: 10, status: '진행 중', endStr: '2027-12-05', baseEndStr: '2027-12-05', extensionDays: 0, backlog: [], skipped: 0 }),
    planOtNtProgress: () => ({ otD: 10, otT: 39, otP: 26, ntD: 0, ntT: 27, ntP: 0 }),
    todayItemsForPlan: () => [{ label: '창세기 3장', done: false }],
    planTypeLabel: () => '전체통독',
    planPaceMode: () => 'fixed',
    safe: (s) => String(s == null ? '' : s),
  };
  vm.createContext(ctx);
  vm.runInContext(extractFn(plansUi, 'planSummaryHtml'), ctx);
  // v150: 전체형에서는 재배분 행을 감추고, 축소형(읽기 화면)에서만 보인다.
  const follow = vm.runInContext(`planSummaryHtml(${JSON.stringify(plan)}, 'compact')`, ctx);
  assert.ok(follow.includes('자동 재배분 중'), 'follow 모드면 자동 재배분 중이라고 보인다');
  assert.ok(follow.includes('data-action="setCatchUp"'), '모드 토글은 setCatchUp 동작이다');
  assert.ok(follow.includes('data-mode="date"'), '끄기 버튼은 date로 바꾼다');
  assert.ok(follow.includes('>날짜 고정으로</button>'), 'follow 모드면 같은 자리에서 날짜 고정으로 되돌린다 (v151)');
  const date = vm.runInContext(`planSummaryHtml(${JSON.stringify(Object.assign({}, plan, { catchUp: 'date' }))}, 'compact')`, ctx);
  assert.ok(date.includes('날짜 고정'), 'date 모드면 날짜 고정이라고 보인다');
  assert.ok(date.includes('data-mode="follow"'), '켜기 버튼은 follow로 바꾼다');
  assert.ok(date.includes('>자동 재배분 켜기</button>'), 'date 모드면 자동 재배분 켜기 버튼이 있다');
  assert.ok(!date.includes('자동 재배분 중'), 'date 모드면 자동 재배분 중이라고 보이지 않는다');
}

// --- 2) 밀린 분량 섹션은 항상 표시한다 ---
{
  const metaEl = { innerHTML: '' };
  const boxEl = { innerHTML: '', querySelector: () => null, addEventListener: () => {} };
  const plan = { id: 'p1', name: '전체통독', planType: 'all', start: '2026-12-06', days: 365, skipSundays: false, catchUp: 'date' };
  const ctx = {
    $: (id) => ({ readPlanMeta: metaEl, readPlanPreview: boxEl }[id] || null),
    document: { querySelector: () => null, body: { classList: { toggle: () => {} } } },
    getActivePlan: () => plan,
    planProgress: () => ({ done: 10, total: 100, pct: 10, status: '진행 중', seq: [], backlog: [], skipped: 0, endStr: '2027년 12월 5일' }),
    planTypeLabel: () => '전체통독',
    todayItemsForPlan: () => [{ label: '창세기 3장', done: false, book: 0, chapter: 3 }],
    safe: (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])),
  };
  vm.createContext(ctx);
  vm.runInContext(extractFn(plansUi, 'planSummaryHtml'), ctx);
  vm.runInContext(extractFn(preview, 'todayEmptyReason'), ctx);
  vm.runInContext(extractFn(preview, 'renderReadPlanPreview'), ctx);
  // 밀린 분량이 없어도 섹션이 있다 (date 모드).
  vm.runInContext('renderReadPlanPreview()', ctx);
  assert.ok(boxEl.innerHTML.includes('read-backlog-details'), '밀린 분량이 없어도 섹션이 있다');
  assert.ok(boxEl.innerHTML.includes('밀린 분량 없음'), '밀린 분량이 없으면 그렇게 보인다');
  assert.ok(boxEl.innerHTML.includes('밀린 분량이 없습니다.'), '밀린 분량 없음 본문이 있다');
  assert.ok(!boxEl.innerHTML.includes('남은 기간에 다시 배분'), '밀린 분량이 없으면 다시 배분 버튼이 없다');
  // follow 모드면 자동 재배분 중이라고 보인다.
  plan.catchUp = 'follow';
  vm.runInContext('renderReadPlanPreview()', ctx);
  assert.ok(boxEl.innerHTML.includes('밀린 분량 없음 · 자동 재배분 중입니다'), 'follow 모드면 자동 재배분 중이라고 보인다');
  // 밀린 분량이 있으면 목록 + 3개 버튼이 보인다.
  ctx.planProgress = () => ({ done: 10, total: 100, pct: 10, status: '진행 중', seq: [], backlog: [{ book: 0, chapter: 1, label: '창세기 1장' }], skipped: 0, endStr: '2027년 12월 5일' });
  vm.runInContext('renderReadPlanPreview()', ctx);
  assert.ok(boxEl.innerHTML.includes('밀린 분량 1개 · 자세히'), '밀린 분량이 있으면 개수가 보인다');
  assert.ok(boxEl.innerHTML.includes('창세기 1장'), '밀린 분량 목록이 보인다');
  assert.ok(boxEl.innerHTML.includes('밀린 분량부터 읽기'), '밀린 분량부터 읽기 버튼이 있다');
  assert.ok(!boxEl.innerHTML.includes('남은 기간에 다시 배분'), '밀린 분량의 중복 재배분 버튼은 제거했다 (v151)');
  assert.ok(boxEl.innerHTML.includes('건너뛰기'), '건너뛰기 버튼이 있다');
}

// --- 3) 오늘 배정이 없을 때 이유를 표시한다 ---
{
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(extractFn(preview, 'todayEmptyReason'), ctx);
  // 2026-12-06은 일요일, 2026-12-07은 월요일이다.
  assert.equal(
    vm.runInContext(`todayEmptyReason({skipSundays:true, start:'2026-12-01'}, new Date('2026-12-06T12:00:00'))`, ctx),
    '주일 제외로 오늘 배정이 없습니다.', '주일 제외면 그 이유가 보인다');
  assert.equal(
    vm.runInContext(`todayEmptyReason({skipSundays:false, start:'2026-12-01'}, new Date('2026-12-07T12:00:00'))`, ctx),
    '오늘 배정된 분량이 없습니다.', '그 밖에는 배정 없음으로 보인다');
  assert.equal(
    vm.runInContext(`todayEmptyReason({skipSundays:false, start:'2026-12-01'}, new Date('2026-12-07T12:00:00'))`, ctx),
    '오늘 배정된 분량이 없습니다.', '계획을 다 읽었어도 읽기 화면에 안 보이므로 배정 없음으로 둔다');
}

// --- 4) 삭제·통일 ---
assert.ok(!plansUi.includes('function rebalanceRemainingPlan'), 'rebalanceRemainingPlan 함수는 삭제한다');
assert.ok(!plansUi.includes('data-action="rebalanceRemainingPlan"'), '이번 주 요약에 rebalanceRemainingPlan 버튼이 없다');
assert.ok(!appJs.includes('rebalanceRemainingPlan'), '액션에서도 rebalanceRemainingPlan을 지운다');
assert.ok(plansUi.includes('남은 기간에 다시 배분'), '이번 주 요약의 재분배 버튼은 그대로 둔다');
assert.ok(plansUi.includes('data-action="setCatchUp" data-mode="follow"'), '이번 주 요약의 재분배 버튼도 setCatchUp이다');
assert.ok(!preview.includes('function syncBooksTypebar'), 'syncBooksTypebar 함수는 삭제한다');
assert.ok(!preview.includes('syncBooksTypebar()'), 'syncBooksTypebar 호출도 없다');

// --- 5) 캐시 버전과 테스트 연결 ---
assert.match(sw, /CACHE_VERSION = 'v151-read-plan-tidy'/, 'CACHE_VERSION은 v137-map-cert-labels');
assert.ok(read('scripts/run-tests.js').includes('test/map-integration-step4.test.js'), '신규 테스트를 npm test 실행기 목록에 연결한다');

console.log('map-integration-step4 tests: OK (backlog always, catch-up mode, today reason, deletions)');
