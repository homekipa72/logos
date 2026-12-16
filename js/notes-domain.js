'use strict';

(function attachLogosNotesDomain(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.LogosNotesDomain = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function createNotesDomain() {
  const PROGRAM_LABELS = {
    malssumgil: '말씀의 길',
    chrono: '연대순 통독',
    program40: '성경통독 40주간',
    program100: '성경통독 100주간',
    today: '오늘의 말씀',
    general: '일반 기록',
    legacy: '기존 기록'
  };
  const TYPE_LABELS = {
    'pilgrim-diary': '순례 일기',
    'meditation-note': '묵상노트',
    'verse-meditation': '구절 묵상'
  };

  function isVerseMeditation(note) {
    if (note && (note.kind === 'line' || note.kind === 'verse')) return true;
    if (note && note.kind === 'note') return false;
    return !!(note && !note.resolution &&
      String(note.reflection || '').length <= 140 &&
      !/\n/.test(note.reflection || ''));
  }
  function compareByDateDesc(a, b) {
    return String(b.date || '').localeCompare(String(a.date || '')) ||
      String(b.created || '').localeCompare(String(a.created || ''));
  }
  function noteProgramId(note) {
    const id = note && note.context && note.context.programId;
    return PROGRAM_LABELS[id] ? id : 'legacy';
  }
  function noteRecordType(note) {
    const type = note && note.context && note.context.recordType;
    if (TYPE_LABELS[type]) return type;
    if (isVerseMeditation(note)) return 'verse-meditation';
    return noteProgramId(note) === 'program40' || noteProgramId(note) === 'program100'
      ? 'meditation-note' : 'pilgrim-diary';
  }
  function noteRunId(note) {
    const c = (note && note.context) || {};
    return c.runId || c.planId || (noteProgramId(note) === 'program40' ? 'legacy-program40' : '');
  }
  function isProgram40Note(note) {
    return noteProgramId(note) === 'program40' && !isVerseMeditation(note);
  }
  function filterAndSortNotes(notes, options) {
    const settings = options || {};
    const filter = settings.filter || 'all';
    const program = settings.program || 'all';
    const type = settings.type || 'all';
    const runId = settings.runId || '';
    const query = String(settings.query || '').trim().toLowerCase();
    const sort = settings.sort || 'new';
    const list = notes.filter(note => {
      const pid = noteProgramId(note);
      const rtype = noteRecordType(note);
      if (program !== 'all' && pid !== program) return false;
      if (type !== 'all' && rtype !== type) return false;
      if (runId && noteRunId(note) !== runId) return false;
      if (filter === 'verse' && !isVerseMeditation(note)) return false;
      if (filter === 'note' && (isVerseMeditation(note) || isProgram40Note(note))) return false;
      if (filter === 'program40' && !isProgram40Note(note)) return false;
      if (!query) return true;
      return [note.verse, note.verseText, note.reflection, note.resolution,
        note.gratitude, note.date, PROGRAM_LABELS[pid], TYPE_LABELS[rtype]]
        .join(' ').toLowerCase().includes(query);
    });
    if (sort === 'upd') {
      list.sort((a, b) => String(b.updated || '').localeCompare(String(a.updated || '')));
    } else if (sort === 'old') {
      list.sort((a, b) => -compareByDateDesc(a, b));
    } else {
      list.sort(compareByDateDesc);
    }
    return list;
  }
  function recentVerseMeditations(notes, limit) {
    const max = Number.isInteger(limit) && limit >= 0 ? limit : 8;
    return notes.filter(isVerseMeditation).slice().sort(compareByDateDesc).slice(0, max);
  }
  return {
    PROGRAM_LABELS, TYPE_LABELS,
    isVerseMeditation, isProgram40Note,
    noteProgramId, noteRecordType, noteRunId,
    filterAndSortNotes, recentVerseMeditations
  };
});
