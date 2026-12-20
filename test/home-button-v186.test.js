'use strict';
// v186 — 홈 대표 버튼 소규모 수정.
// - startItemsForPlan()은 완료된 오늘 분량을 시작점에서 제외한다.
// - getActivePlan이 선언되지 않은 환경에서도 todayPortionPick()/homeHeroState()가
//   오류 없이 동작한다(typeof 안전 처리).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const homeJs = read('js/home.js');
const plansUi = read('js/plans-ui.js');
const sw = read('sw.js');

function extractFn(src, name) {
  const start = src.indexOf('function ' + name + '(');
  assert.ok(start >= 0, name + ' 함수를 찾을 수 있어야 한다');
  const next = src.indexOf('\nfunction ', start + 1);
  return src.slice(start, next === -1 ? undefined : next);
}

// --- 1) 완료된 오늘 분량 제외 (읽기 순서 세 방식 모두) ---
{
  const plan = { id: 'p1', name: '순례', readOrder: 'backlogFirst' };
  const backlog = [{ key: 'b1', book: 0, chapter: 1 }];
  const today = [
    { key: 't1', book: 0, chapter: 2, done: true },
    { key: 't2', book: 0, chapter: 3, done: false },
  ];
  for (const mode of ['backlogFirst', 'todayFirst', 'mix']) {
    const ctx = {
      backlogForPlan: () => backlog.slice(),
      todayItemsForPlan: () => today.slice(),
    };
    vm.createContext(ctx);
    vm.runInContext(extractFn(homeJs, 'startItemsForPlan'), ctx);
    const items = ctx.startItemsForPlan({ ...plan, readOrder: mode });
    assert.ok(!items.some((it) => it.key === 't1'), mode + ': 완료된 오늘 분량은 시작점에서 제외된다');
    assert.ok(items.some((it) => it.key === 't2'), mode + ': 안 읽은 오늘 분량은 남는다');
    assert.ok(items.some((it) => it.key === 'b1'), mode + ': 밀린 분량은 남는다');
  }
}

// --- 2) getActivePlan 미선언 환경에서 오류 없음 ---
{
  const plan = { id: 'p1', name: '순례' };
  const ctx = {
    savedPlans: [plan],
    todayItemsForPlan: () => [{ key: 't2', book: 0, chapter: 3, done: false }],
    backlogForPlan: () => [],
    // getActivePlan을 일부러 넣지 않는다.
  };
  vm.createContext(ctx);
  vm.runInContext(extractFn(plansUi, 'todayPortionPick'), ctx);
  vm.runInContext(extractFn(plansUi, 'homeHeroState'), ctx);
  const found = ctx.todayPortionPick();
  assert.equal(found.plan.id, 'p1', 'getActivePlan이 없어도 오늘 분량을 고른다');
  assert.equal(ctx.homeHeroState().state, 'continue', 'getActivePlan이 없어도 상태 판정이 된다');
  assert.ok(!plansUi.includes('getActivePlan&&getActivePlan()'), 'typeof 없는 getActivePlan 호출이 남아 있지 않다');
}

// --- 3) 캐시 버전 ---
assert.match(sw, /CACHE_VERSION = 'v208-today-note-web-simplify'/, 'CACHE_VERSION은 v208-today-note-web-simplify');
assert.ok(read('scripts/run-tests.js').includes('test/home-button-v186.test.js'), '신규 테스트를 npm test 실행기 목록에 연결한다');

console.log('home-button-v186: ok');
