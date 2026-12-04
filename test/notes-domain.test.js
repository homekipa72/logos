'use strict';

const assert = require('node:assert/strict');
const {
  isVerseMeditation,
  filterAndSortNotes,
  recentVerseMeditations
} = require('../js/notes-domain.js');

const notes = [
  { id: 'old-verse', kind: 'line', date: '2026-01-01', created: '2026-01-01T09:00:00Z', updated: '2026-01-02T09:00:00Z', verse: '창세기 1,1', reflection: '첫 묵상' },
  { id: 'new-note', kind: 'note', date: '2026-03-01', created: '2026-03-01T09:00:00Z', updated: '2026-03-03T09:00:00Z', verse: '', reflection: '하느님께 감사', resolution: '감사하기' },
  { id: 'new-verse', kind: 'verse', date: '2026-03-01', created: '2026-03-02T09:00:00Z', updated: '2026-03-02T09:00:00Z', verse: '시편 23,1', reflection: '주님은 나의 목자' },
  { id: 'legacy-short', date: '2026-02-01', created: '2026-02-01T09:00:00Z', reflection: '오래된 짧은 기록' },
  { id: 'legacy-long', date: '2026-02-02', created: '2026-02-02T09:00:00Z', reflection: '말씀\n을 나눈 예전 기록' }
];

assert.equal(isVerseMeditation({ kind: 'verse' }), true);
assert.equal(isVerseMeditation({ kind: 'line' }), true, 'legacy line notes remain verse meditations');
assert.equal(isVerseMeditation({ kind: 'note', reflection: '짧은 글' }), false);
assert.equal(isVerseMeditation({ reflection: '짧은 기록' }), true, 'legacy compact entries keep their previous classification');
assert.equal(isVerseMeditation({ reflection: '한 줄\n두 줄' }), false);
assert.equal(isVerseMeditation({ reflection: '짧은 글', resolution: '실천' }), false);

assert.deepEqual(
  filterAndSortNotes(notes, { filter: 'verse', sort: 'new' }).map(note => note.id),
  ['new-verse', 'legacy-short', 'old-verse']
);
assert.deepEqual(
  filterAndSortNotes(notes, { filter: 'note', sort: 'old' }).map(note => note.id),
  ['legacy-long', 'new-note']
);
assert.deepEqual(
  filterAndSortNotes(notes, { query: '  하느님께 감사  ', sort: 'new' }).map(note => note.id),
  ['new-note']
);
assert.deepEqual(
  filterAndSortNotes(notes, { query: '시편 23', sort: 'new' }).map(note => note.id),
  ['new-verse']
);
assert.deepEqual(
  filterAndSortNotes(notes, { sort: 'upd' }).map(note => note.id),
  ['new-note', 'new-verse', 'old-verse', 'legacy-short', 'legacy-long']
);
assert.deepEqual(
  recentVerseMeditations(notes, 2).map(note => note.id),
  ['new-verse', 'legacy-short']
);
assert.deepEqual(recentVerseMeditations(notes, 0), []);

console.log('notes domain tests: OK (legacy classification, filtering, search, sort, recent entries)');
