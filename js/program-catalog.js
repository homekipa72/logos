'use strict';
/* program-catalog.js — Logos 홈 프로그램 등록 정보와 상태 모델 (v187, v196 중단·삭제).
 *
 * 새 프로그램은 화면 코드만 붙이지 않고 여기에 등록 정보를 먼저 둔다.
 * 카드 모델은 기존 도메인 상태(말씀의 길 계획, 성경통독 40주간 상태)를
 * 읽기만 하며, 저장값을 수정하거나 새 저장 키를 만들지 않는다.
 * 도메인 함수가 없는 환경(단독 로드 테스트)에서도 typeof 가드로
 * 미시작 카드로 떨어져 홈 전체가 깨지지 않게 한다. */
const PROGRAM_CATALOG = [
  {
    id: 'malssumgil',
    title: '말씀의 길',
    summary: '성경 73권을 처음부터 끝까지 읽으며 말씀과 함께 순례의 길을 걷는 통독 프로그램입니다.',
    platform: 'logos',
    status: 'active',
    order: 1,
    entryView: 'read',
    href: '/?view=malssumgil',
    durationLabel: '기간 선택',
    cadenceLabel: '매일',
    requiresAccount: false,
    dataKeys: ['savedPlans', 'completedPlans_v1'],
    resumePolicy: 'continue'
  },
  {
    id: 'program40',
    title: '성경통독 40주간',
    summary: '가톨릭 성경 전체를 매일 읽고, 한 주의 끝에서 영상 강의로 마무리하는 여정입니다.',
    platform: 'logos',
    status: 'active',
    order: 2,
    entryView: 'program40',
    href: '/?view=program40',
    durationLabel: '41주',
    cadenceLabel: '첫날–엿샛날 읽기 · 이렛날 영상',
    requiresAccount: false,
    dataKeys: ['program40weeks_v1'],
    resumePolicy: 'continue'
  }
];

function programCatalogList() {
  return PROGRAM_CATALOG
    .filter(function (p) { return p.status === 'active'; })
    .slice()
    .sort(function (a, b) { return a.order - b.order; });
}
function programCatalogGet(id) {
  return PROGRAM_CATALOG.find(function (p) { return p.id === id; }) || null;
}

function programCardNotStarted(actionLabel) {
  return {
    state: 'not_started',
    label: '아직 시작하지 않았습니다',
    detail: '',
    percent: 0,
    actionType: 'start',
    actionLabel: actionLabel
  };
}

function readingProgramTitle(id) {
  return {
    malssumgil: '말씀의 길',
    chrono: '연대순 통독',
    program40: '성경통독 40주간',
    program100: '성경통독 100주간'
  }[id] || id;
}
function savedReadingPlan(id) {
  try {
    if (typeof getSavedPlan === 'function') return getSavedPlan(id);
    const plans = (typeof savedPlans !== 'undefined' && Array.isArray(savedPlans)) ? savedPlans : [];
    if (id) return plans.find(function (p) {
      return (typeof planProgramId === 'function' ? planProgramId(p) : 'malssumgil') === id;
    }) || null;
    return plans[0] || null;
  } catch (e) { return null; }
}
function planProgressForProgram(id) {
  const plan = savedReadingPlan(id);
  const donePlans = (typeof completedPlans !== 'undefined' && Array.isArray(completedPlans))
    ? completedPlans.filter(function (p) {
        return (typeof planProgramId === 'function' ? planProgramId(p) : 'malssumgil') === id;
      }) : [];
  if (!plan || (typeof planProgramId === 'function' ? planProgramId(plan) : 'malssumgil') !== id) {
    if (donePlans.length) {
      return {
        state: 'completed',
        label: id === 'chrono' ? '연대순 통독을 마쳤습니다' : '순례를 마쳤습니다',
        detail: '완료한 순례 ' + donePlans.length + '개',
        percent: 100,
        actionType: 'start',
        actionLabel: '다시 순례하기'
      };
    }
    return programCardNotStarted('순례 만들기');
  }
  let pct = 0;
  try {
    if (typeof planProgress === 'function') pct = planProgress(plan).pct || 0;
  } catch (e) { pct = 0; }
  const paused = typeof planStatus === 'function' && planStatus(plan) === 'paused';
  if (paused) {
    return {
      state: 'paused',
      label: '중단 중 · 전체 ' + pct + '%',
      detail: (plan.name ? plan.name + ' · ' : '') + '중단한 자리에서 이어서 시작할 수 있습니다',
      percent: pct,
      actionType: 'resume',
      actionLabel: '이어서 시작하기'
    };
  }
  const st = (typeof homeHeroState === 'function') ? homeHeroState() : null;
  let label = plan.name || '진행 중입니다';
  if (st && st.plan && st.plan.id === plan.id && st.state === 'continue' &&
      typeof todayPortionLabel === 'function') {
    label = '오늘 분량 ' + todayPortionLabel(st.items);
  } else if (st && st.plan && st.plan.id === plan.id && st.state === 'backlog' &&
      typeof todayPortionLabel === 'function') {
    label = '밀린 분량 ' + todayPortionLabel(st.backlog);
  } else if (st && st.plan && st.plan.id === plan.id && st.state === 'done') {
    label = '오늘 분량 완료';
  }
  return {
    state: 'in_progress',
    label: label,
    detail: (plan.name ? plan.name + ' · ' : '') + '전체 ' + pct + '%',
    percent: pct,
    actionType: 'resume',
    actionLabel: '이어 읽기'
  };
}

/* 말씀의 길 카드 상태. 표시 분량과 클릭 목적지는 홈 대표 버튼과 같은
 * homeHeroState() 판정을 공유한다(openProgram이 클릭 때 다시 판정한다). */
function malssumgilCardProgress() {
  try { return planProgressForProgram('malssumgil'); }
  catch (e) { return programCardNotStarted('순례 만들기'); }
}
function chronoCardProgress() {
  try { return planProgressForProgram('chrono'); }
  catch (e) { return programCardNotStarted('순례 만들기'); }
}

/* 성경통독 40주간 카드 상태. 기존 홈 카드의 정보(이번 주·진행·퍼즐)를
 * 그대로 카드 모델로 옮긴다. */
function program40CardProgress() {
  try {
    if (typeof Program40 === 'undefined' ||
        typeof program40State !== 'function' ||
        typeof program40Overall !== 'function') {
      return programCardNotStarted('시작하기');
    }
    const state = program40State();
    const overall = program40Overall();
    const issued = Program40.masteredWeeksFromState(state);
    const pieces = Program40.puzzlePieces(issued);
    const videoMap = state.video || {};
    const hasVideo = Object.keys(videoMap).some(function (w) {
      const v = videoMap[w] || {};
      return v.done || (v.progress || 0) > 0;
    });
    const started = !!(state.runId && state.status !== 'deleted' && state.status !== 'not_started');
    if (!started) return programCardNotStarted('시작하기');
    if (overall.allDone || state.completedAt || state.status === 'completed') {
      return {
        state: 'completed',
        label: '41주 완주',
        detail: '퍼즐 ' + pieces.open.length + '/40조각 · 완주',
        percent: 100,
        actionType: 'browse',
        actionLabel: '완주 기록 보기'
      };
    }
    const week = overall.currentWeek;
    if (state.status === 'paused') {
      return {
        state: 'paused',
        label: '중단 중 · 제' + week + '주',
        detail: '중단한 자리에서 이어서 시작할 수 있습니다 · 퍼즐 ' +
          pieces.open.length + '/40조각 · ' + issued.length + '/41주',
        percent: Math.round(issued.length / 41 * 100),
        actionType: 'resume',
        actionLabel: '이어서 시작하기'
      };
    }
    const range = Program40.weekRangeLabel(week);
    let doneDays = 0;
    try {
      const ws = program40WeekStatus(week);
      doneDays = ws.days.filter(function (d) { return d.complete; }).length;
    } catch (e) { doneDays = 0; }
    const video = videoMap[week] || {};
    const videoPct = Math.round((video.progress || 0) * 100);
    const detail = '이번 주 ' + doneDays + '/7일' +
      (video.done ? ' · 이렛날 영상 완료'
        : (videoPct > 0 ? ' · 이렛날 영상 ' + videoPct + '%' : '')) +
      ' · 퍼즐 ' + pieces.open.length + '/40조각' +
      ' · ' + issued.length + '/41주';
    return {
      state: 'in_progress',
      label: '제' + week + '주' + (range ? ' · ' + range : ''),
      detail: detail,
      percent: Math.round(issued.length / 41 * 100),
      actionType: 'resume',
      actionLabel: '이어 보기'
    };
  } catch (e) {
    return programCardNotStarted('시작하기');
  }
}

function programCardProgress(id) {
  if (id === 'malssumgil') return malssumgilCardProgress();
  if (id === 'chrono') return chronoCardProgress();
  if (id === 'program40') return program40CardProgress();
  if (id === 'program100') {
    return { state: 'not_started', label: '준비 중입니다', detail: '', percent: 0,
      actionType: 'browse', actionLabel: '준비 중' };
  }
  return programCardNotStarted('들어가기');
}
function readingProgramStates() {
  return ['malssumgil', 'chrono', 'program40', 'program100'].map(function (id) {
    const progress = programCardProgress(id);
    return { id: id, title: readingProgramTitle(id), progress: progress };
  });
}
function activeReadingPrograms() {
  return readingProgramStates().filter(function (p) { return p.progress.state === 'in_progress'; });
}
function pausedReadingPrograms() {
  return readingProgramStates().filter(function (p) { return p.progress.state === 'paused'; });
}
function pauseReadingProgram(id) {
  if (id === 'program40') {
    if (typeof Program40 !== 'undefined' && Program40.pauseProgramRun) Program40.pauseProgramRun();
    return true;
  }
  const plan = savedReadingPlan(id);
  if (!plan || (typeof planProgramId === 'function' ? planProgramId(plan) : 'malssumgil') !== id) return false;
  const now = new Date().toISOString();
  plan.status = 'paused';
  plan.pausedAt = now;
  plan.statusUpdatedAt = now;
  if (typeof persistPlans === 'function') persistPlans();
  if (typeof setActivePlan === 'function') setActivePlan('');
  return true;
}
function resumeReadingProgram(id) {
  if (id === 'program40') {
    if (typeof Program40 !== 'undefined' && Program40.resumeProgramRun) Program40.resumeProgramRun();
    return true;
  }
  const plan = savedReadingPlan(id);
  if (!plan || (typeof planProgramId === 'function' ? planProgramId(plan) : 'malssumgil') !== id) return false;
  const now = new Date().toISOString();
  plan.status = 'in_progress';
  plan.pausedAt = null;
  plan.statusUpdatedAt = now;
  if (typeof persistPlans === 'function') persistPlans();
  if (typeof setActivePlan === 'function') setActivePlan(plan.id);
  return true;
}
function deleteReadingProgram(id) {
  if (id === 'program40') {
    if (typeof Program40 !== 'undefined' && Program40.deleteProgramRun) Program40.deleteProgramRun();
    return true;
  }
  const plan = savedReadingPlan(id);
  if (!plan || (typeof planProgramId === 'function' ? planProgramId(plan) : 'malssumgil') !== id) return false;
  const idx = savedPlans.findIndex(function (p) { return p.id === plan.id; });
  if (idx < 0) return false;
  savedPlans.splice(idx, 1);
  try {
    if (typeof planReadingState !== 'undefined') delete planReadingState[plan.id];
    if (typeof savePlanReadingState === 'function') savePlanReadingState();
    if (typeof lastReadByPlan !== 'undefined') delete lastReadByPlan[plan.id];
    if (typeof persistLastRead === 'function') persistLastRead();
    if (typeof activeReadPlanId !== 'undefined' && activeReadPlanId === plan.id) activeReadPlanId = '';
  } catch (e) {}
  if (typeof persistPlans === 'function') persistPlans();
  if (typeof setActivePlan === 'function' && typeof activePlanId !== 'undefined' && activePlanId === plan.id) setActivePlan('');
  return true;
}

function buildProgramCard(def, progress) {
  const p = progress || programCardProgress(def.id);
  return {
    id: def.id,
    title: def.title,
    summary: def.summary,
    href: def.href,
    entryView: def.entryView,
    durationLabel: def.durationLabel,
    cadenceLabel: def.cadenceLabel,
    progress: {
      state: p.state,
      label: p.label,
      detail: p.detail || '',
      percent: Math.max(0, Math.min(100, Math.round(p.percent || 0)))
    },
    primaryAction: {
      type: p.actionType || 'browse',
      label: p.actionLabel || '들어가기',
      href: def.href
    }
  };
}

/* progressById를 주면 그 값을 쓰고(테스트·미리보기), 없으면 실제 상태를 읽는다. */
function buildProgramCards(progressById) {
  return programCatalogList().map(function (def) {
    return buildProgramCard(def, progressById ? progressById[def.id] : undefined);
  });
}

const ProgramCatalog = {
  list: programCatalogList,
  get: programCatalogGet,
  buildCard: buildProgramCard,
  buildCards: buildProgramCards,
  readingStates: readingProgramStates,
  activeReading: activeReadingPrograms,
  pausedReading: pausedReadingPrograms
};
try { window.ProgramCatalog = ProgramCatalog; } catch (e) {}
