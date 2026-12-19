'use strict';
// v196: 한 프로그램만 진행, 중단·삭제, 프로그램별 기록 출처 분리.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const notesDomain = require('../js/notes-domain.js');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

const records = [
  { id: 'mal', kind: 'note', date: '2026-03-01', created: '2026-03-01T09:00:00Z', reflection: '말씀', resolution: '실천', context: { programId: 'malssumgil', recordType: 'pilgrim-diary', planId: 'p1', runId: 'p1' } },
  { id: 'mal-verse', kind: 'verse', date: '2026-03-02', created: '2026-03-02T09:00:00Z', reflection: '구절', context: { programId: 'malssumgil', recordType: 'verse-meditation', planId: 'p1', runId: 'p1' } },
  { id: 'p40', kind: 'note', date: '2026-03-03', created: '2026-03-03T09:00:00Z', reflection: '40', resolution: '실천', context: { programId: 'program40', recordType: 'meditation-note', runId: 'r1', week: 1, day: 1 } },
  { id: 'p40-verse', kind: 'verse', date: '2026-03-04', created: '2026-03-04T09:00:00Z', reflection: '40 구절', context: { programId: 'program40', recordType: 'verse-meditation', runId: 'r1', week: 1, day: 1 } },
  { id: 'old-p40', kind: 'note', date: '2026-03-05', created: '2026-03-05T09:00:00Z', reflection: '옛 여정', resolution: '실천', context: { programId: 'program40', recordType: 'meditation-note', runId: 'old', week: 1, day: 1 } },
  { id: 'legacy', kind: 'note', date: '2026-03-06', created: '2026-03-06T09:00:00Z', reflection: '기존', resolution: '실천' },
  { id: 'general', kind: 'note', date: '2026-03-07', created: '2026-03-07T09:00:00Z', reflection: '일반', resolution: '실천', context: { programId: 'general', recordType: 'meditation-note' } }
];
assert.deepEqual(
  notesDomain.filterAndSortNotes(records, { program: 'malssumgil', runId: 'p1', sort: 'old' }).map((n) => n.id),
  ['mal', 'mal-verse'], '말씀의 길 안에는 현재 계획 기록만 나온다');
assert.deepEqual(
  notesDomain.filterAndSortNotes(records, { program: 'program40', runId: 'r1', sort: 'old' }).map((n) => n.id),
  ['p40', 'p40-verse'], '40주간 안에는 현재 여정 묵상노트와 구절 묵상만 나온다');
assert.deepEqual(
  notesDomain.filterAndSortNotes(records, { program: 'legacy' }).map((n) => n.id),
  ['legacy'], '출처 없는 기존 기록은 기존 기록으로 보관한다');
assert.equal(notesDomain.noteProgramId(records[5]), 'legacy');
assert.equal(notesDomain.noteRecordType(records[3]), 'verse-meditation');

const p40 = read('js/program-40weeks.js');
for (const name of ['startProgramRun', 'pauseProgramRun', 'resumeProgramRun', 'deleteProgramRun', 'completedDays', 'deletedRuns']) {
  assert.ok(p40.includes(name), '40주간 여정 상태: ' + name);
}
assert.ok(p40.includes("state.status !== 'in_progress'"), '중단 중에는 자동 진행·발급하지 않는다');
const catalog = read('js/program-catalog.js');
for (const name of ['readingProgramStates', 'activeReadingPrograms', 'pauseReadingProgram', 'resumeReadingProgram', 'deleteReadingProgram']) {
  assert.ok(catalog.includes(name), '프로그램 상태 모델: ' + name);
}
const home = read('js/logos-home.js');
assert.ok(home.includes('library-active'), '진행 책 중심 메인');
assert.ok(home.includes("album: { title: '증표·인증서'"), '증표·인증서 작은 책');
assert.ok(home.includes('프로그램 중단') && home.includes('진행 기록 삭제'), '중단과 삭제 구분');
const sync = read('js/cloud-sync.js');
assert.ok(sync.includes('deletedRuns') && sync.includes('completedDays'), '동기화가 삭제 기록과 여정 완료를 보존한다');
const backup = read('js/backup.js');
assert.ok(backup.includes('deletedRuns') && backup.includes('completedDays'), '백업 복원이 여정 상태를 보존한다');
assert.ok(read('scripts/run-tests.js').includes('test/program-pause-records-v196.test.js'));
console.log('program pause/records v196: ok');
