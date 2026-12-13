'use strict';
// 설계 2-5번 — 이번 주 말씀의 길 요약이 순례 지도 화면에 실제로 그려지는지 확인한다.
// 버그: renderWeeklySummary()를 부르는 곳이 없어 화면에 "기록을 계산하는 중입니다."만
// 계속 보였다. 유일한 호출자는 그 함수 자신이 만드는 계획 선택 상자의 변경
// 핸들러라 닭과 달걀이라 절대 실행되지 않았다. stats()가 진입 시 부르도록 고쳤다.
// E2E 동작은 test/ui-smoke.spec.js에서 CI가 확인한다.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const statsJs = read('js/stats.js');
const plansUi = read('js/plans-ui.js');
const navigationJs = read('js/navigation.js');
const sw = read('sw.js');

function extractFn(src, name) {
  const start = src.indexOf('function ' + name + '(');
  assert.ok(start >= 0, name + ' 함수를 찾을 수 있어야 한다');
  const next = src.indexOf('\nfunction ', start + 1);
  return src.slice(start, next === -1 ? undefined : next);
}

// --- 1) stats()가 이번 주 요약을 부른다 (닭과 달걀 끊기) ---
{
  const statsFn = extractFn(statsJs, 'stats');
  assert.ok(statsFn.includes('renderWeeklySummary();'), 'stats()는 renderWeeklySummary()를 불러야 한다');
  assert.ok(
    statsFn.indexOf('renderPlanItemProgress();') < statsFn.indexOf('renderWeeklySummary();'),
    '이번 주 요약은 진행 중 카드 뒤에 그린다'
  );
  assert.ok(
    navigationJs.includes("if(id==='stats')stats();"),
    '순례 지도 화면에 들어가면 stats()가 실행돼야 한다'
  );
  assert.ok(
    !plansUi.includes("data-change=\"weeklyPlan\"") || plansUi.includes('function renderWeeklySummary'),
    'weeklyPlan 선택 상자는 renderWeeklySummary()가 만든다'
  );
}

// --- 2) renderWeeklySummary 동작: 계획이 있으면 이번 주 완료가 보인다 ---
{
  // 함수와 같은 방식으로 이번 주 월요일을 구한다 (로컬 날짜 기준).
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const monday = new Date(today); monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  const ymdLocal = (d) => {
    const z = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate());
  };
  const at = (offset) => {
    const d = new Date(monday); d.setDate(d.getDate() + offset); return d;
  };
  // 월 2장(1장 읽음), 화 1장(0장), 수 2장(2장 읽음), 목~일 배정 없음 → 완료 3 / 5.
  const schedule = new Map([
    [ymdLocal(at(0)), [{ book: 0, chapter: 1 }, { book: 0, chapter: 2 }]],
    [ymdLocal(at(1)), [{ book: 0, chapter: 3 }]],
    [ymdLocal(at(2)), [{ book: 0, chapter: 4 }, { book: 0, chapter: 5 }]],
  ]);
  const done = new Set(['0:1', '0:4', '0:5']);
  const el = { innerHTML: '', textContent: '기록을 계산하는 중입니다.' };
  const plan = { id: 'p1', name: '테스트 계획', planType: 'all', start: ymdLocal(at(0)), days: 365, skipSundays: false };
  const ctx = {
    $: (id) => (id === 'weeklySummary' ? el : null),
    savedPlans: [plan],
    store: {},
    activePlanId: 'p1',
    planSchedule: () => [...schedule.entries()].map(([date, items]) => ({ date, items })),
    ymdLocal,
    planChapterDone: (id, key) => done.has(key),
    verseKey: (b, c) => b + ':' + c,
    planPaceMode: () => 'fixed',
    safe: (s) => String(s == null ? '' : s),
  };
  vm.createContext(ctx);
  vm.runInContext(extractFn(plansUi, 'renderWeeklySummary'), ctx);
  vm.runInContext('renderWeeklySummary()', ctx);
  assert.ok(!el.innerHTML.includes('기록을 계산하는 중입니다.'), '요약이 그려지면 계산 중 문구는 사라진다');
  assert.ok(el.innerHTML.includes('이번 주 완료'), '이번 주 완료 카드가 보인다');
  assert.ok(el.innerHTML.includes('3 / 5'), '이번 주 완료는 3 / 5다 (월 1 + 화 0 + 수 2)');
  assert.ok(el.innerHTML.includes('data-pct="60"'), '진행 막대는 60%다');
  assert.ok(el.innerHTML.includes('연속 달성 읽기일'), '연속 달성 읽기일이 보인다');
  assert.ok(!el.innerHTML.includes('data-change="weeklyPlan"'), '계획 선택 상자는 삭제됐다 (v152, 계획 1개)');
  assert.ok(!el.innerHTML.includes('남은 기간에 다시 배분'), '다시 배분 버튼은 삭제됐다 (v152)');
  assert.ok(!el.innerHTML.includes('이번 주 일정 기준으로 계산합니다'), '계산 기준 문구는 삭제됐다 (v152)');
}

// --- 3) renderWeeklySummary 동작: 계획이 없으면 없다고 보인다 ---
{
  const el = { innerHTML: '', textContent: '기록을 계산하는 중입니다.' };
  const ctx = {
    $: (id) => (id === 'weeklySummary' ? el : null),
    savedPlans: [],
    store: {},
    activePlanId: undefined,
    planSchedule: () => { throw new Error('계획이 없으면 일정을 만들지 않는다'); },
    ymdLocal: (d) => d.toISOString().slice(0, 10),
    planChapterDone: () => false,
    verseKey: (b, c) => b + ':' + c,
    planPaceMode: () => 'fixed',
    safe: (s) => String(s == null ? '' : s),
  };
  vm.createContext(ctx);
  vm.runInContext(extractFn(plansUi, 'renderWeeklySummary'), ctx);
  vm.runInContext('renderWeeklySummary()', ctx);
  assert.equal(el.textContent, '저장된 말씀의 길이 없습니다.', '계획이 없으면 없다고 보인다');
}

// --- 4) 캐시 버전과 테스트 연결 ---
assert.match(sw, /CACHE_VERSION = 'v184-program40-vault-progress'/, 'CACHE_VERSION은 v184-program40-vault-progress');
assert.ok(read('scripts/run-tests.js').includes('test/design2-5-weekly-summary.test.js'), '신규 테스트를 npm test 실행기 목록에 연결한다');

console.log('design2-5-weekly-summary tests: OK (stats calls summary, renders 3/5, no-plan message)');
