'use strict';
/* logos-home.js — Logos 홈 프로그램 목록 (v187, 작업 카드 C).
 *
 * 홈 히어로(말씀의 길 오늘 상태·대표 버튼)는 그대로 두고, 그 아래에
 * 프로그램 등록 정보(js/program-catalog.js)에서 만든 카드 목록을 둔다.
 * 기존 성경통독 40주간 홈 카드의 정보(이번 주·진행·퍼즐)는 목록의
 * 40주간 카드로 통합해 중복 표시를 없앤다. */
function logosProgramStateLabel(state) {
  if (state === 'in_progress') return '진행 중';
  if (state === 'completed') return '완료';
  return '미시작';
}

function logosProgramCardHtml(card) {
  const esc = (typeof safe === 'function') ? safe : function (s) { return String(s || ''); };
  const pct = card.progress.percent;
  const puzzleBtn = (card.id === 'program40' && card.progress.state !== 'not_started')
    ? '<button type="button" class="alt logos-program-sub-btn" data-action="program40" data-arg="certs" aria-label="성경통독 40주간 퍼즐 보기">퍼즐 보기</button>'
    : '';
  return '<article class="card logos-program-card" data-program="' + esc(card.id) + '">' +
    '<div class="logos-program-head">' +
    '<h3 class="logos-program-title">' + esc(card.title) + '</h3>' +
    '<span class="logos-program-state logos-program-state-' + esc(card.progress.state) + '">' +
    esc(logosProgramStateLabel(card.progress.state)) + '</span>' +
    '</div>' +
    '<p class="logos-program-summary">' + esc(card.summary) + '</p>' +
    '<p class="small muted logos-program-meta">' +
    esc(card.durationLabel) + ' · ' + esc(card.cadenceLabel) + '</p>' +
    '<p class="logos-program-progress-label">' + esc(card.progress.label) + '</p>' +
    (card.progress.detail
      ? '<p class="small muted logos-program-detail">' + esc(card.progress.detail) + '</p>'
      : '') +
    '<div class="logos-program-bar" role="progressbar" aria-valuenow="' + pct +
    '" aria-valuemin="0" aria-valuemax="100" aria-label="' +
    esc(card.title) + ' 진행률 ' + pct + '%">' +
    '<span data-pct="' + pct + '" class="progress-fill"></span></div>' +
    '<div class="logos-program-actions">' +
    '<button type="button" class="logos-program-btn" data-action="openProgram" data-arg="' +
    esc(card.id) + '" aria-label="' + esc(card.title) + ' — ' +
    esc(card.primaryAction.label) + '">' + esc(card.primaryAction.label) + '</button>' +
    puzzleBtn +
    '</div></article>';
}

function renderLogosPrograms() {
  const host = $('logosProgramList');
  if (!host || typeof ProgramCatalog === 'undefined') return;
  let cards = [];
  try { cards = ProgramCatalog.buildCards(); } catch (e) { cards = []; }
  host.innerHTML =
    '<h2 class="logos-programs-title" id="logosProgramsTitle">프로그램</h2>' +
    '<div class="logos-program-grid">' +
    cards.map(logosProgramCardHtml).join('') +
    '</div>';
  try { if (typeof applyDataStyles === 'function') applyDataStyles(host); } catch (e) {}
  /* 기존 40주간 홈 카드가 하던 발급 상태 새로고침(주간 마스터·완주 알림)을
   * 그대로 잇는다. 새로고침이 끝나면 이 목록을 다시 그린다(5초 간격 제한). */
  try {
    if (typeof program40RefreshAndRerender === 'function') program40RefreshAndRerender();
  } catch (e) {}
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
