'use strict';
/* logos-home.js — Logos Library 서재 첫 화면 (v194).
 *
 * 첫 화면은 서재 공간만 둔다: 벽 진열장(인증서함·증표함)과 책장
 * (프로그램 책·묵상 일기장). 이어 읽기는 책을 눌러 들어간 프로그램
 * 진입 화면에서 나온다. 프로그램 상태 판정은 js/program-catalog.js의
 * 카드 모델을 그대로 읽고, 저장값은 수정하지 않는다. */
function logosProgramStateLabel(state) {
  if (state === 'in_progress') return '진행 중';
  if (state === 'completed') return '완료';
  return '미시작';
}

function libraryEsc(s) {
  return (typeof safe === 'function') ? safe(s) : String(s || '');
}
function libraryCount(kind) {
  try {
    if (kind === 'certificates' && typeof certificateRecords !== 'undefined') {
      return Object.keys(certificateRecords || {}).length;
    }
    if (kind === 'badges' && typeof badgeAwards !== 'undefined') {
      return Object.values(badgeAwards || {})
        .filter(function (a) { return a && a.count > 0; }).length;
    }
    if (kind === 'notes' && typeof notes !== 'undefined' && Array.isArray(notes)) {
      return notes.length;
    }
  } catch (e) {}
  return 0;
}

/* 책장 책 정의. 말씀의 길·40주간 상태는 카탈로그 카드 모델에서 읽고,
 * 연대순·오늘의 말씀·묵상 일기장·100주간은 서재 전용 책이다. */
let librarySelectedBook = 'malssumgil';
function libraryBooks() {
  let cards = {};
  try {
    ProgramCatalog.buildCards().forEach(function (c) { cards[c.id] = c; });
  } catch (e) { cards = {}; }
  const mal = cards.malssumgil;
  const p40 = cards.program40;
  let chronoBadge = '미시작';
  try {
    const plan = (typeof getActivePlan === 'function') ? getActivePlan() : null;
    if (plan && (plan.type === 'chrono' || plan.type === 'custom')) {
      chronoBadge = mal ? mal.progress.percent + '%' : '진행 중';
    }
  } catch (e) {}
  return [
    { id: 'malssumgil', title: '말씀의 길', num: '01', cls: 'library-book-mal',
      summary: '성경 73권을 처음부터 끝까지 읽으며 말씀과 함께 순례의 길을 걷는 통독 프로그램입니다.',
      chips: [mal && mal.progress.state !== 'not_started'
        ? mal.progress.percent + '% 진행' : '미시작', '매일'] },
    { id: 'chrono', title: '연대순 통독', num: '02', cls: 'library-book-chrono',
      summary: '성경의 사건이 일어난 시간 순서대로 읽으며 구원의 역사를 따라갑니다.',
      chips: ['12시대', chronoBadge] },
    { id: 'program40', title: '성경통독 40주간', num: '03', cls: 'library-book-p40',
      summary: '가톨릭 성경 전체를 매일 읽고, 한 주의 끝에서 영상 강의로 마무리합니다.',
      chips: [p40 && p40.progress.state === 'in_progress'
        ? String(p40.progress.label).split(' · ')[0]
        : (p40 && p40.progress.state === 'completed' ? '완주' : '미시작'), '41주'] },
    { id: 'today', title: '오늘의 말씀', num: '04', cls: 'library-book-today',
      summary: '매일미사 독서와 복음을 읽고 묵상하는 하루의 말씀입니다.',
      chips: ['오늘', '매일미사'] },
    { id: 'diary', title: '묵상 일기장', num: '05', cls: 'library-book-diary',
      summary: '순례 일기와 40주간 묵상, 구절 묵상을 한곳에서 돌아봅니다.',
      chips: [libraryCount('notes') + '개', '공유 서재'] },
    { id: 'program100', title: '100주간', num: '06', cls: 'library-book-p100',
      summary: '성경통독 100주간은 준비 중입니다.',
      chips: ['준비 중'], dim: true }
  ];
}

function selectLibraryBook(id) {
  librarySelectedBook = id;
  renderLogosPrograms();
}

function libraryBookHtml(book) {
  const open = book.id === librarySelectedBook;
  return '<button type="button" class="library-book ' + book.cls +
    (open ? ' library-book-open' : '') + (book.dim ? ' library-book-dim' : '') +
    '" data-action="selectLibraryBook" data-arg="' + libraryEsc(book.id) +
    '" aria-expanded="' + (open ? 'true' : 'false') +
    '" aria-label="' + libraryEsc(book.title) + '">' +
    '<span class="library-book-spine">' + libraryEsc(book.title) + '</span>' +
    '<span class="library-book-cover">' +
    '<span class="library-book-num">' + libraryEsc(book.num) + '</span>' +
    '<span class="library-book-title">' + libraryEsc(book.title) + '</span>' +
    '<span class="library-book-summary">' + libraryEsc(book.summary) + '</span>' +
    '<span class="library-book-chips">' +
    book.chips.map(function (c) {
      return '<span class="library-book-chip">' + libraryEsc(c) + '</span>';
    }).join('') + '</span></span></button>';
}

function libraryCaseHtml(kind, icon, title, countLabel) {
  return '<button type="button" class="library-case" data-action="openLibraryCase" ' +
    'data-arg="' + kind + '" aria-label="' + title + ' — ' + countLabel + '">' +
    '<span class="library-case-items" aria-hidden="true">' + icon + ' ' + icon + '</span>' +
    '<span class="library-case-line" aria-hidden="true"></span>' +
    '<span class="library-case-title">' + title + '</span>' +
    '<span class="library-case-count">' + countLabel + '</span></button>';
}

function renderLogosPrograms() {
  const host = $('logosProgramList');
  if (!host) return;
  host.innerHTML =
    '<div class="library-wall">' +
    libraryCaseHtml('certificates', '✦', '인증서함',
      '발급 ' + libraryCount('certificates') + '개') +
    libraryCaseHtml('badges', '♛', '증표함',
      '증표 ' + libraryCount('badges') + '개') +
    '</div>' +
    '<div class="library-books">' +
    libraryBooks().map(libraryBookHtml).join('') +
    '</div>' +
    '<button type="button" class="library-go-btn" data-action="openProgramEntry" ' +
    'data-arg="' + libraryEsc(librarySelectedBook) + '">' +
    libraryEsc((libraryBooks().find(function (b) {
      return b.id === librarySelectedBook;
    }) || {}).title || '') + ' 들어가기</button>';
  /* 기존 40주간 홈 카드가 하던 발급 상태 새로고침을 그대로 잇는다. */
  try {
    if (typeof program40RefreshAndRerender === 'function') program40RefreshAndRerender();
  } catch (e) {}
}

/* 벽 진열장 클릭: 기존 증표·인증서 화면의 해당 탭으로 간다. */
function openLibraryCase(kind) {
  if (typeof view === 'function') view('badges');
  try {
    if (typeof setRecognitionTab === 'function') {
      setRecognitionTab(kind === 'badges' ? 'badges' : 'certificates');
    }
  } catch (e) {}
}

/* 프로그램 진입 화면 정보. 이어 읽기 버튼은 여기서만 나온다. */
function programEntryInfo(id) {
  let card = null;
  try { card = ProgramCatalog.buildCards().find(function (c) { return c.id === id; }); }
  catch (e) { card = null; }
  if (id === 'chrono') {
    let active = false;
    try {
      const plan = (typeof getActivePlan === 'function') ? getActivePlan() : null;
      active = !!(plan && (plan.type === 'chrono' || plan.type === 'custom'));
    } catch (e) {}
    return {
      title: '연대순 통독',
      summary: '성경의 사건이 일어난 시간 순서대로 읽으며 구원의 역사를 따라가는 통독입니다. 12시대 핵심 본문을 읽습니다.',
      label: active && card ? '' : '아직 시작하지 않았습니다',
      detail: active ? '진행 중인 연대순 순례가 있습니다.' : '순례 만들기에서 연대순 통독을 고를 수 있습니다.',
      percent: 0,
      actionLabel: active ? '이어 읽기' : '순례 만들기',
      action: active ? 'openProgram' : 'view',
      arg: active ? 'malssumgil' : 'plan'
    };
  }
  if (id === 'today') {
    return {
      title: '오늘의 말씀',
      summary: '매일미사 독서와 복음을 읽고 묵상하는 하루의 말씀입니다.',
      label: '오늘의 독서와 복음',
      detail: '',
      percent: 0,
      actionLabel: '오늘 말씀 읽기',
      action: 'view',
      arg: 'missa'
    };
  }
  if (!card) return null;
  return {
    title: card.title,
    summary: card.summary,
    label: card.progress.label,
    detail: card.progress.detail,
    percent: card.progress.percent,
    actionLabel: card.primaryAction.label,
    action: 'openProgram',
    arg: card.id
  };
}

function openProgramEntry(id) {
  if (id === 'program100') {
    try { toast('성경통독 100주간은 준비 중입니다.'); } catch (e) {}
    return;
  }
  if (id === 'diary') {
    if (typeof view === 'function') view('notes');
    try { if (typeof setNoteFilter === 'function') setNoteFilter('all'); } catch (e) {}
    return;
  }
  const info = programEntryInfo(id);
  const body = $('programEntryBody');
  if (!info || !body) { openProgram(id); return; }
  const pct = Math.max(0, Math.min(100, Math.round(info.percent || 0)));
  body.innerHTML =
    '<div class="library-entry-cover library-entry-' + libraryEsc(id) + '">' +
    '<h1 class="library-entry-title" tabindex="-1">' + libraryEsc(info.title) + '</h1>' +
    '<p class="library-entry-summary">' + libraryEsc(info.summary) + '</p></div>' +
    (info.label
      ? '<p class="library-entry-label">' + libraryEsc(info.label) + '</p>' : '') +
    (info.detail
      ? '<p class="small muted library-entry-detail">' + libraryEsc(info.detail) + '</p>' : '') +
    (pct > 0
      ? '<div class="logos-program-bar" role="progressbar" aria-valuenow="' + pct +
        '" aria-valuemin="0" aria-valuemax="100" aria-label="' +
        libraryEsc(info.title) + ' 진행률 ' + pct + '%">' +
        '<span data-pct="' + pct + '" class="progress-fill"></span></div>'
      : '') +
    '<button type="button" class="library-entry-btn" data-action="' + info.action +
    '" data-arg="' + libraryEsc(info.arg) + '">' + libraryEsc(info.actionLabel) +
    '</button>' +
    '<div class="library-entry-menu">' +
    '<button type="button" class="alt" data-action="openNoteRecords" data-arg="' +
    (id === 'program40' ? 'program40' : 'note') + '">묵상노트</button>' +
    '<button type="button" class="alt" data-action="openLibraryCase" data-arg="badges">증표</button>' +
    '<button type="button" class="alt" data-action="openLibraryCase" data-arg="certificates">인증서</button>' +
    '<button type="button" class="alt" data-action="view" data-arg="guide">안내</button>' +
    '</div>';
  try { if (typeof applyDataStyles === 'function') applyDataStyles(body); } catch (e) {}
  /* 말씀의 길 히어로(오늘 상태·대표 버튼)는 진입 화면 아래에 그대로 둔다. */
  try { renderHomeVerse(); } catch (e) {}
  try { renderHomeTodayCta(); } catch (e) {}
  try { renderHomeHeroPlanBtn(); } catch (e) {}
  if (typeof view === 'function') view('programEntry');
}

/* 카드 버튼 클릭. 표시와 목적지가 어긋나지 않게 클릭 시점의 실제 상태로
 * 다시 판정한다(홈 대표 버튼과 같은 판정 재사용). */
function openProgram(id) {
  if (id === 'program40') {
    try {
      const progress = (typeof program40CardProgress === 'function')
        ? program40CardProgress() : null;
      if (progress && progress.state === 'completed' &&
          typeof openProgram40Certs === 'function') {
        openProgram40Certs();
        return;
      }
      if (progress && progress.state === 'in_progress' &&
          typeof program40Overall === 'function' &&
          typeof openProgram40Week === 'function') {
        openProgram40Week(program40Overall().currentWeek);
        return;
      }
    } catch (e) {}
    if (typeof openProgram40Weeks === 'function') openProgram40Weeks();
    else if (typeof view === 'function') view('program40');
    return;
  }
  /* 말씀의 길 */
  try {
    const st = (typeof homeHeroState === 'function') ? homeHeroState() : null;
    if (st) {
      if (st.state === 'noPlan') { view('plan'); return; }
      if (st.state === 'continue' && typeof openTodayPortion === 'function') {
        openTodayPortion();
        return;
      }
      if (st.state === 'backlog' && typeof readBacklog === 'function') {
        readBacklog(st.plan.id);
        return;
      }
      if (st.state === 'done' && typeof resumeLastRead === 'function') {
        resumeLastRead();
        return;
      }
    }
  } catch (e) {}
  if (typeof view === 'function') view('read');
}
