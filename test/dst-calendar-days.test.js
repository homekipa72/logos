'use strict';
// DST 달력 일수 회귀 테스트 (v144).
//
// 배경: 로컬 자정끼리 빼고 86400000으로 나누면 DST 전환을 지나는 구간에서 하루가
// 적게 나온다. 2026-12-06 ~ 2027-09-11은 2027-03-14(봄 전환)를 지나 PST에서
// 279일로 계산됐고, 기대값은 280일이다. 2027-03-15의 읽기 일차도 99가 아닌 100이다.
// calendarDaysInclusive()는 Date.UTC 기준 날짜만으로 세어 시간대와 무관하게 같다.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function extractFn(src, name) {
  const start = src.indexOf('function ' + name + '(');
  assert.ok(start >= 0, name + ' 함수를 찾을 수 있어야 한다');
  const next = src.indexOf('\nfunction ', start + 1);
  return src.slice(start, next === -1 ? undefined : next);
}

const domain = fs.readFileSync(require.resolve('../js/plans-domain.js'), 'utf8');
const plansUi = fs.readFileSync(require.resolve('../js/plans-ui.js'), 'utf8');

// 1) 헬퍼 자체: DST를 지나는 구간도 달력 일수와 같다.
{
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(extractFn(domain, 'calendarDaysInclusive'), ctx);
  const d = (y, m, day) => new Date(y, m - 1, day);
  assert.equal(ctx.calendarDaysInclusive(d(2026, 12, 6), d(2027, 9, 11)), 280, '2026-12-06 ~ 2027-09-11 = 280일');
  assert.equal(ctx.calendarDaysInclusive(d(2026, 12, 6), d(2027, 3, 15)), 100, '봄 전환 다음 날은 100일차');
  assert.equal(ctx.calendarDaysInclusive(d(2027, 3, 13), d(2027, 3, 15)), 3, '전환일을 낀 3일');
  assert.equal(ctx.calendarDaysInclusive(d(2027, 3, 15), d(2027, 3, 15)), 1, '같은 날은 1일');
  assert.equal(ctx.calendarDaysInclusive(new Date('invalid'), d(2027, 3, 15)), 0, '잘못된 날짜는 0일');
}

// 2) 남은 로컬 자정 나눗셈이 없어야 한다: plans-domain.js와 plans-ui.js의
// 86400000은 헬퍼 안의 Date.UTC 계산 한 곳씩만 남는다. (backup.js의 경과
// 일수는 절대 시간 차이므로 범위 밖이다.)
for (const [label, src] of [['plans-domain.js', domain], ['plans-ui.js', plansUi]]) {
  const hits = (src.match(/86400000/g) || []).length;
  assert.equal(hits, 1, label + '의 86400000은 헬퍼 한 곳만 남아야 한다');
}

// 3) rawPlanReadingDay: 주일 제외가 아닌 계획의 읽기 일차.
{
  const ctx = { start: '2026-12-06' };
  vm.createContext(ctx);
  vm.runInContext(
    extractFn(domain, 'calendarDaysInclusive') + '\n'
    + extractFn(domain, 'countReadingDaysElapsed') + '\n'
    + extractFn(domain, 'rawPlanReadingDay') + '\n',
    ctx,
  );
  assert.equal(
    ctx.rawPlanReadingDay({ start: '2026-12-06' }, new Date(2027, 2, 15)), 100,
    '2027-03-15는 100일차여야 한다',
  );
  assert.equal(
    ctx.rawPlanReadingDay({ start: '2026-12-06' }, new Date(2026, 11, 6)), 1,
    '시작일은 1일차이다',
  );
}

// 4) planComputedReadingDays: 종료일 방식의 계산된 기간.
{
  const els = {
    autoMode: { value: 'endDate' },
    autoDays: { value: '365' },
    autoPerDay: { value: '3' },
    autoEnd: { value: '2027-09-11' },
    start: { value: '2026-12-06' },
  };
  const ctx = {
    $: (id) => els[id] || null,
    totalChapters: () => 1328,
    start: '2026-12-06',
    days: 365,
  };
  vm.createContext(ctx);
  vm.runInContext(
    extractFn(plansUi, 'calendarDaysInclusive') + '\n'
    + extractFn(plansUi, 'planComputedReadingDays') + '\n',
    ctx,
  );
  assert.equal(ctx.planComputedReadingDays(), 280, '종료일 방식 계산된 기간은 280일');
}

console.log('dst-calendar-days tests: OK (DST를 지나는 달력 일수가 시간대와 무관하게 같다)');
