'use strict';
/* program-40weeks.js — 성경통독 40주간 도메인 (v177).
 *
 * 확정된 규칙 (41weeks-design.md, Johannes 확인 2026-12-11):
 * - 41주(1–41주), 첫날–엿샛날 읽기 + 이렛날 동영상강의. 가톨릭 성경 73권 전체.
 * - 실제 요일은 고정하지 않는다. 요일 표시는 선택 기능이며 기본값은 꺼짐이다.
 * - 절 단위 정확 연동: 그날 배정된 절이 모두 읽음 표시되어야 그날 출석칸이 채워진다.
 *   장을 나누는 날(창세기 18,15 / 18,16)은 절 단위로 나뉘어 계산한다.
 * - 복습일(39·40주 엿샛날): 그 주 첫날–닷샛날 읽기를 모두 마치면 자동으로 채워진다.
 * - 이렛날 영상: 앱 안에서 재생, 진행률 90% 이상이면 시청 완료.
 * - 주간 마스터: 7일(읽기 6일 + 영상 1일)이 모두 완료되면 발급하고 증표함에 저장한다.
 *   동시에 퍼즐 조각 1개가 열린다. 1–40주는 조각 1개씩, 41주는 금빛 테두리 + 완주 증서.
 * - 통독 프로그램은 한 번에 하나만 진행한다. 중단한 여정은 보관해
 *   같은 자리에서 이어서 시작하고, 삭제한 여정은 기록을 남긴 채 처음부터 시작한다.
 *
 * 읽기 기록을 읽는 곳 (union 규칙):
 * - 성경 화면에서 절을 누르면, 걷기 계획이 있으면 그 계획의 상태에,
 *   없으면 전역 verseRead에 표시가 남는다. 프로그램은 두 곳을 합쳐서 본다.
 *   (한 번 읽은 절은 어느 곳에 표시됐든 읽은 것으로 본다.)
 * - 장 완료 표시가 있으면 그 장의 절은 모두 읽은 것으로 본다.
 * - 장의 총 절 수는 verseTotal 캐시에서 읽는다. 표시가 있는데 총 절 수를
 *   모르는 장(다른 기기에서 동기화된 표시 등)만 /api/bible로 받아온다.
 *   표시가 전혀 없는 장은 총 절 수 없이도 미완료로 판정할 수 있어 받아오지 않는다.
 *   그래서 전체 현황을 볼 때도 수백 장을 받아오지 않는다.
 */
(function attachProgram40(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.Program40 = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function createProgram40() {
  const VIDEO_COMPLETE_RATIO = 0.9;
  const TOTAL_WEEKS = 41;
  const DAYS_PER_WEEK = 7;
  const DAY_NAMES = ['첫날', '이튿날', '사흗날', '나흗날', '닷샛날', '엿샛날', '이렛날'];
  const WEEKDAYS = ['월요일', '화요일', '수요일', '목요일', '금요일', '토요일', '주일'];
  const WEEKDAY_SHORT = ['월', '화', '수', '목', '금', '토', '주일'];
  const KIND = { READING: 0, VIDEO: 1, REVIEW: 2 };
  const STATE_KEY = 'program40weeks_v1';
  const VERSE_JOHN_1_14 = '말씀이 사람이 되시어 우리 가운데 사셨다';
  const VERSE_JOHN_1_14_REF = '요한 1,14';

  function getData() {
    const d = (typeof globalThis !== 'undefined' && globalThis.Program40Data) || null;
    if (!d || !d.PROGRAM40_DAYS) throw new Error('Program40Data가 없습니다 (program-40weeks-data.js를 먼저 불러오세요).');
    return d;
  }
  function getBooks() {
    /* data.js의 books는 const 선언이라 globalThis에 붙지 않는다(v178 수정).
     * 브라우저에서는 같은 전역 스코프의 books를 직접 읽고,
     * Node 테스트에서는 globalThis.books를 읽는다. */
    const b = (typeof books !== 'undefined' && books)
      || (typeof globalThis !== 'undefined' && globalThis.books) || null;
    if (!b) throw new Error('books가 없습니다 (js/data.js를 먼저 불러오세요).');
    return b;
  }
  function keyOf(bi, ch) { return bi + ':' + ch; }
  function bookChapters(bi) { return getBooks()[bi][2]; }
  function bookName(bi) { return getBooks()[bi][0]; }
  function bookCode(bi) { return getBooks()[bi][3]; }

  /* ---------- 데이터 조회 (순수) ---------- */

  function programDay(week, day) {
    const d = getData();
    return d.PROGRAM40_DAYS.find(r => r[0] === week && r[1] === day) || null;
  }
  function programWeekDays(week) {
    const d = getData();
    return d.PROGRAM40_DAYS.filter(r => r[0] === week).sort((a, b) => a[1] - b[1]);
  }
  function programVideo(week) {
    const d = getData();
    return d.PROGRAM40_VIDEOS[week - 1] || null;
  }
  function normalizeStartWeekday(value) {
    const n = Number(value);
    return Number.isInteger(n) && n >= 1 && n <= 7 ? n : 1;
  }
  function dayNameOf(day) { return DAY_NAMES[day - 1] || ''; }
  function weekdayOf(day, startWeekday) {
    if (!(day >= 1 && day <= DAYS_PER_WEEK)) return '';
    return WEEKDAYS[(normalizeStartWeekday(startWeekday) + day - 2) % DAYS_PER_WEEK];
  }
  function dayLabel(day, state) {
    const name = dayNameOf(day);
    if (!name) return '';
    return state && state.showWeekday ? name + ' · ' + weekdayOf(day, state.startWeekday) : name;
  }

  /* 절 범위 표기: "창세기 1,1–3,24" — segments와 책 이름을 이용해 만든다.
   * names를 주지 않으면 books 전역에서 가져온다. */
  function unitOf(bi) {
    try { return getBooks()[bi][3] === 'Ps' ? '편' : '장'; } catch (e) { return '장'; }
  }
  function refLabel(bi, ch, vs, names) {
    const n = names ? names[bi] : bookName(bi);
    const unit = unitOf(bi);
    return vs == null ? (n + ' ' + ch + unit) : (n + ' ' + ch + ',' + vs);
  }
  function shortRef(bi, ch, vs) {
    const unit = unitOf(bi);
    return vs == null ? (ch + unit) : (ch + ',' + vs);
  }
  function bookOnlyRef(bi, ch, names) {
    const n = names ? names[bi] : bookName(bi);
    return n + ' ' + ch;
  }
  function dayRangeLabel(entry, names) {
    if (!entry || !entry[4].length) return entry ? entry[3] : '';
    const parts = entry[4].map(s => {
      const a = refLabel(s[0], s[1], s[2], names);
      if (s[0] === s[3] && s[1] === s[4]) {
        if (s[2] == null && s[5] == null) return a; // 장 전체 한 장: "오바드야서 1장"
        return a + '–' + (s[5] == null ? '' : s[5]);
      }
      // 같은 책 다른 장: 시작이 장 전체면 단위를 뒤에만 붙인다 ("시편 1–25편").
      const start = (s[0] === s[3] && s[2] == null) ? bookOnlyRef(s[0], s[1]) : a;
      const b = (s[0] === s[3]) ? shortRef(s[3], s[4], s[5]) : refLabel(s[3], s[4], s[5], names);
      return start + '–' + b;
    });
    return parts.join(' / ');
  }
  function weekRangeLabel(week, names) {
    const days = programWeekDays(week).filter(r => r[2] === KIND.READING);
    if (!days.length) return '';
    const first = days[0][4][0];
    const lastSegs = days[days.length - 1][4];
    const last = lastSegs[lastSegs.length - 1];
    const a = (last[3] === first[0] && first[2] == null) ? bookOnlyRef(first[0], first[1]) : refLabel(first[0], first[1], first[2], names);
    let b;
    if (last[3] === first[0] && last[4] === first[1]) b = String(last[5] == null ? '' : last[5]);
    else if (last[3] === first[0]) b = shortRef(last[3], last[4], last[5]);
    else b = refLabel(last[3], last[4], last[5], names);
    return a + '–' + b;
  }

  /* ---------- 절 단위 완료 판정 (순수) ----------
   * marks: { "bi:ch": { done:boolean, verses:number[] } }
   * totals: { "bi:ch": totalVerses } — 아는 장만 들어 있으면 된다.
   * 반환: { complete:boolean, needs:string[] }
   *   needs는 표시가 있는데 총 절 수를 몰라 판정을 못 내리는 장 키 목록이다.
   *   표시가 전혀 없는 장은 총 절 수 없이 미완료로 판정한다. */
  function normalizeMarks(marks) {
    const out = {};
    if (!marks) return out;
    for (const k of Object.keys(marks)) {
      const m = marks[k] || {};
      out[k] = { done: !!m.done, verses: new Set(Array.isArray(m.verses) ? m.verses : []) };
    }
    return out;
  }
  function chapterRangeComplete(bi, ch, from, to, marks, totals, needs) {
    const k = keyOf(bi, ch);
    const m = marks[k];
    if (m && m.done) return true;
    const verses = m ? m.verses : new Set();
    if (to == null) {
      // 장 끝까지: 표시가 없으면 미완료, 있으면 총 절 수가 있어야 판정한다.
      if (!verses.size) return false;
      const total = totals[k];
      if (total == null) { if (!needs.includes(k)) needs.push(k); return false; }
      for (let v = from; v <= total; v++) if (!verses.has(v)) return false;
      return true;
    }
    for (let v = from; v <= to; v++) if (!verses.has(v)) return false;
    return true;
  }
  function dayCompletion(entry, marksIn, totalsIn) {
    const marks = normalizeMarks(marksIn);
    const totals = totalsIn || {};
    const needs = [];
    if (!entry) return { complete: false, needs };
    if (entry[2] !== KIND.READING) return { complete: false, needs };
    for (const s of entry[4]) {
      const sb = s[0], sc = s[1], sv = s[2], eb = s[3], ec = s[4], ev = s[5];
      // 구간 안의 장을 순서대로 훑는다. (sb,sc)부터 (eb,ec)까지.
      let bi = sb, ch = sc;
      for (;;) {
        const isFirst = (bi === sb && ch === sc);
        const isLast = (bi === eb && ch === ec);
        const from = isFirst ? (sv == null ? 1 : sv) : 1;
        const to = isLast ? ev : null;
        if (!chapterRangeComplete(bi, ch, from, to, marks, totals, needs)) {
          return { complete: false, needs };
        }
        if (isLast) break;
        ch++;
        if (ch > bookChapters(bi)) { bi++; ch = 1; }
        if (bi > eb) break; // 방어: 구간을 벗어나면 중단
      }
    }
    return { complete: true, needs };
  }
  function reviewDayCompletion(week, marks, totals) {
    // 복습일: 그 주 첫날–닷샛날 읽기를 모두 마치면 자동으로 채워진다.
    const needs = [];
    for (let day = 1; day <= 5; day++) {
      const r = dayCompletion(programDay(week, day), marks, totals);
      for (const k of r.needs) if (!needs.includes(k)) needs.push(k);
      if (!r.complete) return { complete: false, needs };
    }
    return { complete: true, needs };
  }
  function videoComplete(progress) {
    return Number(progress || 0) >= VIDEO_COMPLETE_RATIO;
  }
  function weekCompletion(week, marks, totals, videoDone) {
    const days = programWeekDays(week);
    const out = [];
    const needs = [];
    for (const entry of days) {
      let r;
      if (entry[2] === KIND.VIDEO) r = { complete: !!videoDone, needs: [] };
      else if (entry[2] === KIND.REVIEW) r = reviewDayCompletion(week, marks, totals);
      else r = dayCompletion(entry, marks, totals);
      for (const k of r.needs) if (!needs.includes(k)) needs.push(k);
      out.push({ week: entry[0], day: entry[1], kind: entry[2], range: entry[3], complete: r.complete });
    }
    return { days: out, master: out.length === DAYS_PER_WEEK && out.every(d => d.complete), needs };
  }
  function overallCompletion(marks, totals, videoDoneByWeek) {
    const mastered = [];
    const needs = [];
    for (let w = 1; w <= TOTAL_WEEKS; w++) {
      const r = weekCompletion(w, marks, totals, !!(videoDoneByWeek && videoDoneByWeek[w]));
      for (const k of r.needs) if (!needs.includes(k)) needs.push(k);
      if (r.master) mastered.push(w);
    }
    const currentWeek = mastered.length >= TOTAL_WEEKS ? TOTAL_WEEKS
      : (function () { for (let w = 1; w <= TOTAL_WEEKS; w++) if (!mastered.includes(w)) return w; return TOTAL_WEEKS; })();
    return { mastered, currentWeek, allDone: mastered.length >= TOTAL_WEEKS, needs };
  }

  /* v196: 여정별 완료 기록. 공유 읽음 표시와 분리해 중단·삭제 뒤
   * 다른 프로그램의 읽기가 40주간 진행을 자동으로 앞당기지 않게 한다. */
  function completedDayKey(week, day) { return week + ':' + day; }
  function normalizeCompletedDays(value) {
    const out = {};
    if (!value || typeof value !== 'object' || Array.isArray(value)) return out;
    Object.keys(value).forEach(function (key) {
      const parts = String(key).split(':');
      const week = Number(parts[0]), day = Number(parts[1]);
      if (week >= 1 && week <= TOTAL_WEEKS && day >= 1 && day <= DAYS_PER_WEEK) {
        out[completedDayKey(week, day)] = value[key] || true;
      }
    });
    return out;
  }
  function weekCompletionFromDays(week, completedDays, videoDone) {
    const done = normalizeCompletedDays(completedDays);
    const days = programWeekDays(week).map(function (entry) {
      const complete = entry[2] === KIND.VIDEO
        ? !!videoDone
        : !!done[completedDayKey(entry[0], entry[1])];
      return { week: entry[0], day: entry[1], kind: entry[2], range: entry[3], complete: complete };
    });
    return { days: days, master: days.length === DAYS_PER_WEEK && days.every(function (d) { return d.complete; }), needs: [] };
  }
  function overallFromCompletedDays(completedDays, videoDoneByWeek) {
    const mastered = [];
    for (let w = 1; w <= TOTAL_WEEKS; w++) {
      if (weekCompletionFromDays(w, completedDays, !!(videoDoneByWeek && videoDoneByWeek[w])).master) mastered.push(w);
    }
    const currentWeek = mastered.length >= TOTAL_WEEKS ? TOTAL_WEEKS
      : (function () { for (let w = 1; w <= TOTAL_WEEKS; w++) if (!mastered.includes(w)) return w; return TOTAL_WEEKS; })();
    return { mastered: mastered, currentWeek: currentWeek, allDone: mastered.length >= TOTAL_WEEKS, needs: [] };
  }

  /* ---------- 퍼즐 ---------- */
  function puzzlePieces(masteredWeeks) {
    const open = [];
    for (const w of masteredWeeks || []) if (w >= 1 && w <= 40) open.push(w - 1);
    open.sort((a, b) => a - b);
    return { open, final: (masteredWeeks || []).includes(41) };
  }

  /* ---------- 브라우저 상태 ---------- */
  function defaultProgramState() {
    return { runId: null, status: 'not_started', startedAt: null, pausedAt: null,
      completedDays: {}, video: {}, issued: {}, completedAt: null,
      completedCertificateNo: '', deletedRuns: {}, runUpdatedAt: null,
      showWeekday: false, startWeekday: 1, weekdaySettingUpdatedAt: null };
  }
  function normalizeProgramState(s) {
    const state = s && typeof s === 'object' && !Array.isArray(s) ? s : {};
    state.runId = typeof state.runId === 'string' && state.runId ? state.runId : null;
    state.startedAt = state.startedAt || null;
    state.pausedAt = state.pausedAt || null;
    state.completedDays = normalizeCompletedDays(state.completedDays);
    state.video = state.video && typeof state.video === 'object' && !Array.isArray(state.video) ? state.video : {};
    state.issued = state.issued && typeof state.issued === 'object' && !Array.isArray(state.issued) ? state.issued : {};
    state.completedAt = state.completedAt || null;
    state.completedCertificateNo = typeof state.completedCertificateNo === 'string'
      ? state.completedCertificateNo : '';
    state.deletedRuns = state.deletedRuns && typeof state.deletedRuns === 'object' &&
      !Array.isArray(state.deletedRuns) ? state.deletedRuns : {};
    state.runUpdatedAt = typeof state.runUpdatedAt === 'string' ? state.runUpdatedAt : null;
    const hasProgress = !!(state.startedAt || Object.keys(state.completedDays).length ||
      Object.keys(state.video).length || Object.keys(state.issued).length || state.completedAt);
    if (!state.runId && hasProgress) state.runId = 'legacy-program40';
    if (!['not_started', 'in_progress', 'paused', 'completed', 'deleted'].includes(state.status)) {
      state.status = state.completedAt ? 'completed' : (hasProgress ? 'in_progress' : 'not_started');
    }
    if (state.runId && state.deletedRuns[state.runId] && state.status !== 'deleted') {
      state.status = 'deleted';
    }
    state.showWeekday = state.showWeekday === true;
    state.startWeekday = normalizeStartWeekday(state.startWeekday);
    state.weekdaySettingUpdatedAt = typeof state.weekdaySettingUpdatedAt === 'string'
      ? state.weekdaySettingUpdatedAt : null;
    return state;
  }
  function newProgramRunId() {
    return 'p40-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }
  function startProgramRun() {
    const state = loadProgramState();
    const now = new Date().toISOString();
    state.runId = newProgramRunId();
    state.status = 'in_progress';
    state.startedAt = now;
    state.pausedAt = null;
    state.completedDays = {};
    state.video = {};
    state.issued = {};
    state.completedAt = null;
    state.completedCertificateNo = '';
    state.runUpdatedAt = now;
    saveProgramState(state);
    return state;
  }
  function pauseProgramRun() {
    const state = loadProgramState();
    if (state.status !== 'in_progress') return state;
    const now = new Date().toISOString();
    state.status = 'paused';
    state.pausedAt = now;
    state.runUpdatedAt = now;
    saveProgramState(state);
    return state;
  }
  function resumeProgramRun() {
    const state = loadProgramState();
    if (state.status !== 'paused') return state;
    const now = new Date().toISOString();
    state.status = 'in_progress';
    state.pausedAt = null;
    state.runUpdatedAt = now;
    saveProgramState(state);
    return state;
  }
  function deleteProgramRun() {
    const state = loadProgramState();
    const now = new Date().toISOString();
    if (state.runId) state.deletedRuns[state.runId] = now;
    state.runId = null;
    state.status = 'deleted';
    state.startedAt = null;
    state.pausedAt = null;
    state.completedDays = {};
    state.video = {};
    state.issued = {};
    state.completedAt = null;
    state.completedCertificateNo = '';
    state.runUpdatedAt = now;
    saveProgramState(state);
    return state;
  }
  function markProgramDayComplete(week, day) {
    const state = loadProgramState();
    if (state.status !== 'in_progress') return state;
    const now = new Date().toISOString();
    state.completedDays[completedDayKey(week, day)] = now;
    state.runUpdatedAt = now;
    saveProgramState(state);
    return state;
  }
  function loadProgramState() {
    try {
      const raw = (typeof store !== 'undefined' && store) ? store[STATE_KEY] : null;
      if (!raw) return defaultProgramState();
      return normalizeProgramState(JSON.parse(raw));
    } catch (e) { return defaultProgramState(); }
  }
  function saveProgramState(state) {
    try {
      if (typeof store !== 'undefined' && store) {
        store[STATE_KEY] = JSON.stringify(normalizeProgramState(state));
      }
    } catch (e) {}
  }
  function setWeekdayDisplay(showWeekday, startWeekday) {
    const state = loadProgramState();
    state.showWeekday = showWeekday === true;
    state.startWeekday = normalizeStartWeekday(startWeekday == null ? state.startWeekday : startWeekday);
    state.weekdaySettingUpdatedAt = new Date().toISOString();
    saveProgramState(state);
    return state;
  }
  function programMarks() {
    const out = {};
    function add(key, done, verses) {
      if (!out[key]) out[key] = { done: false, verses: [] };
      if (done) out[key].done = true;
      if (Array.isArray(verses)) {
        const set = new Set(out[key].verses);
        verses.forEach(v => set.add(v));
        out[key].verses = [...set].sort((a, b) => a - b);
      }
    }
    try {
      if (typeof verseRead !== 'undefined' && verseRead) {
        for (const k of Object.keys(verseRead)) {
          add(k, !!(typeof chapterRead !== 'undefined' && chapterRead && chapterRead[k]), verseRead[k]);
        }
      }
      if (typeof chapterRead !== 'undefined' && chapterRead) {
        for (const k of Object.keys(chapterRead)) if (chapterRead[k]) add(k, true, []);
      }
    } catch (e) {}
    try {
      const p = (typeof getActivePlan === 'function') ? getActivePlan() : null;
      if (p && p.id && typeof planVerseMarks === 'function' && typeof planChapterDone === 'function') {
        // 계획 상태에 표시된 장을 모두 합친다. 장 목록은 전역 verseTotal에서 얻는다.
        const vt = (typeof verseTotal !== 'undefined' && verseTotal) || {};
        const keys = new Set(Object.keys(vt));
        try {
          if (typeof planReadingState !== 'undefined' && planReadingState && planReadingState[p.id]) {
            Object.keys(planReadingState[p.id].chapters || {}).forEach(k => keys.add(k));
            Object.keys(planReadingState[p.id].verses || {}).forEach(k => keys.add(k));
          }
        } catch (e) {}
        keys.forEach(k => {
          const parts = String(k).split(':');
          if (parts.length !== 2) return;
          add(k, planChapterDone(p.id, k), planVerseMarks(p.id, k));
        });
      }
    } catch (e) {}
    return out;
  }
  function cachedTotals() {
    try {
      return (typeof verseTotal !== 'undefined' && verseTotal) || {};
    } catch (e) { return {}; }
  }
  async function fetchChapterTotal(bi, ch) {
    const code = bookCode(bi);
    if (typeof window.BibleContent === 'undefined' || !window.BibleContent.getChapter) return null;
    try {
      const res = await window.BibleContent.getChapter({ bookCode: code, chapter: ch });
      const verses = (res && res.verses) || [];
      if (!verses.length) return null;
      const total = verses.length;
      try {
        if (typeof verseTotal !== 'undefined' && verseTotal) {
          verseTotal[keyOf(bi, ch)] = total;
          if (typeof saveTotals === 'function') saveTotals();
        }
      } catch (e) {}
      return total;
    } catch (e) { return null; }
  }
  async function ensureTotals(keys) {
    const totals = Object.assign({}, cachedTotals());
    const missing = keys.filter(k => totals[k] == null);
    for (const k of missing) {
      const parts = String(k).split(':');
      const total = await fetchChapterTotal(Number(parts[0]), Number(parts[1]));
      if (total != null) totals[k] = total;
    }
    return totals;
  }
  function masteredWeeksFromState(state) {
    return Object.keys(state.issued || {}).map(Number).filter(n => n >= 1 && n <= TOTAL_WEEKS).sort((a, b) => a - b);
  }
  function videoDoneByWeekFromState(state) {
    const out = {};
    for (const k of Object.keys(state.video || {})) {
      if (state.video[k] && state.video[k].done) out[Number(k)] = true;
    }
    return out;
  }

  /* ---------- 완료 확인·증서 발급 (브라우저) ----------
   * 전체 현황을 판정하고, 새로 마친 주에 주간 마스터를 발급한다.
   * 41주를 모두 마치면 완주 증서도 발급한다. 이미 발급한 주는 다시 발급하지 않는다.
   * needs(표시 있는데 총 절 수 모르는 장)가 있으면 받아와서 다시 판정한다. */
  function programDef(id) {
    try {
      const list = (typeof allBadgeDefs === 'function') ? allBadgeDefs() : [];
      return list.find(d => d.id === id) || null;
    } catch (e) { return null; }
  }
  function recordVideoProgress(week, progress) {
    const state = loadProgramState();
    if (state.status !== 'in_progress') {
      const prev = state.video[week] || { progress: 0, done: false };
      return { progress: Number(prev.progress || 0), done: !!prev.done, newlyDone: false };
    }
    const prev = state.video[week] || { progress: 0, done: false };
    const next = Math.max(Number(prev.progress || 0), Number(progress || 0));
    const done = videoComplete(next);
    const newlyDone = done && !prev.done;
    state.video[week] = { progress: next, done: done, updatedAt: new Date().toISOString() };
    state.runUpdatedAt = state.video[week].updatedAt;
    saveProgramState(state);
    return { progress: next, done: done, newlyDone: newlyDone };
  }
  async function refreshProgramStatus() {
    const state = loadProgramState();
    const videoDone = videoDoneByWeekFromState(state);
    if (state.status !== 'in_progress') {
      return { overall: overallFromCompletedDays(state.completedDays, videoDone), newly: [], state: state };
    }
    const marks = programMarks();
    let totals = cachedTotals();
    let derived = overallCompletion(marks, totals, videoDone);
    for (let i = 0; i < 4 && derived.needs.length; i++) {
      totals = await ensureTotals(derived.needs);
      derived = overallCompletion(marks, totals, videoDone);
    }
    const now = new Date().toISOString();
    let changed = false;
    for (let w = 1; w <= TOTAL_WEEKS; w++) {
      const ws = weekCompletion(w, marks, totals, !!videoDone[w]);
      ws.days.forEach(function (d) {
        if (d.kind !== KIND.VIDEO && d.complete &&
            !state.completedDays[completedDayKey(d.week, d.day)]) {
          state.completedDays[completedDayKey(d.week, d.day)] = now;
          changed = true;
        }
      });
    }
    if (changed) state.runUpdatedAt = now;
    const overall = overallFromCompletedDays(state.completedDays, videoDone);
    const newly = [];
    const weeklyDef = programDef('weekly-master');
    if (weeklyDef) {
      for (const w of overall.mastered) {
        if (state.issued[w]) continue;
        const range = weekRangeLabel(w);
        let rec = null;
        try { rec = saveProgramCertificateRecord(weeklyDef, w, range, state.runId); } catch (e) { rec = null; }
        state.issued[w] = { issuedAt: (rec && rec.issuedAt) || new Date().toISOString(), certificateNo: (rec && rec.certificateNo) || '' };
        try { if (typeof awardBadge === 'function') awardBadge(weeklyDef); } catch (e) {}
        newly.push({ week: w, kind: 'weekly' });
      }
    }
    if (overall.allDone && !state.completedAt) {
      state.completedAt = new Date().toISOString();
      state.status = 'completed';
      state.runUpdatedAt = state.completedAt;
      const completeDef = programDef('program40-complete');
      if (completeDef) {
        let rec = null;
        try { rec = saveProgramCertificateRecord(completeDef, 41, '가톨릭 성경 73권 전체', state.runId); } catch (e) { rec = null; }
        state.completedCertificateNo = (rec && rec.certificateNo) || '';
        try { if (typeof awardBadge === 'function') awardBadge(completeDef); } catch (e) {}
        newly.push({ week: 41, kind: 'complete' });
      }
    }
    saveProgramState(state);
    return { overall, newly, state };
  }

  return {
    VIDEO_COMPLETE_RATIO, TOTAL_WEEKS, DAYS_PER_WEEK, DAY_NAMES, WEEKDAYS, WEEKDAY_SHORT, KIND, STATE_KEY,
    VERSE_JOHN_1_14, VERSE_JOHN_1_14_REF,
    programDay, programWeekDays, programVideo, normalizeStartWeekday, dayNameOf, weekdayOf, dayLabel,
    refLabel, dayRangeLabel, weekRangeLabel,
    dayCompletion, reviewDayCompletion, videoComplete, weekCompletion, overallCompletion,
    completedDayKey, normalizeCompletedDays, weekCompletionFromDays, overallFromCompletedDays,
    puzzlePieces,
    defaultProgramState, normalizeProgramState, loadProgramState, saveProgramState, setWeekdayDisplay,
    startProgramRun, pauseProgramRun, resumeProgramRun, deleteProgramRun, markProgramDayComplete,
    programMarks, cachedTotals, fetchChapterTotal, ensureTotals,
    masteredWeeksFromState, videoDoneByWeekFromState,
    programDef, recordVideoProgress, refreshProgramStatus
  };
});
