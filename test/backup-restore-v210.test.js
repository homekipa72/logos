'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(require.resolve('../js/backup.js'), 'utf8');
const calls = [];
const context = {
  console,
  Date,
  JSON,
  Math,
  Number,
  store: {},
  isPlainObj: value => !!value && typeof value === 'object' && !Array.isArray(value),
  ymdLocal: () => '2026-12-20',
  $: () => null,
  safe: value => String(value),
  normalizeNotes: () => calls.push('normalizeNotes'),
  persistPlans: () => calls.push('persistPlans'),
  persistCompletedPlans: () => calls.push('persistCompletedPlans'),
  persistVerseShelf: () => calls.push('persistVerseShelf'),
  persistLastRead: () => calls.push('persistLastRead'),
  persistCumulativeReading: () => calls.push('persistCumulativeReading'),
  savePlanReadingState: () => calls.push('savePlanReadingState'),
  backfillCumulative: () => calls.push('backfillCumulative'),
  saveBadgeState: () => calls.push('saveBadgeState'),
  setActivePlan: value => { calls.push('setActivePlan'); context.activePlanId = value; },
  saveVerseData: () => calls.push('saveVerseData'),
  rebuildPlanSeq: () => calls.push('rebuildPlanSeq'),
  setPlanTypeSelectValue: () => {},
  renderSavedPlans: () => {},
  renderReadPlanPreview: () => {},
  dashboard: () => {},
  stats: () => {},
  preview: () => {},
  applyTextStyle: () => {}
};
Object.assign(context, {
  days: 30,
  start: '2026-01-01',
  planType: 'all',
  customPeriodSet: [],
  customBookSet: [],
  savedPlans: [{ id: 'current' }],
  completedPlans: [{ id: 'old-completion' }],
  verseShelf: [],
  activePlanId: 'current',
  lastReadByPlan: {},
  planReadingState: {},
  cumulativeReading: {},
  chapterRead: { old: true },
  verseRead: {},
  verseTotal: {},
  notes: [{ id: 'old-note' }],
  badgeAwards: {},
  badgeCompleteSnap: {}
});
vm.createContext(context);
vm.runInContext(source, context, { filename: 'backup.js' });
const evaluate = expression => vm.runInContext(expression, context);
const valid = data => evaluate('isValidBackup')(data);

assert.equal(valid({ v: 2 }), false, '형식 번호만 있는 파일은 거부');
assert.equal(valid({ v: 2, exportedAt: '2026-12-20T00:00:00.000Z' }), false, '내보낸 시각만 있는 파일은 거부');
assert.equal(valid({ v: 2, savedPlans: [] }), false, '한 항목만 있는 파일은 거부');
assert.equal(valid({ v: 2, savedPlans: [], notes: [] }), false, '핵심 묶음이 부족한 파일은 거부');
assert.equal(valid({ v: 2, savedPlans: [], notes: [], chapterRead: {} }), true, '빈 상태의 실제 백업 형태는 허용');
assert.equal(valid({ v: 2, savedPlans: {}, notes: [], chapterRead: {} }), false, '잘못된 배열 타입은 거부');
assert.equal(valid({ v: 2, savedPlans: [], notes: [], chapterRead: [], verseRead: {}, planReadingState: {} }), false, '잘못된 객체 타입은 거부');
assert.equal(valid({ v: 1, savedPlans: [], notes: [], chapterRead: {} }), false, 'v208부터 옛 백업 형식은 거부');
assert.equal(valid({}), false, '빈 객체는 거부');

(async () => {
  const restored = {
    v: 2,
    exportedAt: '2026-12-20T00:00:00.000Z',
    days: 90,
    start: '2027-02-03',
    planType: 'all',
    chapterRead: { '1:2': true },
    verseRead: { '1:2': [1, 2] },
    savedPlans: [{ id: 'restored-plan' }],
    completedPlans: [{ id: 'restored-completion' }],
    verseShelf: [{ id: 'saved-verse' }],
    activePlanId: 'restored-plan',
    lastReadByPlan: { 'restored-plan': '1:2' },
    planReadingState: { 'restored-plan': { chapters: { '1:2': true }, verses: {} } },
    cumulativeReading: { '1:2': true },
    notes: [{ id: 'restored-note', text: '복원 테스트' }],
    badgeAwards: { first: true },
    reading: {}
  };
  await evaluate('applyBackup')(restored, { skipConfirm: true, skipRecovery: true });
  assert.deepEqual(JSON.parse(JSON.stringify(evaluate('chapterRead'))), { '1:2': true });
  assert.deepEqual(JSON.parse(JSON.stringify(evaluate('savedPlans'))), [{ id: 'restored-plan' }]);
  assert.deepEqual(JSON.parse(JSON.stringify(evaluate('notes'))), [{ id: 'restored-note', text: '복원 테스트' }]);
  assert.deepEqual(JSON.parse(JSON.stringify(evaluate('verseShelf'))), [{ id: 'saved-verse' }]);
  assert.equal(evaluate('activePlanId'), 'restored-plan');
  for (const expected of ['persistPlans', 'persistVerseShelf', 'savePlanReadingState', 'saveVerseData']) {
    assert.ok(calls.includes(expected), `${expected} persistence path called`);
  }

  const beforeRejected = JSON.parse(JSON.stringify(evaluate('completedPlans')));
  await assert.rejects(
    evaluate('applyBackup')({ v: 2 }, { skipConfirm: true, skipRecovery: true }),
    /invalid backup shape/,
    '빈 백업은 적용 단계에서도 거부'
  );
  assert.deepEqual(
    JSON.parse(JSON.stringify(evaluate('completedPlans'))),
    beforeRejected,
    '거부된 백업은 현재 데이터 변경 안 함'
  );

  console.log('backup-restore-v210 tests: OK (empty backup rejection, validation, restore)');
})().catch(error => { console.error(error); process.exitCode = 1; });
