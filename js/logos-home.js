'use strict';
/* logos-home.js — Logos Library C안 책장 첫 화면 (v197) · 직접 진입과 프로그램 메뉴 (v198) · v201 책 안 이어 읽기·2x2 책·메뉴 정리 · v202 앨범 전체 화면 직접 진입 · v203 처음 시작 안내 입구. */
function logosProgramStateLabel(state) {
  if (state === 'in_progress') return '진행 중';
  if (state === 'paused') return '중단 중';
  if (state === 'completed') return '완료';
  return '미시작';
}
function libraryEsc(s) { return (typeof safe === 'function') ? safe(s) : String(s || ''); }
function libraryCount(kind) {
  try {
    if (kind === 'certificates' && typeof certificateRecords !== 'undefined') return Object.keys(certificateRecords || {}).length;
    if (kind === 'badges' && typeof badgeAwards !== 'undefined') return Object.values(badgeAwards || {}).filter(function (a) { return a && a.count > 0; }).length;
    if (kind === 'notes' && typeof notes !== 'undefined' && Array.isArray(notes)) return notes.length;
  } catch (e) {}
  return 0;
}
const LIBRARY_PROGRAMS = {
  malssumgil: { title: '말씀의 길', spine: '73권 완독', num: '01', cls: 'library-book-mal', summary: '성경 73권을 처음부터 끝까지 읽는 순례 통독입니다.', tags: ['순례 지도', '증표·인증서'] },
  chrono: { title: '연대순 통독', spine: '시간 순서', num: '02', cls: 'library-book-chrono', summary: '사건의 시간 순서대로 구원의 역사를 따라 읽습니다.', tags: ['연대순 지도', '증표·인증서'] },
  program40: { title: '성경통독 40주간', spine: '성경통독과 영상 강의', num: '03', cls: 'library-book-p40', summary: '매일 읽고, 이렛날 영상으로 한 주를 마무리합니다.', tags: ['영상 강의', '주간 증표와 퍼즐'] },
  program100: { title: '성경통독 100주간', num: '04', cls: 'library-book-p100', summary: '성경통독 100주간은 준비 중입니다.', tags: [] },
  today: { title: '오늘의 말씀', num: '05', cls: 'library-book-today', summary: '매일미사 독서와 복음을 읽고 묵상하는 하루의 말씀입니다.', tags: ['매일미사'] },
  diary: { title: '묵상 노트', num: '06', cls: 'library-book-diary', summary: '묵상 노트와 구절 묵상을 한곳에 보관합니다.', tags: [] },
  album: { title: '증표·인증서', num: '07', cls: 'library-book-album', summary: '모든 프로그램에서 받은 증표와 인증서를 한곳에서 돌아봅니다.', tags: [] },
  guide: { title: '안내', num: '08', cls: 'library-book-guide', summary: 'Logos 사용 안내입니다.', tags: [] }
};
let librarySelectedProgram;
function libraryProgramStates() {
  try { if (typeof readingProgramStates === 'function') return readingProgramStates(); } catch (e) {}
  return ['malssumgil', 'chrono', 'program40', 'program100'].map(function (id) {
    return { id: id, title: LIBRARY_PROGRAMS[id].title, progress: { state: 'not_started', label: '아직 시작하지 않았습니다', detail: '', percent: 0, actionLabel: '들어가기' } };
  });
}
function libraryState(id) { return libraryProgramStates().find(function (p) { return p.id === id; }) || null; }
function libraryBookHtml(id, size, extra) {
  const def = LIBRARY_PROGRAMS[id];
  const state = libraryState(id);
  const progress = state ? state.progress : null;
  const title = extra && extra.title ? extra.title : def.title;
  const chips = extra && extra.chips ? extra.chips : (progress ? [logosProgramStateLabel(progress.state), progress.state === 'in_progress' || progress.state === 'paused' ? progress.percent + '%' : ''] : []);
  const action = extra && extra.action ? extra.action : 'programPrimary';
  const arg = extra && extra.arg ? extra.arg : id;
  const go = extra && extra.goLabel
    ? '<button type="button" class="library-go-btn library-book-go" data-action="' + action + '" data-arg="' + arg + '">' + libraryEsc(extra.goLabel) + '</button>' : '';
  const inner = '<span class="library-book-pages" aria-hidden="true"></span><span class="library-book-cover">' +
    '<span class="library-book-num">' + def.num + '</span><span class="library-book-title">' + libraryEsc(title) + '</span>' +
    (size === 'large' ? '<span class="library-book-summary">' + libraryEsc(def.summary) + '</span>' : '') +
    '<span class="library-book-chips">' + chips.filter(Boolean).map(function (c) { return '<span class="library-book-chip">' + libraryEsc(c) + '</span>'; }).join('') + go + '</span>' +
    (extra && extra.todayHtml ? extra.todayHtml : '') + '</span>';
  if (go) return '<article class="library-book ' + def.cls + ' library-book-' + size + '" aria-label="' + libraryEsc(title) + '">' + inner + '</article>';
  return '<button type="button" class="library-book ' + def.cls + ' library-book-' + size + '" data-action="' + action + '" data-arg="' + arg + '" aria-label="' + libraryEsc(title) + '">' + inner + '</button>';
}

/* v208: 진행 책 알약 줄 아래 오늘 분량 안내. 기존 판정(homeHeroState·
 * todayItemsForPlan·40주간 주차 상태)만 재사용하고 새 진도 계산은 만들지 않는다. */
function libraryTodayBox(label, main, sub) {
  return '<span class="library-today-portion"><span class="library-today-label">' + libraryEsc(label) + '</span>' +
    '<span class="library-today-main">' + libraryEsc(main) + '</span>' +
    (sub ? '<span class="library-today-sub">' + libraryEsc(sub) + '</span>' : '') + '</span>';
}
function libraryLastReadText(plan) {
  try {
    const lr = plan && typeof lastReadByPlan !== 'undefined' ? lastReadByPlan[plan.id] : null;
    if (lr && typeof chLabel === 'function') return '마지막으로 읽은 곳 ' + chLabel(lr.book, lr.chapter);
  } catch (e) {}
  return '';
}
function libraryNextPortionDateText(plan) {
  try {
    const t = new Date(); t.setHours(0, 0, 0, 0);
    const start = plan && plan.start ? new Date(plan.start + 'T00:00:00') : null;
    let next = new Date(t);
    if (start && !isNaN(start.getTime()) && t < start) next = start;
    else {
      next.setDate(next.getDate() + 1);
      if (plan && plan.skipSundays) while (next.getDay() === 0) next.setDate(next.getDate() + 1);
    }
    return '다음 분량은 ' + (next.getMonth() + 1) + '월 ' + next.getDate() + '일' +
      '일월화수목금토'[next.getDay()] + '요일입니다';
  } catch (e) { return ''; }
}
function libraryPlanTodayHtml(id) {
  if (typeof homeHeroState !== 'function') return '';
  const st = homeHeroState(id);
  if (!st || st.state === 'noPlan') return '';
  const plan = st.plan;
  const last = libraryLastReadText(plan);
  if (st.state === 'continue') {
    const label = (typeof todayPortionLabel === 'function') ? todayPortionLabel(st.items) : '';
    return libraryTodayBox('오늘의 분량', label, last);
  }
  const items = (plan && typeof todayItemsForPlan === 'function') ? todayItemsForPlan(plan) : [];
  if (items.length && items.every(function (x) { return x.done; })) {
    const label = (typeof todayPortionLabel === 'function') ? todayPortionLabel(items) : '';
    const sub = st.state === 'backlog' && st.backlog && st.backlog.length
      ? '밀린 분량이 남아 있습니다' : libraryNextPortionDateText(plan);
    return libraryTodayBox('오늘 분량 완료 ✓', label, sub || last);
  }
  if (!items.length) {
    const sunday = plan && plan.skipSundays && new Date().getDay() === 0;
    return libraryTodayBox(sunday ? '오늘은 주일이라 쉬는 날입니다' : '오늘 배정된 분량이 없습니다',
      libraryNextPortionDateText(plan), last);
  }
  if (st.state === 'backlog' && st.backlog && st.backlog.length) {
    const label = (typeof todayPortionLabel === 'function') ? todayPortionLabel(st.backlog) : '';
    return libraryTodayBox('밀린 분량부터 이어 읽으세요', label, last);
  }
  return libraryTodayBox('오늘의 분량', (typeof todayPortionLabel === 'function') ? todayPortionLabel(items) : '', last);
}
function libraryProgram40TodayHtml() {
  try {
    if (typeof program40Overall !== 'function' || typeof program40WeekStatus !== 'function') return '';
    const overall = program40Overall();
    if (overall.allDone) return libraryTodayBox('오늘의 분량', '41주 여정을 모두 마쳤습니다', '');
    const week = overall.currentWeek;
    const status = program40WeekStatus(week);
    const days = status.days || [];
    const next = days.find(function (d) { return !d.complete; });
    if (!next) return '';
    const doneDays = days.filter(function (d) { return d.complete; });
    const prev = doneDays.length ? doneDays[doneDays.length - 1] : null;
    const dayName = (typeof Program40 !== 'undefined' && Program40.dayNameOf) ? Program40.dayNameOf(next.day) : (next.day + '일차');
    const prevText = prev ? '마지막으로 마친 분량 제' + week + '주 ' +
      ((typeof Program40 !== 'undefined' && Program40.dayNameOf) ? Program40.dayNameOf(prev.day) : (prev.day + '일차')) +
      (prev.range ? ' · ' + prev.range : '') : '';
    return libraryTodayBox('오늘의 분량 · 제' + week + '주 ' + dayName, next.range || '', prevText);
  } catch (e) { return ''; }
}
function libraryTodayPortionHtml(id) {
  try {
    if (id === 'program40') return libraryProgram40TodayHtml();
    if (id === 'malssumgil' || id === 'chrono') return libraryPlanTodayHtml(id);
  } catch (e) {}
  return '';
}

function libraryRecordBook(activeId) {
  return { title: '묵상 노트', chips: [] };
}
function libraryMiniBooksHtml(activeId) {
  const record = libraryRecordBook(activeId);
  return '<div class="library-mini-books" aria-label="함께 여는 책">' +
    libraryBookHtml('today', 'mini', { chips: [] }) +
    libraryBookHtml('diary', 'mini', { title: record.title, chips: record.chips, action: 'openNoteRecords', arg: 'all' }) +
    libraryBookHtml('album', 'mini', { chips: [], action: 'openAllAlbum', arg: 'badges' }) +
    libraryBookHtml('guide', 'mini', { chips: [], action: 'view', arg: 'guide' }) + '</div>';
}
function librarySelectionCta(progress) {
  if (!progress) return '이 여정 시작하기';
  if (progress.state === 'paused') return '이어서 시작하기';
  if (progress.state === 'completed') return '다시 시작하기';
  return '이 여정 시작하기';
}
function librarySelectionHtml(states, paused, completed) {
  const selectable = states.filter(function (p) { return ['malssumgil', 'chrono', 'program40'].includes(p.id); });
  if (librarySelectedProgram === undefined) {
    librarySelectedProgram = paused.length ? paused[0].id : 'malssumgil';
  }
  const heading = paused.length ? '여정을 다시 골라 보세요' : (completed.length ? '다음 여정을 골라 보세요' : '첫 여정을 골라 보세요');
  const guide = paused.length ? '중단한 여정은 같은 자리에서 이어서 시작할 수 있습니다.' : '책을 다시 누르면 접힙니다.';
  const firstGuide = (!paused.length && !completed.length)
    ? '<button type="button" class="library-first-guide" data-action="openGuideStart">처음 오셨나요? 따라 하며 시작하기 →</button>' : '';
  return '<h2 class="library-select-heading">' + heading + '</h2><p class="library-select-guide">' + guide + '</p>' + firstGuide +
    '<div class="library-select-books' + (librarySelectedProgram ? '' : ' library-select-folded') + '" aria-label="통독 프로그램 선택">' + selectable.map(function (p) {
      const def = LIBRARY_PROGRAMS[p.id];
      const selected = p.id === librarySelectedProgram;
      if (!selected) {
        return '<button type="button" class="library-select-book library-select-spine ' + def.cls + '" data-action="selectLibraryBook" data-arg="' + p.id + '" aria-label="' + libraryEsc(def.title) + ' 펼치기">' +
          '<span class="library-spine-title">' + libraryEsc(def.title) + '</span>' +
          (def.spine ? '<span class="library-spine-desc">' + libraryEsc(def.spine) + '</span>' : '') +
          (p.progress.state === 'paused' ? '<span class="library-spine-state">중단 중</span>' : '') + '</button>';
      }
      const intro = p.progress.state === 'paused' && p.progress.label ? p.progress.label : def.summary;
      return '<article class="library-select-book library-select-open ' + def.cls + '" data-action="selectLibraryBook" data-arg="' + p.id + '" aria-label="' + libraryEsc(def.title) + ' 펼쳐진 책">' +
        '<span class="library-select-num">' + def.num + '</span>' +
        (p.progress.state === 'paused' ? '<span class="library-select-state">중단 중</span>' : '') +
        '<div class="library-select-content"><h3>' + libraryEsc(def.title) + '</h3><p>' + libraryEsc(intro) + '</p>' +
        '<div class="library-select-tags">' + def.tags.map(function (tag) { return '<span>' + libraryEsc(tag) + '</span>'; }).join('') + '</div>' +
        '<button type="button" class="library-select-cta" data-action="programPrimary" data-arg="' + p.id + '">' + librarySelectionCta(p.progress) + '</button>' +
        (p.progress.state === 'paused' ? '<button type="button" class="library-select-delete" data-action="deleteProgram" data-arg="' + p.id + '">진행 기록 삭제</button>' : '') +
        '</div></article>';
    }).join('') + '</div>' + libraryQuickLinksHtml();
}
function libraryQuickLinksHtml() {
  return '<nav class="library-quick-links" aria-label="함께 여는 곳">' +
    '<button type="button" class="alt" data-action="view" data-arg="missa">오늘의 말씀</button>' +
    '<button type="button" class="alt" data-action="openNoteRecords" data-arg="all">묵상 노트</button>' +
    '<button type="button" class="alt" data-action="openAllAlbum" data-arg="badges">증표·인증서</button></nav>';
}
function selectLibraryBook(id) {
  librarySelectedProgram = librarySelectedProgram === id ? null : id;
  renderLogosPrograms();
}
function renderLogosPrograms() {
  const host = $('logosProgramList');
  if (!host) return;
  const states = libraryProgramStates();
  const active = states.filter(function (p) { return p.progress.state === 'in_progress'; });
  const paused = states.filter(function (p) { return p.progress.state === 'paused'; });
  const completed = states.filter(function (p) { return p.progress.state === 'completed'; });
  let html = '';
  if (active.length) {
    if (active.length > 1) html += '<p class="library-guide">이전 기록에 진행 중인 프로그램이 여러 개 있습니다. 하나를 중단하거나 삭제하면 한 프로그램만 진행하는 책장으로 정리됩니다.</p>';
    html += active.map(function (p) {
      return '<div class="library-active">' +
        libraryBookHtml(p.id, 'large', { goLabel: p.progress.actionLabel, todayHtml: libraryTodayPortionHtml(p.id) }) + '</div>';
    }).join('');
    html += libraryMiniBooksHtml(active[0].id);
  } else {
    html += librarySelectionHtml(states, paused, completed);
  }
  host.innerHTML = html;
  try {
    const guideBtn = document.querySelector('.top-guide-btn');
    if (guideBtn) guideBtn.classList.toggle('hidden', active.length > 0);
    const navReadBtn = document.getElementById('navReadBtn');
    if (navReadBtn) {
      const currentId = (typeof pilgrimCurrentProgramId === 'function') ? pilgrimCurrentProgramId() : null;
      navReadBtn.textContent = (currentId === 'chrono' ? '연대순 통독' : '말씀의 길') + ' 걷기';
    }
  } catch (e) {}
  try { if (typeof applyDataStyles === 'function') applyDataStyles(host); } catch (e) {}
  try { if (typeof program40RefreshAndRerender === 'function') program40RefreshAndRerender(); } catch (e) {}
}
function openLibraryCase(kind) {
  if (typeof openAllAlbum === 'function') { openAllAlbum(kind === 'badges' ? 'badges' : 'certificates'); return; }
  if (typeof view === 'function') view('badges');
  try { if (typeof setRecognitionTab === 'function') setRecognitionTab(kind === 'badges' ? 'badges' : 'certificates'); } catch (e) {}
}
function openPilgrimMap(id) {
  if (id === 'malssumgil' || id === 'chrono') pilgrimMenuProgramId = id;
  if (typeof view === 'function') view('stats');
}
/* v198: 표지 진입 화면 없이 바로 진행한다. openProgramEntry는 옛 호출
 * (앱 안 가드·테스트 호환)을 직접 진입으로 돌리는 이름으로만 남긴다. */
function openProgramEntry(id) {
  if (id === 'today') { if (typeof view === 'function') view('missa'); return; }
  if (id === 'diary') {
    if (typeof view === 'function') view('notes');
    try { if (typeof setNoteFilters === 'function') setNoteFilters('all', 'all'); } catch (e) {}
    return;
  }
  if (id === 'album') { openLibraryCase('badges'); return; }
  if (id === 'program100') { try { toast('성경통독 100주간은 준비 중입니다.'); } catch (e) {} return; }
  const state = libraryState(id);
  const status = state ? state.progress.state : 'not_started';
  if (status === 'paused') {
    /* 중단 중이면 서재 선택 화면에서 이어서 시작·삭제하게 한다.
       40주간은 주차 목록 카드에서 중단·삭제할 수 있다. */
    if (id === 'program40' && typeof openProgram40Weeks === 'function') { openProgram40Weeks(); return; }
    librarySelectedProgram = id;
    if (typeof view === 'function') view('home');
    renderLogosPrograms();
    return;
  }
  if (status === 'in_progress' || status === 'completed') { openProgram(id); return; }
  if (id === 'program40') { restartProgram(id); return; }
  startPlanProgram(id);
}
/* v198: 말씀의 길·연대순 통독 상단 메뉴 (40주간 메뉴와 같은 형태).
 * 현재 프로그램 판정: 진행 중 말씀/연대 > 기록 화면의 해당 프로그램 >
 * 저장된 계획의 프로그램. 40주간 진행 중이면 보이지 않는다. */
let pilgrimMenuProgramId = null;
function pilgrimCurrentProgramId() {
  try {
    if (typeof readContext !== 'undefined' && readContext) {
      if (readContext.programId === 'malssumgil' || readContext.programId === 'chrono') return readContext.programId;
      if (readContext.programId === 'program40') return null;
    }
  } catch (e) {}
  if (pilgrimMenuProgramId === 'malssumgil' || pilgrimMenuProgramId === 'chrono') return pilgrimMenuProgramId;
  try {
    const active = (typeof activeReadingPrograms === 'function') ? activeReadingPrograms() : [];
    const planActive = active.find(function (p) { return p.id === 'malssumgil' || p.id === 'chrono'; });
    if (planActive) return planActive.id;
    if (active.some(function (p) { return p.id === 'program40'; })) return null;
  } catch (e) {}
  try {
    const plan = (typeof getSavedPlan === 'function') ? getSavedPlan() : null;
    if (plan) return (typeof planProgramId === 'function') ? planProgramId(plan) : 'malssumgil';
  } catch (e) {}
  return null;
}
function pilgrimPlanMenuLabel(id) {
  return id === 'chrono' ? '통독 계획' : '순례 계획';
}
function pilgrimProgramMenuHtml(current, explicitId) {
  const id = (explicitId === 'malssumgil' || explicitId === 'chrono') ? explicitId : pilgrimCurrentProgramId();
  if (!id) return '';
  const item = function (key, label, action, arg) {
    const on = current === key;
    return '<button type="button" class="program40-top-item' + (on ? ' on' : '') +
      '" data-action="' + action + '" data-arg="' + arg + '"' +
      (on ? ' aria-current="page"' : '') + '>' + label + '</button>';
  };
  const planOn = current === 'read' && typeof isPlanCardExpanded === 'function' && isPlanCardExpanded();
  const planItem = '<button type="button" class="program40-top-item plan-toggle-btn' + (planOn ? ' on' : '') +
    '" data-action="togglePlanCard" data-arg="' + id + '"' +
    (planOn ? ' aria-current="page"' : '') + '>' + pilgrimPlanMenuLabel(id) + '</button>';
  return '<nav class="program40-top-menu pilgrim-top-menu" aria-label="' +
    libraryEsc(LIBRARY_PROGRAMS[id].title) + ' 항목">' +
    item('weeks', '주차 목록', 'openPilgrimWeeks', id) +
    planItem +
    item('stats', '순례 지도', 'openPilgrimMap', id) +
    '</nav>';
}
function pilgrimProgramManageHtml(explicitId) {
  const id = (explicitId === 'malssumgil' || explicitId === 'chrono') ? explicitId : pilgrimCurrentProgramId();
  if (!id) return '';
  const state = libraryState(id);
  if (!state || state.progress.state !== 'in_progress') return '';
  return '<div class="library-entry-manage pilgrim-program-manage">' +
    '<button type="button" class="alt" data-action="pauseProgram" data-arg="' + id + '">프로그램 중단</button>' +
    '<button type="button" class="alt note-btn-danger" data-action="deleteProgram" data-arg="' + id + '">진행 기록 삭제</button>' +
    '<p class="small muted">중단하면 같은 자리에서 이어서 시작할 수 있습니다. 삭제해도 묵상 노트와 증표·인증서, 읽음 표시는 남습니다.</p></div>';
}
/* 읽기·순례 지도·증표·인증서 화면의 메뉴 자리를 채운다. 중단·삭제는 펼쳐진 계획 카드 아래에 둔다(v206). */
function renderPilgrimProgramChrome() {
  try {
    document.querySelectorAll('.pilgrim-program-menu-host').forEach(function (host) {
      const current = host.dataset.menuCurrent || '';
      if (current === 'badges' && typeof albumOutside !== 'undefined' && albumOutside) {
        host.innerHTML = '';
        return;
      }
      if (current === 'read' && typeof readContext !== 'undefined' && readContext && readContext.programId === 'program40') {
        host.innerHTML = (typeof program40TopMenuHtml === 'function') ? program40TopMenuHtml('weeks') : '';
        return;
      }
      let explicit = null;
      if (current === 'badges' && typeof albumProgramScope !== 'undefined' &&
          (albumProgramScope === 'malssumgil' || albumProgramScope === 'chrono')) explicit = albumProgramScope;
      if (current === 'read' && typeof readContext !== 'undefined' && readContext &&
          (readContext.programId === 'malssumgil' || readContext.programId === 'chrono')) explicit = readContext.programId;
      host.innerHTML = pilgrimProgramMenuHtml(current, explicit);
    });
  } catch (e) {}
}
let programRecordTypeFilter = 'all';
let currentProgramRecordsId = null;
function renderProgramRecordsBody(id, type) {
  currentProgramRecordsId = id;
  programRecordTypeFilter = type || 'all';
  if (id === 'malssumgil' || id === 'chrono') pilgrimMenuProgramId = id;
  const body = $('programEntryBody');
  if (!body) return;
  const title = LIBRARY_PROGRAMS[id] ? LIBRARY_PROGRAMS[id].title : id;
  const list = (typeof programRecordsList === 'function') ? programRecordsList(id, programRecordTypeFilter) : [];
  const chip = function (value, label) {
    return '<button type="button" class="alt chip' + (programRecordTypeFilter === value ? ' on' : '') + '" data-action="programRecordType" data-arg="' + id + ':' + value + '">' + label + '</button>';
  };
  body.innerHTML =
    pilgrimProgramMenuHtml('records', id) +
    '<h1 class="library-entry-title" tabindex="-1">' + libraryEsc(title) + ' 묵상 노트</h1>' +
    '<p class="small muted">이 프로그램의 현재 여정에서 기록한 묵상 노트와 구절 묵상만 보여줍니다. 이곳에서 바로 수정·삭제할 수 있습니다.</p>' +
    (typeof programScopeMenuHtml === 'function' ? programScopeMenuHtml(id, 'openNoteProgramScope') : '') +
    '<div class="row mt-8 gap-6">' + chip('all', '전체') + (id === 'today' ? '' : chip('meditation-note', '묵상 노트')) + chip('verse-meditation', '구절 묵상') + '</div>' +
    '<div class="mt-10">' + (list.length ? list.map(function (n) { return (typeof programRecordCardHtml === 'function') ? programRecordCardHtml(n) : ''; }).join('') : '<p class="small muted">아직 이 프로그램에서 기록한 내용이 없습니다.</p>') + '</div>';
}
function openProgramRecords(id, type) {
  if (id === 'program40') { if (typeof openProgram40Notes === 'function') openProgram40Notes(); return; }
  renderProgramRecordsBody(id, type);
  /* v198: 기록 화면도 한 단계로 쌓아 뒤로가기가 한 단계씩 돌아간다.
     종류 칩 전환은 같은 화면 안이라 새 기록을 쌓지 않는다. */
  const sub = { kind: 'records', program: id, type: type || 'all' };
  if (typeof currentViewId !== 'undefined' && currentViewId === 'programEntry') {
    if (typeof navReplaceSub === 'function') navReplaceSub('programEntry', sub);
    return;
  }
  if (typeof view === 'function') view('programEntry', undefined, undefined, { sub: sub });
}
async function pauseProgram(id) {
  const title = LIBRARY_PROGRAMS[id] ? LIBRARY_PROGRAMS[id].title : id;
  const ok = (typeof appConfirm === 'function')
    ? await appConfirm('「' + title + '」을 중단할까요?\n\n위치와 기록은 그대로 보존되어, 나중에 같은 자리에서 이어서 시작할 수 있습니다.', '프로그램 중단')
    : true;
  if (!ok) return;
  if (typeof pauseReadingProgram === 'function') pauseReadingProgram(id);
  try { toast(LIBRARY_PROGRAMS[id].title + '을 중단했습니다. 나중에 같은 자리에서 이어서 시작할 수 있습니다.'); } catch (e) {}
  if (typeof view === 'function') view('home');
}
async function deleteProgram(id) {
  const title = LIBRARY_PROGRAMS[id] ? LIBRARY_PROGRAMS[id].title : id;
  const ok = (typeof appConfirm === 'function') ? await appConfirm('「' + title + '」의 현재 진행 기록을 삭제할까요?\n\n묵상 노트와 증표·인증서, 읽음 표시는 남습니다. 나중에 이어서 시작하려면 삭제 대신 중단을 선택해 주세요.', '진행 기록 삭제') : true;
  if (!ok) return;
  if (typeof deleteReadingProgram === 'function') deleteReadingProgram(id);
  try { toast(title + ' 진행 기록을 삭제했습니다. 기록은 묵상 노트에 남아 있습니다.'); } catch (e) {}
  if (typeof view === 'function') view('home');
}
async function resumeProgram(id) {
  const others = (typeof activeReadingPrograms === 'function' ? activeReadingPrograms() : []).filter(function (p) { return p.id !== id; });
  if (others.length) {
    const otherTitle = others[0].title;
    const ok = (typeof appConfirm === 'function') ? await appConfirm('현재 「' + otherTitle + '」이 진행 중입니다. 「' + otherTitle + '」을 중단하고 「' + LIBRARY_PROGRAMS[id].title + '」을 이어서 시작할까요?', '프로그램 바꾸기') : true;
    if (!ok) return;
    others.forEach(function (p) { if (typeof pauseReadingProgram === 'function') pauseReadingProgram(p.id); });
  }
  if (typeof resumeReadingProgram === 'function') resumeReadingProgram(id);
  openProgram(id);
}
function startPlanProgram(id) {
  /* v201: 계획이 없어 순례 만들기에서 직접 장 탐색으로 들어가도
     상단 메뉴(주차 목록·순례 계획/통독 계획·순례 지도)가 보이도록 프로그램을 기억한다. */
  if (id === 'malssumgil' || id === 'chrono') pilgrimMenuProgramId = id;
  const active = (typeof activeReadingPrograms === 'function' ? activeReadingPrograms() : []).filter(function (p) { return p.id !== id; });
  if (active.length) {
    try { toast('현재 「' + active[0].title + '」이 진행 중입니다. 먼저 중단하거나 삭제해 주세요.'); } catch (e) {}
    if (typeof view === 'function') view('home');
    return;
  }
  const plan = (typeof getSavedPlan === 'function') ? getSavedPlan(id) : null;
  if (plan) {
    if (typeof planStatus === 'function' && planStatus(plan) === 'paused') { resumeProgram(id); return; }
    openProgram(id);
    return;
  }
  /* v198: 범위는 고른 책으로 고정한다(말씀의 길=전체통독, 연대순=연대순). */
  try {
    if (typeof setPlanTypeSelectValue === 'function') setPlanTypeSelectValue(id === 'chrono' ? 'chrono' : 'all');
    else { const sel = $('planType'); if (sel) sel.value = id === 'chrono' ? 'chrono' : 'all'; }
    if (typeof onPlanTypeChange === 'function') onPlanTypeChange();
  } catch (e) {}
  if (typeof view === 'function') view('plan');
}
async function restartProgram(id) {
  if (id !== 'program40') { startPlanProgram(id); return; }
  const active = (typeof activeReadingPrograms === 'function' ? activeReadingPrograms() : []).filter(function (p) { return p.id !== id; });
  if (active.length) { try { toast('현재 「' + active[0].title + '」이 진행 중입니다. 먼저 중단하거나 삭제해 주세요.'); } catch (e) {} return; }
  if (typeof Program40 !== 'undefined' && Program40.startProgramRun) Program40.startProgramRun();
  openProgram(id);
}
async function programPrimary(id) {
  if (id === 'today') { if (typeof view === 'function') view('missa'); return; }
  if (id === 'diary' || id === 'album' || id === 'program100') { openProgramEntry(id); return; }
  const state = libraryState(id);
  const status = state ? state.progress.state : 'not_started';
  if (status === 'paused') { await resumeProgram(id); return; }
  if (status === 'in_progress') { openProgram(id); return; }
  if (id === 'program40') {
    if (status === 'completed') { openProgram(id); return; }
    await restartProgram(id);
    return;
  }
  startPlanProgram(id);
}
function openProgram(id) {
  if (id === 'program40') {
    try {
      const progress = (typeof program40CardProgress === 'function') ? program40CardProgress() : null;
      if (progress && progress.state === 'completed' && typeof openProgram40Certs === 'function') { openProgram40Certs(); return; }
      if (progress && progress.state === 'in_progress' && typeof program40Overall === 'function' && typeof openProgram40Week === 'function') { openProgram40Week(program40Overall().currentWeek); return; }
      if (progress && progress.state === 'paused') { if (typeof openProgram40Weeks === 'function') openProgram40Weeks(); return; }
    } catch (e) {}
    if (typeof openProgram40Weeks === 'function') openProgram40Weeks();
    else if (typeof view === 'function') view('program40');
    return;
  }
  pilgrimMenuProgramId = id;
  try {
    const st = (typeof homeHeroState === 'function') ? homeHeroState(id) : null;
    if (st) {
      if (st.state === 'noPlan') { startPlanProgram(id === 'chrono' ? 'chrono' : 'malssumgil'); return; }
      if (st.state === 'continue' && typeof openTodayPortion === 'function') { openTodayPortion(id); return; }
      if (st.state === 'backlog' && typeof readBacklog === 'function') { readBacklog(st.plan.id); return; }
      if (st.state === 'done' && typeof resumeLastRead === 'function') { resumeLastRead(id); return; }
    }
  } catch (e) {}
  if (typeof view === 'function') view('read');
}
