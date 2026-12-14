'use strict';

(function attachLogosNotesDomain(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.LogosNotesDomain = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function createNotesDomain() {
  function isVerseMeditation(note) {
    if (note && (note.kind === 'line' || note.kind === 'verse')) return true;
    if (note && note.kind === 'note') return false;
    return !note.resolution && String(note.reflection || '').length <= 140 && !/\n/.test(note.reflection || '');
  }

  function compareByDateDesc(a, b) {
    return String(b.date || '').localeCompare(String(a.date || '')) ||
      String(b.created || '').localeCompare(String(a.created || ''));
  }

  /* v193: 40주간 묵상은 출처(context.programId='program40')로 갈라
   * 순례 일기와 따로 본다. 기존 기록은 출처 유무로 자동 분리된다. */
  function isProgram40Note(note) {
    return !isVerseMeditation(note) && !!(note && note.context &&
      note.context.programId === 'program40');
  }

  function filterAndSortNotes(notes, options) {
    const settings = options || {};
    const filter = settings.filter || 'all';
    const query = String(settings.query || '').trim().toLowerCase();
    const sort = settings.sort || 'new';
    const list = notes.filter(note => {
      if (filter === 'verse' && !isVerseMeditation(note)) return false;
      if (filter === 'note' && (isVerseMeditation(note) || isProgram40Note(note))) return false;
      if (filter === 'program40' && !isProgram40Note(note)) return false;
      if (!query) return true;
      return [note.verse, note.verseText, note.reflection, note.resolution, note.gratitude, note.date]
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

  return { isVerseMeditation, isProgram40Note, filterAndSortNotes, recentVerseMeditations };
});
