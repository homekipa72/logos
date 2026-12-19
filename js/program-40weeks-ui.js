'use strict';
/* program-40weeks-ui.js — 성경통독 40주간 화면 (v177).
 *
 * 화면: 프로그램 홈 카드(홈) · 주 목록 · 주 상세(첫날–이렛날) · 하루 상세 · 이렛날 영상 · 퍼즐.
 * 읽기(이어 읽기·오늘의 말씀 선택)는 성경 화면을 계획 없이(direct) 연다.
 * 계획이 있으면 성경 화면은 계획 범위로만 책·장을 고르게 하므로,
 * 프로그램 날짜의 장을 정확히 열려면 계획 없이 여는 것이 맞다.
 * 그때 절 표시는 전역 verseRead에 남고, 프로그램 완료 판정은
 * 계획 표시와 전역 표시를 합쳐서 본다 (program-40weeks.js의 union 규칙).
 * 영상은 유튜브 IFrame API로 앱 안에서 재생하고, 진행률 90% 이상이면 완료이다.
 */
let program40View = { mode: 'weeks', week: 0, day: 0 };
let program40Player = null;
let program40PlayerWeek = 0;
let program40PollTimer = null;
let program40YtApiPromise = null;
let program40LastRefreshAt = 0;
let program40NoteTypeFilter = 'all';

function program40State() {
  try { return Program40.loadProgramState(); }
  catch (e) { return { runId: null, status: 'not_started', completedDays: {}, video: {}, issued: {}, completedAt: null, showWeekday: false, startWeekday: 1 }; }
}
function program40WeekdaySettingHtml(state) {
  const show = !!(state && state.showWeekday);
  const start = Program40.normalizeStartWeekday(state && state.startWeekday);
  const chips = Program40.WEEKDAY_SHORT.map(function (name, i) {
    const value = i + 1;
    return '<button type="button" class="chip' + (start === value ? ' on' : '') +
      '" data-action="program40" data-arg="start-weekday:' + value + '" aria-pressed="' +
      (start === value) + '" aria-label="첫날을 ' + Program40.WEEKDAYS[i] + '로">' + name + '</button>';
  }).join('');
  return '<div class="program40-weekday-setting mt-10">' +
    '<div class="row-between-start"><div><b>요일 표시</b>' +
    '<div class="small muted mt-4">기본은 첫날부터 이렛날까지만 표시합니다. 하루를 놓쳐도 다음에 이어서 읽으면 됩니다.</div></div>' +
    '<button type="button" class="chip' + (show ? ' on' : '') + '" data-action="program40" data-arg="weekday-display:' +
    (show ? 'off' : 'on') + '" aria-pressed="' + show + '">' + (show ? '켜짐' : '꺼짐') + '</button></div>' +
    (show
      ? '<div class="small muted mt-8">첫날로 삼을 요일을 고르세요.</div>' +
        '<div class="row mt-4 gap-6" role="group" aria-label="첫날 요일 선택">' + chips + '</div>'
      : '') +
    '</div>';
}
function setProgram40WeekdayDisplay(show) {
  const state = Program40.setWeekdayDisplay(show, program40State().startWeekday);
  try { toast(state.showWeekday ? '요일 표시를 켰습니다.' : '요일 표시를 껐습니다.'); } catch (e) {}
  renderProgram40();
}
function setProgram40StartWeekday(startWeekday) {
  Program40.setWeekdayDisplay(true, startWeekday);
  renderProgram40();
}
function program40Marks() {
  try { return Program40.programMarks(); } catch (e) { return {}; }
}
function program40Totals() {
  try { return Program40.cachedTotals(); } catch (e) { return {}; }
}
function program40VideoDoneMap(state) {
  try { return Program40.videoDoneByWeekFromState(state); } catch (e) { return {}; }
}
function program40UseDerivedDays(state) {
  return state.runId === 'legacy-program40' &&
    !Object.keys(state.completedDays || {}).length;
}
function program40Overall() {
  const state = program40State();
  if (program40UseDerivedDays(state)) {
    return Program40.overallCompletion(program40Marks(), program40Totals(), program40VideoDoneMap(state));
  }
  return Program40.overallFromCompletedDays(state.completedDays, program40VideoDoneMap(state));
}
function program40WeekStatus(week) {
  const state = program40State();
  const done = !!(state.video[week] && state.video[week].done);
  if (program40UseDerivedDays(state)) {
    return Program40.weekCompletion(week, program40Marks(), program40Totals(), done);
  }
  return Program40.weekCompletionFromDays(week, state.completedDays, done);
}
function completeProgram40Day(week, day) {
  const state = program40State();
  if (state.status !== 'in_progress') {
    try { toast('성경통독 40주간을 이어서 시작한 뒤 완료할 수 있습니다.'); } catch (e) {}
    return;
  }
  Program40.markProgramDayComplete(week, day);
  program40LastRefreshAt = 0;
  program40RefreshAndRerender();
  renderProgram40();
  try { toast('이 분량을 완료로 기록했습니다.'); } catch (e) {}
}
function program40RefreshAndRerender() {
  const now = Date.now();
  if (now - program40LastRefreshAt < 5000) return;
  program40LastRefreshAt = now;
  if (typeof Program40 === 'undefined' || !Program40.refreshProgramStatus) return;
  Program40.refreshProgramStatus().then(function (res) {
    if (res && res.newly && res.newly.length) {
      const names = res.newly.map(function (n) {
        return n.kind === 'complete' ? '성경통독 40주간을 완주했습니다!' : ('제' + n.week + '주 주간 마스터를 받았습니다!');
      });
      try { toast(names.join(' ')); } catch (e) {}
    }
    if (program40View.mode === 'video') { updateProgram40VideoDone(); return; }
    try { if (typeof currentViewId !== 'undefined' && currentViewId === 'program40') renderProgram40(); } catch (e) {}
    try { if (typeof renderLogosPrograms === 'function') renderLogosPrograms(); } catch (e) {}
  }).catch(function () {});
}

/* v187: 홈 카드는 Logos 홈 프로그램 목록(js/logos-home.js)으로 통합했다.
 * 이번 주·진행·퍼즐 정보는 js/program-catalog.js의 카드 모델이 읽는다. */

/* ---------- 프로그램 화면 ---------- */
/* v198: 하위 화면 전환을 이동 기록에 쌓아 뒤로가기가 한 단계씩 돌아간다. */
function program40Sub() {
  return { kind: 'program40', mode: program40View.mode, week: program40View.week || 0, day: program40View.day || 0 };
}
function openProgram40View() {
  const sub = program40Sub();
  if (typeof currentViewId !== 'undefined' && currentViewId === 'program40') {
    if (typeof navPushSub === 'function') navPushSub('program40', sub);
    renderProgram40();
  } else {
    view('program40', undefined, undefined, { sub: sub });
  }
}
function openProgram40(week) {
  if (week && week >= 1 && week <= 41) program40View = { mode: 'week', week: week, day: 0 };
  else program40View = { mode: 'weeks', week: 0, day: 0 };
  openProgram40View();
}
function openProgram40Weeks() {
  program40View = { mode: 'weeks', week: 0, day: 0 };
  openProgram40View();
}
function openProgram40Week(week) {
  program40View = { mode: 'week', week: week, day: 0 };
  openProgram40View();
}
function openProgram40Day(week, day) {
  program40View = { mode: 'day', week: week, day: day };
  openProgram40View();
}
function openProgram40Video(week) {
  program40View = { mode: 'video', week: week, day: 7 };
  openProgram40View();
}
function openProgram40Notes() {
  program40View = { mode: 'notes', week: 0, day: 0 };
  openProgram40View();
}
function openProgram40Certs() {
  program40View = { mode: 'certs', week: 0, day: 0 };
  openProgram40View();
}

function renderProgram40() {
  const root = $('program40Root');
  if (!root || typeof Program40 === 'undefined') return;
  if (program40View.mode !== 'video') stopProgram40Video();
  if (program40View.mode === 'weeks') root.innerHTML = program40WeeksHtml();
  else if (program40View.mode === 'week') root.innerHTML = program40WeekHtml(program40View.week);
  else if (program40View.mode === 'day') root.innerHTML = program40DayHtml(program40View.week, program40View.day);
  else if (program40View.mode === 'video') { root.innerHTML = program40VideoHtml(program40View.week); startProgram40Video(program40View.week); }
  else if (program40View.mode === 'notes') root.innerHTML = program40NotesHtml();
  else if (program40View.mode === 'certs') root.innerHTML = program40CertsHtml();
  program40RefreshAndRerender();
  try { window.scrollTo(0, 0); } catch (e) {}
}

/* v185: 프로그램 화면 상단 항목 메뉴 — 주차 목록 · 증표·인증서.
 * 앱 전체 메뉴는 그대로 두고 프로그램 안에서만 항목을 오간다.
 * v188: 주차 상세에도 붙이고 스크롤해도 상단에 고정한다(CSS sticky).
 * 주차 상세 하단의 중복 이동 버튼은 없앴다. */
function program40TopMenuHtml(active) {
  const issued = Program40.masteredWeeksFromState(program40State());
  const item = function (arg, label) {
    const on = active === arg;
    return '<button type="button" class="program40-top-item' + (on ? ' on' : '') +
      '" data-action="program40" data-arg="' + arg + '"' +
      (on ? ' aria-current="page"' : '') + '>' + label + '</button>';
  };
  const noteCount = program40NotesList().length;
  return '<nav class="program40-top-menu" aria-label="성경통독 40주간 항목">' +
    item('weeks', '주차 목록') +
    item('notes', '순례 묵상 노트' + (noteCount ? ' (' + noteCount + ')' : '')) +
    item('certs', '증표·인증서' + (issued.length ? ' (' + issued.length + ')' : '')) +
    '</nav>';
}

function program40WeeksHtml() {
  const state = program40State();
  const issued = Program40.masteredWeeksFromState(state);
  const overall = program40Overall();
  const rows = [];
  for (let w = 1; w <= 41; w++) {
    const ws = program40WeekStatus(w);
    const doneDays = ws.days.filter(function (d) { return d.complete; }).length;
    const master = issued.includes(w);
    const range = Program40.weekRangeLabel(w);
    const weekDone = master || doneDays === 7;
    const weekCurrent = !weekDone && w === overall.currentWeek;
    rows.push(
      '<button type="button" class="program40-week-row' + (weekDone ? ' done' : '') + (weekCurrent ? ' current' : '') + '" data-action="program40" data-arg="week:' + w + '">' +
      (weekDone ? '<span class="program40-ribbon" aria-hidden="true"></span>' : '') +
      '<span class="program40-week-no">제' + w + '주</span>' +
      '<span class="program40-week-range">' + safe(range) + '</span>' +
      '<span class="small ' + (master ? 'program40-done' : 'muted') + '">' +
      (master ? '주간 마스터 ✓' : doneDays + '/7일') + '</span></button>');
  }
  return program40TopMenuHtml('weeks') +
    '<div class="card"><b>41주 여정</b> <span class="small muted">· 주간 마스터 ' + issued.length + '/41주 · 현재 제' + overall.currentWeek + '주</span>' +
    '<div class="small muted mt-4">첫날부터 엿샛날까지 읽고, 이렛날에는 동영상강의를 봅니다. 어느 요일에 시작해도 좋고, 하루를 놓치면 다음에 이어서 읽으면 됩니다.</div>' +
    program40WeekdaySettingHtml(state) +
    ((state.status === 'in_progress' || state.status === 'paused')
      ? '<div class="row mt-10 gap-6">' +
        (state.status === 'in_progress'
          ? '<button type="button" class="alt" data-action="pauseProgram" data-arg="program40">프로그램 중단</button>' : '') +
        '<button type="button" class="alt note-btn-danger" data-action="deleteProgram" data-arg="program40">진행 기록 삭제</button></div>'
      : '') + '</div>' +
    '<div class="program40-week-list mt-10">' + rows.join('') + '</div>';
}

function program40WeekHtml(week) {
  const ws = program40WeekStatus(week);
  const state = program40State();
  const issued = Program40.masteredWeeksFromState(state);
  const master = issued.includes(week);
  const range = Program40.weekRangeLabel(week);
  const video = state.video[week] || {};
  const videoPct = Math.round((video.progress || 0) * 100);
  const rows = ws.days.map(function (d) {
    const label = d.kind === 1 ? '동영상강의' : (d.kind === 2 ? '복습일' : safe(d.range));
    const sub = d.kind === 1
      ? (video.done ? '시청 완료 (90% 이상)' : (videoPct > 0 ? '시청 ' + videoPct + '%' : '아직 시청하지 않았습니다'))
      : (d.kind === 2 ? '그 주 첫날부터 닷샛날까지 읽기를 마치면 자동으로 채워집니다' : '절 단위로 읽음 표시와 연동됩니다');
    const action = d.kind === 1 ? 'video:' + week : (d.kind === 2 ? 'day:' + week + ':' + d.day : 'read:' + week + ':' + d.day);
    const written = program40DiaryWritten(week, d.day);
    return '<div class="program40-day-row' + (d.complete ? ' done' : '') + '">' +
      '<button type="button" class="program40-day-main" data-action="program40" data-arg="' + action + '" aria-label="' +
      safe('제' + week + '주 ' + Program40.dayNameOf(d.day) + ' ' + label) + '">' +
      '<span class="program40-day-no"><span>' + Program40.dayNameOf(d.day) + '</span>' +
      (state.showWeekday ? '<span class="small muted">' + Program40.weekdayOf(d.day, state.startWeekday) + '</span>' : '') + '</span>' +
      '<span class="min-w-0"><span class="program40-day-range">' + label + '</span>' +
      '<span class="small muted block">' + sub + '</span></span></button>' +
      '<span class="program40-day-state"><span class="small ' + (d.complete ? 'program40-done' : 'muted') + '">' + (d.complete ? '완료 ✓' : '미완료') + '</span>' +
      (written ? '<span class="small program40-diary-mark">묵상 ✓</span>' : '') +
      (d.kind === 1 || written ? '' : '<button type="button" class="alt program40-day-write" data-action="program40" data-arg="diary:' + week + ':' + d.day + '">묵상 작성</button>') +
      '</span></div>';
  }).join('');
  const firstOpen = ws.days.find(function (d) { return d.kind === 0 && !d.complete; });
  return program40TopMenuHtml('weeks') +
    '<div class="card"><div class="row-between-start"><div><b>제' + week + '주</b> <span class="small muted">' + safe(range) + '</span></div>' +
    '<span class="small ' + (master ? 'program40-done' : 'muted') + '">' + (master ? '주간 마스터 ✓' : '진행 ' + ws.days.filter(function (d) { return d.complete; }).length + '/7일') + '</span></div>' +
    '<div class="small muted mt-4">첫날부터 이렛날까지 모두 마치면 주간 마스터 증서를 받고 퍼즐 조각 1개가 열립니다.</div>' +
    program40WeekdaySettingHtml(state) +
    (firstOpen
      ? '<div class="row mt-8"><button type="button" data-action="program40" data-arg="read:' + week + ':' + firstOpen.day + '">이어 읽기</button></div>'
      : (master ? '<p class="small program40-done mt-8">이 주는 모두 마쳤습니다. 주간 마스터 증서는 증표·인증서 항목에서 볼 수 있습니다.</p>' : '')) +
    '</div>' +
    '<div class="program40-day-list mt-10">' + rows + '</div>';
}

function program40DayHtml(week, day) {
  const entry = Program40.programDay(week, day);
  if (!entry) return '<p class="muted">해당 날짜가 없습니다.</p>';
  const ws = program40WeekStatus(week);
  const status = ws.days.find(function (d) { return d.day === day; });
  const complete = !!(status && status.complete);
  const range = Program40.dayRangeLabel(entry);
  const state = program40State();
  const dayName = Program40.dayLabel(day, state);
  let body = '';
  if (entry[2] === 1) {
    body = '<p class="muted small">이렛날 동영상강의입니다. 앱 안에서 재생하고, 90% 이상 시청하면 완료됩니다.</p>' +
      '<div class="row mt-8"><button type="button" data-action="program40" data-arg="video:' + week + '">영상 보기</button></div>';
  } else if (entry[2] === 2) {
    body = '<p class="muted small">복습일입니다. 읽을 분량이 없습니다. 그 주 첫날부터 닷샛날까지 읽기를 모두 마치면 자동으로 채워집니다.</p>' +
      (!complete && state.status === 'in_progress'
        ? '<div class="row mt-8"><button type="button" class="alt" data-action="program40" data-arg="complete-day:' + week + ':' + day + '">복습을 마쳤습니다</button></div>' : '');
  } else {
    body = '<p class="muted small">성경 화면에서 절을 누르면 읽음 표시가 남고, 그날 배정된 절이 모두 표시되면 출석칸이 채워집니다. 장을 나누는 날은 절 단위로 나뉩니다.</p>' +
      '<div class="row mt-8 gap-6"><button type="button" data-action="program40" data-arg="read:' + week + ':' + day + '">읽기</button>' +
      '<button type="button" class="alt" data-action="program40" data-arg="verse:' + week + ':' + day + '">오늘의 말씀 선택</button>' +
      '<button type="button" class="alt" data-action="program40" data-arg="diary:' + week + ':' + day + '">묵상 쓰기</button></div>' +
      '<p class="small muted mt-8">오늘의 말씀은 그날 범위 안에서 마음에 와닿은 구절을 고릅니다. 묵상은 순례일기와 같은 양식(오늘의 말씀 · 이유와 느낌 · 말씀 살기 · 오늘의 감사)으로 쓰고, 순례 묵상 노트의 성경통독 40주간 기록에 따로 모입니다.</p>' +
      (!complete && state.status === 'in_progress'
        ? '<div class="row mt-8"><button type="button" class="alt" data-action="program40" data-arg="complete-day:' + week + ':' + day + '">이 분량을 읽었습니다</button></div>' : '');
  }
  return program40TopMenuHtml('weeks') + '<div class="card"><div class="row-between-start"><div><b>제' + week + '주 ' + dayName + '</b> <span class="small muted">' + safe(range) + '</span></div>' +
    '<span class="small ' + (complete ? 'program40-done' : 'muted') + '">' + (complete ? '완료 ✓' : '미완료') + '</span></div>' + body + '</div>' +
    '<div class="row mt-10 gap-6"><button type="button" class="alt" data-action="program40" data-arg="week:' + week + '">제' + week + '주로</button></div>';
}

/* ---------- 이렛날 영상 (YouTube IFrame API) ---------- */
function program40VideoHtml(week) {
  const video = Program40.programVideo(week);
  const state = program40State();
  const v = state.video[week] || {};
  const pct = Math.round((v.progress || 0) * 100);
  const watchUrl = video ? ('https://www.youtube.com/watch?v=' + video[0]) : '';
  return program40TopMenuHtml('weeks') + '<div class="card"><b>제' + week + '주 동영상강의</b>' +
    '<div class="small muted mt-4">천주교대구대교구 온라인 성경통독 40주간 강의입니다. 90% 이상 시청하면 완료됩니다.' +
    (video && video[1] ? ' (약 ' + Math.round(video[1] / 60) + '분)' : '') + '</div>' +
    '<div class="program40-video-wrap mt-10"><div id="program40Player"></div></div>' +
    '<div class="program40-video-progress mt-8"><span class="program40-video-fill" id="program40VideoFill" data-pct="' + pct + '"></span></div>' +
    '<div class="row-between-start mt-4"><span class="small" id="program40VideoLabel">' + (v.done ? '시청 완료 ✓' : '시청 ' + pct + '%') + '</span>' +
    '<a class="small" href="' + watchUrl + '" target="_blank" rel="noopener">유튜브에서 열기</a></div>' +
    '<p class="small muted mt-8">끝까지 넘기거나 빨리 감기로만 채우면 시청으로 보지 않습니다. 재생이 멈추면 그 자리까지의 진행률이 저장됩니다.</p></div>' +
    '<div class="row mt-10 gap-6"><button type="button" class="alt" data-action="program40" data-arg="week:' + week + '">제' + week + '주로</button></div>';
}
function loadYouTubeApi() {
  if (typeof window !== 'undefined' && window.YT && window.YT.Player) return Promise.resolve();
  if (program40YtApiPromise) return program40YtApiPromise;
  program40YtApiPromise = new Promise(function (resolve, reject) {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () {
      if (typeof prev === 'function') { try { prev(); } catch (e) {} }
      resolve();
    };
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.async = true;
    tag.onerror = function () { program40YtApiPromise = null; reject(new Error('YouTube API를 불러오지 못했습니다.')); };
    document.head.appendChild(tag);
  });
  return program40YtApiPromise;
}
function startProgram40Video(week) {
  const video = Program40.programVideo(week);
  if (!video) return;
  loadYouTubeApi().then(function () {
    if (program40View.mode !== 'video' || program40View.week !== week) return;
    if (!$('program40Player')) return;
    stopProgram40Video();
    try {
      program40Player = new YT.Player('program40Player', {
        videoId: video[0],
        playerVars: { rel: 0, modestbranding: 1, playsinline: 1, origin: window.location.origin },
        events: {
          onReady: function () { startProgram40Poll(week); },
          onStateChange: function (e) {
            if (e && e.data === YT.PlayerState.PLAYING) startProgram40Poll(week);
            if (e && (e.data === YT.PlayerState.PAUSED || e.data === YT.PlayerState.ENDED)) recordProgram40VideoNow(week);
          },
          onError: function () { try { toast('영상을 불러오지 못했습니다. 유튜브에서 열어 보세요.'); } catch (e2) {} }
        }
      });
      program40PlayerWeek = week;
    } catch (e) {
      try { toast('영상을 불러오지 못했습니다. 유튜브에서 열어 보세요.'); } catch (e2) {}
    }
  }).catch(function () {
    try { toast('영상을 불러오지 못했습니다. 네트워크를 확인한 뒤 다시 열어 주세요.'); } catch (e) {}
  });
}
function startProgram40Poll(week) {
  if (program40PollTimer) return;
  program40PollTimer = setInterval(function () { recordProgram40VideoNow(week); }, 2000);
}
function stopProgram40Poll() {
  if (program40PollTimer) { clearInterval(program40PollTimer); program40PollTimer = null; }
}
function recordProgram40VideoNow(week) {
  try {
    if (!program40Player || !program40Player.getCurrentTime || !program40Player.getDuration) return;
    const dur = program40Player.getDuration();
    const cur = program40Player.getCurrentTime();
    if (!dur || dur <= 0 || cur == null) return;
    const res = Program40.recordVideoProgress(week, cur / dur);
    updateProgram40VideoUi(week, res);
    if (res.newlyDone) {
      try { toast('이렛날 영상 시청을 마쳤습니다 (90% 이상).'); } catch (e) {}
      program40RefreshAndRerender();
    }
  } catch (e) {}
}
function updateProgram40VideoUi(week, res) {
  if (program40View.mode !== 'video' || program40View.week !== week) return;
  const pct = Math.round((res.progress || 0) * 100);
  const fill = $('program40VideoFill');
  if (fill) fill.style.width = pct + '%';
  const label = $('program40VideoLabel');
  if (label) label.textContent = res.done ? '시청 완료 ✓' : '시청 ' + pct + '%';
}
function updateProgram40VideoDone() {
  // 영상 화면에서 새로 마친 주가 있을 때 진행 표시만 고친다 (플레이어를 다시 만들지 않는다).
  if (program40View.mode !== 'video') return;
  const state = program40State();
  const v = state.video[program40View.week] || {};
  updateProgram40VideoUi(program40View.week, { progress: v.progress || 0, done: !!v.done });
}
function stopProgram40Video() {
  stopProgram40Poll();
  if (program40Player) {
    try { program40Player.stopVideo(); } catch (e) {}
    try { program40Player.destroy(); } catch (e) {}
  }
  program40Player = null;
  program40PlayerWeek = 0;
}

/* ---------- 퍼즐 ---------- */
/* v193·v199: 묵상노트 섹션 — 40주간에서 쓴 묵상을 프로그램 안에서
 * 주차별로 모아 보고, 같은 기록을 그 자리에서 수정·삭제한다. */
function setProgram40NoteTypeFilter(type) {
  program40NoteTypeFilter = type || 'all';
  renderProgram40();
}
function program40NotesList() {
  const all = (typeof notes !== 'undefined' && Array.isArray(notes)) ? notes : [];
  const runId = program40State().runId || 'legacy-program40';
  return all.filter(function (n) {
    if (!n || !n.context || n.context.programId !== 'program40') return false;
    if ((n.context.runId || 'legacy-program40') !== runId) return false;
    const type = n.context.recordType ||
      ((n.kind === 'verse' || n.kind === 'line') ? 'verse-meditation' : 'meditation-note');
    return program40NoteTypeFilter === 'all' || type === program40NoteTypeFilter;
  }).slice().sort(function (a, b) {
    return (b.context.week - a.context.week) ||
      (b.context.day - a.context.day) ||
      String(b.created || '').localeCompare(String(a.created || ''));
  });
}
function program40NoteCardHtml(n) {
  if (typeof noteIsEditing === 'function' && noteIsEditing(n.id) && typeof noteEditHtml === 'function') return noteEditHtml(n);
  const c = n.context || {};
  const dayName = Program40.dayNameOf ? Program40.dayNameOf(c.day) : '';
  const typeLabel = (c.recordType === 'verse-meditation' || n.kind === 'verse' || n.kind === 'line') ? '구절 묵상' : '순례 묵상 노트';
  const meta = ['성경통독 40주간', typeLabel, '제' + c.week + '주 ' + dayName, c.range, n.date].filter(Boolean).join(' · ');
  return '<div class="card mb-8">' +
    (n.verse ? '<b>' + safe(n.verse) + '</b>' : '<span class="muted small">구절 없음</span>') +
    '<div class="small muted mt-7">' + safe(meta) + '</div>' +
    '<p class="pre-wrap-m-4-6">' + safe(n.reflection) + '</p>' +
    (n.resolution ? '<div class="small pre-wrap-muted"><b>말씀 살기</b><div class="mt-3">' + safe(n.resolution) + '</div></div>' : '') +
    (n.gratitude ? '<div class="small pre-wrap-muted"><b>오늘의 감사</b><div class="mt-3">' + safe(n.gratitude) + '</div></div>' : '') +
    '<div class="row mt-8 gap-6"><button type="button" class="alt note-btn" data-action="startEditNote" data-arg="' + n.id + '">수정</button>' +
    '<button type="button" class="alt note-btn" data-action="openCard" data-card-type="note" data-arg="' + n.id + '">카드</button>' +
    '<button type="button" class="alt note-btn note-btn-danger" data-action="deleteNote" data-arg="' + n.id + '">삭제</button></div>' +
    '</div>';
}
function program40NotesHtml() {
  const list = program40NotesList();
  let body = '';
  if (!list.length) {
    body = '<p class="small muted mt-10">아직 쓴 묵상이 없습니다. 주차 상세에서 그날의 묵상 작성을 누르면 이곳에 주차별로 모입니다.</p>';
  } else {
    let lastWeek = null;
    list.forEach(function (n) {
      if (n.context.week !== lastWeek) {
        lastWeek = n.context.week;
        body += '<div class="noteday">제' + lastWeek + '주 · ' +
          safe(Program40.weekRangeLabel(lastWeek)) + '</div>';
      }
      body += program40NoteCardHtml(n);
    });
  }
  return program40TopMenuHtml('notes') +
    (typeof programScopeMenuHtml === 'function' ? programScopeMenuHtml('program40', 'openNoteProgramScope') : '') +
    '<div class="card"><b>순례 묵상 노트</b> <span class="small muted">· ' + list.length + '개</span>' +
    '<div class="small muted mt-4">현재 여정에서 쓴 묵상과 구절 묵상만 주차별로 모입니다. 이곳에서 바로 수정·삭제할 수 있습니다.</div>' +
    '<div class="row mt-8 gap-6">' +
    '<button type="button" class="alt chip' + (program40NoteTypeFilter === 'all' ? ' on' : '') + '" data-action="program40" data-arg="notes-type:all">전체</button>' +
    '<button type="button" class="alt chip' + (program40NoteTypeFilter === 'meditation-note' ? ' on' : '') + '" data-action="program40" data-arg="notes-type:meditation-note">순례 묵상 노트</button>' +
    '<button type="button" class="alt chip' + (program40NoteTypeFilter === 'verse-meditation' ? ' on' : '') + '" data-action="program40" data-arg="notes-type:verse-meditation">구절 묵상</button></div></div>' +
    '<div class="mt-10">' + body + '</div>';
}

function program40CertsHtml() {
  const state = program40State();
  const issued = Program40.masteredWeeksFromState(state);
  const pieces = Program40.puzzlePieces(issued);
  const openSet = {};
  pieces.open.forEach(function (i) { openSet[i] = true; });
  let cells = '';
  for (let i = 0; i < 40; i++) {
    const week = i + 1;
    cells += '<span class="program40-piece ' + (openSet[i] ? 'open' : 'closed') + '">' +
      (openSet[i] ? '' : week) + '</span>';
  }
  /* v185: 증서 행은 발급 기록을 눌러 기존 열람·공유로 연다.
   * 완주 인증서가 맨 위, 주간 마스터는 주차 순이다. */
  const records = (typeof certificateRecords !== 'undefined' && certificateRecords)
    ? Object.values(certificateRecords).filter(function (r) { return r && r.program40 && r.week && ((r.runId || 'legacy-program40') === (state.runId || 'legacy-program40')); })
    : [];
  const completeRec = records.find(function (r) { return r.defId === 'program40-complete'; });
  const weekly = records.filter(function (r) { return r.defId === 'weekly-master'; })
    .sort(function (a, b) { return a.week - b.week; });
  const rowHtml = function (r) {
    const date = r.issuedAt ? new Date(r.issuedAt).toLocaleDateString('ko-KR') : '';
    const title = r.defId === 'program40-complete' ? '성경통독 40주간 완주 인증서' : ('제' + r.week + '주 주간 마스터');
    const sub = [r.range || '', date].filter(Boolean).join(' · ');
    return '<button type="button" class="program40-vault-row" data-action="openCertificateRecord" data-arg="' + safe(r.certificateNo) + '">' +
      '<span class="program40-vault-row-title">' + safe(title) + '</span>' +
      (sub ? '<span class="small muted">' + safe(sub) + '</span>' : '') +
      '<span class="small muted">열어서 공유·저장</span></button>';
  };
  const recordRows = (completeRec ? rowHtml(completeRec) : '') + weekly.map(rowHtml).join('');
  const issuedRows = issued.map(function (w) {
    const range = Program40.weekRangeLabel(w);
    const rec = state.issued[w] || {};
    const date = rec.issuedAt ? new Date(rec.issuedAt).toLocaleDateString('ko-KR') : '';
    return '<div class="program40-cert-row"><b>제' + w + '주 주간 마스터</b> <span class="small muted">' + safe(range) + (date ? ' · ' + date : '') + '</span></div>';
  }).join('');
  return program40TopMenuHtml('certs') +
    (typeof programScopeMenuHtml === 'function' ? programScopeMenuHtml('program40', 'openAlbumProgramScope') : '') +
    '<div class="card"><b>말씀이 사람이 되어 우리 가운데 사셨다</b> <span class="small muted">— 요한 1,14</span>' +
    '<div class="small muted mt-4">한 주를 마치면 조각 1개가 열립니다. 1–40주는 조각 1개씩, 41주는 금빛 테두리와 완주 인증서가 마지막 완성 조각입니다.</div>' +
    '<div class="program40-puzzle mt-10' + (pieces.final ? ' final' : '') + '">' +
    '<img src="/icons/program-40weeks-puzzle.webp" alt="말씀이 사람이 되어 우리 가운데 사셨다 — 스테인드글라스" loading="lazy">' +
    '<div class="program40-puzzle-grid" aria-hidden="true">' + cells + '</div></div>' +
    '<div class="small mt-8">열린 조각 ' + pieces.open.length + '/40' + (pieces.final ? ' · 금빛 테두리 완성 ✓' : '') + '</div></div>' +
    (recordRows
      ? '<div class="card mt-10"><b>증표·인증서</b><div class="mt-8">' + recordRows + '</div></div>'
      : (issuedRows
        ? '<div class="card mt-10"><b>주간 마스터 증서</b><div class="mt-8">' + issuedRows + '</div></div>'
        : '<p class="small muted mt-10">아직 받은 주간 마스터 증서가 없습니다. 한 주를 마치면 이곳에 쌓입니다.</p>'));
}

/* ---------- 읽기·묵상 연결 ---------- */
/* v193: 40주간 묵상 출처. 어느 진입 경로로 써도 같은 출처를 남긴다. */
function program40NoteContext(week, day, entry) {
  return {
    programId: 'program40', recordType: 'meditation-note',
    runId: program40State().runId || 'legacy-program40', week: week, day: day,
    range: entry ? Program40.dayRangeLabel(entry) : '',
    passage: entry && Array.isArray(entry[4]) ? entry[4].map(function (s) { return s.slice(); }) : []
  };
}
function openProgram40DayReading(week, day) {
  const entry = Program40.programDay(week, day);
  if (!entry || !entry[4].length) { try { toast('이 날은 읽을 분량이 없습니다.'); } catch (e) {} return; }
  const s = entry[4][0];
  /* v193: 읽다가 구절을 골라 써도 40주간 묵상으로 저장되게 출처를 기억한다. */
  const context = program40NoteContext(week, day, entry);
  if (typeof setNoteReadingContext === 'function') setNoteReadingContext(context);
  const title = '성경통독 40주간 제' + week + '주 ' + Program40.dayNameOf(day);
  view('read', '', 'text-only', { sub: { kind: 'read', context: {
    programId: 'program40', week: week, day: day, title: title,
    range: context.range, passage: context.passage
  } } });
  selectBook(s[0]);
  selectChapter(s[1]);
}
function chooseVerseForProgram40Day(week, day) {
  const entry = Program40.programDay(week, day);
  if (!entry || !entry[4].length) { try { toast('이 날은 읽을 분량이 없습니다.'); } catch (e) {} return; }
  const s = entry[4][0];
  /* v193: 오늘의 말씀을 골라 써도 순례일기가 아니라 40주간 묵상으로 저장한다. */
  pendingNoteContext = program40NoteContext(week, day, entry);
  if (typeof setNoteReadingContext === 'function') setNoteReadingContext(pendingNoteContext);
  noteVerseTarget = 'today';
  view('read', '', 'text-only', { sub: { kind: 'read', context: {
    programId: 'program40', week: week, day: day,
    title: '성경통독 40주간 제' + week + '주 ' + Program40.dayNameOf(day),
    range: pendingNoteContext.range, passage: pendingNoteContext.passage
  } } });
  selectBook(s[0]);
  selectChapter(s[1]);
  if (typeof toggleSelectMode === 'function') toggleSelectMode(true);
  const done = $('noteVerseDoneBtn');
  if (done) done.classList.remove('hidden');
  const bar = $('selectBar');
  if (bar) bar.classList.add('diary-mode');
  const t = $('bibleText');
  if (t && typeof t.scrollIntoView === 'function') t.scrollIntoView({ block: 'start' });
  try { toast('구절을 선택한 뒤 선택 완료를 눌러 주세요.'); } catch (e) {}
}
/* v190(1-A): 이 주차·일자에 쓴 묵상이 있는지. 기록의 context로 판단한다. */
function program40DiaryWritten(week, day) {
  try {
    return (typeof notes !== 'undefined' ? notes : []).some(function (n) {
      return n && n.context && n.context.programId === 'program40' &&
        (n.context.runId || 'legacy-program40') === (program40State().runId || 'legacy-program40') &&
        n.context.week === week && n.context.day === day;
    });
  } catch (e) { return false; }
}
function writeProgram40Diary(week, day) {
  const entry = Program40.programDay(week, day);
  const range = entry ? Program40.dayRangeLabel(entry) : '';
  /* v190(1-A) 출처 기록 + v192(1-B) 하단 시트: 읽던 주차 상세를
   * 떠나지 않고 그 자리에서 쓴다. 닫으면 주차 상세로 그대로 돌아온다. */
  const context = program40NoteContext(week, day, entry);
  pendingNoteContext = context;
  openNoteSheet({
    verse: range,
    context: context,
    hint: '성경통독 40주간 제' + week + '주 ' + Program40.dayNameOf(day) +
      (range ? ' · ' + range : '') + ' 묵상으로 저장됩니다. 오늘의 말씀은 그날 범위 안에서 고쳐 적을 수 있습니다.'
  });
}
