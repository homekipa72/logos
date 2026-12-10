'use strict';
/**
 * Logos 설계 적용 테스트 — Step 1 홈 상태별 대표 행동, Step 2 Chart.js 지연
 * 로딩, Step 3 이어 읽기 본문 우선.
 *
 * 실행: npm test (scripts/run-tests.js의 TEST_FILES에 연결됨).
 * 브라우저 없이 vm으로 함수를 추출해 실행한다. 각 단계의 소스 단언은
 * 해당 단계의 계약(단일 계산 공유, 초기 Chart.js 요청 0회, 진입별 초기
 * 화면)을 고정한다.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const homeJs = read('js/home.js');
const plansUi = read('js/plans-ui.js');
const navigationJs = read('js/navigation.js');
const statsJs = read('js/stats.js');
const html = read('index.html');
const sw = read('sw.js');

function extractFn(src, name) {
  const start = src.indexOf('function ' + name + '(');
  assert.ok(start >= 0, name + ' 함수를 찾을 수 있어야 한다');
  const next = src.indexOf('\nfunction ', start + 1);
  return src.slice(start, next === -1 ? undefined : next);
}
function loadFns(ctx, src, names) {
  vm.createContext(ctx);
  for (const name of names) vm.runInContext(extractFn(src, name), ctx);
  return ctx;
}
function elStub() {
  return {
    textContent: '',
    attrs: {},
    dataset: {},
    hidden: false,
    classList: {
      add() {}, remove() {}, toggle() {}, contains() { return false; },
    },
    setAttribute(k, v) { this.attrs[k] = v; },
    getAttribute(k) { return this.attrs[k]; },
  };
}

/* ================= Step 1 — 홈 상태별 대표 행동 ================= */
/* 리베이스 병합 결정 (WORK_LOG 참조): 정식 구현은 원격 v141의
 * js/plans-ui.js homeHeroState()이다. 표시(문구·오늘의 순례 블록)와
 * 이동(goHomeHeroPlan/goHomeHeroSub)이 한곳의 판정을 공유한다.
 * 로컬 v143의 homeNextAction()/applyHomeHeroAction()은 같은 기능의
 * 병렬 구현이어서 제거했다. 이 섹션은 그 병합 결과를 고정한다:
 * - homeHeroState() 하나만 다음 행동을 정한다 (js/home.js에 제2의 구현 없음).
 * - 표시되는 첫 장(오늘의 순례 블록)과 클릭 뒤 열리는 장
 *   (openTodayPortion / readBacklog)이 같은 todayPortionPick/backlog
 *   결과에서 나온다.
 * 네 상태의 문구·보조 버튼 동작 자체는 test/design3-step1-home-button.test.js가
 * 자세히 고정하므로, 여기서는 병합 불변 조건과 상태별 목적지를 확인한다. */
{
  const appJs = read('js/app.js');
  const homeSection = html.slice(html.indexOf('<section id="home">'),
    html.indexOf('</section>', html.indexOf('<section id="home">')));

  // 정적 구조: 대표 버튼 하나 + 상태별 보조 버튼 + 고정 알약.
  assert.match(homeSection,
    /<button type="button" class="home-word-main" id="homeHeroPlanBtn" data-action="homeHeroPlan">순례 만들기<\/button>/,
    '히어로 버튼 정적 기본 문구는 순례 만들기(런타임에 상태별로 바뀐다)');
  assert.match(homeSection,
    /<button type="button" class="alt home-hero-sub-btn hidden" id="homeHeroSubBtn" data-action="homeHeroSub">순례 만들기<\/button>/,
    '상태별 보조 버튼이 대표 버튼 아래에 있다(기본 숨김)');
  // v150: 알약 삭제. 오늘의 말씀 문구는 대표·보조 버튼 런타임 문구로만 나온다.
  assert.equal((homeSection.match(/오늘의 말씀 보기<\/button>/g) || []).length, 0,
    '홈 정적 HTML에 오늘의 말씀 보기 버튼은 없다 (v150)');
  assert.ok(!homeSection.includes('home-word-pill'), '알약 버튼은 삭제됐다 (v150)');
  assert.ok(!homeSection.includes('id="homeHeroSub"'),
    '제거된 로컬 부가 정보 자리(#homeHeroSub)는 없다');
  assert.ok(!homeSection.includes('id="homeSecondaryBtn"'),
    '제거된 로컬 보조 슬롯(#homeSecondaryBtn)은 없다');
  assert.match(appJs, /homeHeroSub: function\(\)\{ goHomeHeroSub\(\); \}/,
    'data-action homeHeroSub이 goHomeHeroSub으로 연결된다');

  // 단일 계산 경로: 제2의 결정 함수가 없다.
  assert.ok(!/function homeNextAction\(/.test(homeJs),
    'js/home.js에 homeNextAction 병렬 구현이 없다');
  assert.ok(!/function applyHomeHeroAction\(/.test(homeJs),
    'js/home.js에 applyHomeHeroAction 병렬 구현이 없다');
  assert.ok(!extractFn(plansUi, 'renderHomeHeroPlanBtn').includes('homeNextAction'),
    'renderHomeHeroPlanBtn은 homeNextAction을 쓰지 않는다');
  assert.match(plansUi, /function homeHeroState\(\)\{/,
    '대표 버튼 상태는 homeHeroState() 한곳에서 정한다');
  assert.match(plansUi,
    /const st=homeHeroState\(\);\n  if\(st\.state==='noPlan'\)\{ view\('missa'\); return; \}/,
    'goHomeHeroPlan은 homeHeroState()로 분기한다');
  assert.ok(plansUi.includes("if(st.state==='backlog'){ readBacklog(st.plan.id); return; }"),
    '밀린 분량 상태는 readBacklog로 간다(밀린 분량 첫 장)');
  assert.ok(plansUi.includes("if(st.state==='done'){ view('stats'); return; }"),
    '오늘 모두 끝남 상태의 보조 버튼은 순례 지도로 간다');
  assert.ok(!plansUi.slice(plansUi.indexOf('function homeHeroState(){'),
    plansUi.indexOf('function renderHomeTodayCta(){')).includes('planProgress('),
    '상태 판정은 진도를 다시 계산하지 않는다');

  // 동작: vm으로 네 상태를 실행해 표시와 목적지가 같은 계산에서 나오는지 확인한다.
  function fakeEl() {
    const classes = new Set(['hidden']);
    return {
      textContent: '', innerHTML: '', attrs: {},
      classList: {
        add(c) { classes.add(c); },
        remove(c) { classes.delete(c); },
        contains(c) { return classes.has(c); },
        toggle(c, force) { if (force === undefined) { classes.has(c) ? classes.delete(c) : classes.add(c); } else if (force) classes.add(c); else classes.delete(c); },
      },
      setAttribute(k, v) { this.attrs[k] = v; },
      getAttribute(k) { return this.attrs[k]; },
    };
  }
  const FNS = ['todayPortionPick', 'homeHeroState', 'todayPortionLabel',
    'eraLabelForBook', 'renderHomeTodayCta', 'renderHomeHeroPlanBtn',
    'goHomeHeroPlan', 'goHomeHeroSub'];
  function stateCtx(overrides) {
    const heroBtn = fakeEl();
    const subBtn = fakeEl();
    const ctaEl = { innerHTML: '', textContent: '' };
    const calls = [];
    const ctx = {
      $: (id) => (id === 'homeHeroPlanBtn' ? heroBtn
        : id === 'homeHeroSubBtn' ? subBtn
        : id === 'homeTodayCta' ? ctaEl : null),
      safe: (s) => String(s == null ? '' : s),
      savedPlans: [],
      getActivePlan: () => null,
      todayItemsForPlan: () => [],
      backlogForPlan: () => [],
      planProgress: () => ({ pct: 34 }),
      books: [['창세기'], ['탈출기']],
      CERT_ERAS: [{ id: 'pentateuch', label: '모세오경', range: [0, 4] }],
      unit: () => '장',
      view: (id) => { calls.push(['view', id]); },
      openTodayPortion: () => { calls.push(['openTodayPortion']); },
      readBacklog: (id) => { calls.push(['readBacklog', id]); },
      resumeLastRead: () => { calls.push(['resumeLastRead']); },
      heroBtn, subBtn, ctaEl, calls,
    };
    Object.assign(ctx, overrides || {});
    loadFns(ctx, plansUi, FNS);
    return ctx;
  }

  // 1) 계획 없음 → 대표 "오늘의 말씀 보기", 보조 "순례 만들기".
  {
    const c = stateCtx();
    assert.equal(c.homeHeroState().state, 'noPlan', '계획이 없으면 noPlan 상태다');
    c.renderHomeHeroPlanBtn();
    assert.equal(c.heroBtn.textContent, '오늘의 말씀 보기', '계획이 없으면 대표 버튼은 오늘의 말씀 보기');
    assert.ok(!c.subBtn.classList.contains('hidden'), '계획이 없으면 보조 버튼이 보인다');
    assert.equal(c.subBtn.textContent, '순례 만들기', '계획이 없으면 보조 버튼은 순례 만들기');
    c.goHomeHeroPlan();
    assert.deepEqual(c.calls[c.calls.length - 1], ['view', 'missa'], '대표 버튼은 매일미사로 간다');
    c.goHomeHeroSub();
    assert.deepEqual(c.calls[c.calls.length - 1], ['view', 'plan'], '보조 버튼은 순례 만들기로 간다');
  }

  // 2) 읽을 분량 남음 → "말씀의 길 이어 읽기". 표시되는 첫 장과 열리는 분량이 같다.
  {
    const plan = { id: 'a', name: '전체통독' };
    const c = stateCtx({
      savedPlans: [plan],
      getActivePlan: () => plan,
      todayItemsForPlan: () => [
        { key: '0:1', done: false, book: 0, chapter: 1, label: '창세기 1장' },
        { key: '0:2', done: false, book: 0, chapter: 2, label: '창세기 2장' },
      ],
    });
    const st = c.homeHeroState();
    assert.equal(st.state, 'continue', '안 읽은 오늘 분량이 있으면 continue 상태다');
    assert.equal(st.items[0].key, '0:1', '첫 분량은 창세기 1장이다');
    c.renderHomeHeroPlanBtn();
    assert.ok(!c.heroBtn.classList.contains('hidden'), '진행 중에는 말씀의 길 이어 읽기 대표 버튼을 보인다 (v161)');
    // v150: 알약 삭제 후 보조 버튼은 오늘의 말씀 보기다.
    assert.ok(c.subBtn.classList.contains('hidden'), '진행 중에는 보조 오늘의 말씀 보기를 숨긴다 (v161)');
    c.renderHomeTodayCta();
    assert.ok(c.ctaEl.innerHTML.includes('창세기 1–2장'), '오늘의 순례 블록에 표시되는 첫 분량이 보인다');
    assert.ok(c.ctaEl.innerHTML.includes('전체통독'), '오늘의 순례 블록에 계획 이름이 보인다');
    c.goHomeHeroPlan();
    assert.deepEqual(c.calls[c.calls.length - 1], ['openTodayPortion'],
      '대표 버튼은 표시된 오늘 분량(창세기 1장부터)으로 이어 읽는다');
  }

  // 3) 오늘 완료 + 밀린 분량 있음 → "남은 분량 이어 읽기"(밀린 첫 장).
  {
    const plan = { id: 'a', name: '전체통독' };
    const c = stateCtx({
      savedPlans: [plan],
      getActivePlan: () => plan,
      todayItemsForPlan: () => [
        { key: '0:26', done: true, book: 0, chapter: 26, label: '창세기 26장' },
        { key: '0:27', done: true, book: 0, chapter: 27, label: '창세기 27장' },
      ],
      backlogForPlan: () => [
        { key: '0:1', book: 0, chapter: 1, label: '창세기 1장' },
        { key: '0:2', book: 0, chapter: 2, label: '창세기 2장' },
      ],
    });
    const st = c.homeHeroState();
    assert.equal(st.state, 'backlog', '오늘 완료 + 밀림이 있으면 backlog 상태다');
    c.renderHomeHeroPlanBtn();
    assert.ok(!c.heroBtn.classList.contains('hidden'), '밀림이 있어도 말씀의 길 이어 읽기 대표 버튼을 보인다 (v161)');
    c.renderHomeTodayCta();
    assert.ok(c.ctaEl.innerHTML.includes('오늘 분량 완료'), '오늘 분량 완료 상태가 보인다');
    assert.ok(c.ctaEl.innerHTML.includes('창세기 1–2장'), '밀린 분량 첫 장이 보인다');
    c.goHomeHeroPlan();
    assert.deepEqual(c.calls[c.calls.length - 1], ['readBacklog', 'a'],
      '대표 버튼은 표시된 밀린 분량 첫 장으로 간다');
  }

  // 4) 오늘 모두 완료 → "오늘의 말씀 보기", 보조 "순례 지도 보기".
  {
    const plan = { id: 'a', name: '전체통독' };
    const c = stateCtx({
      savedPlans: [plan],
      getActivePlan: () => plan,
      todayItemsForPlan: () => [
        { key: '0:26', done: true, book: 0, chapter: 26, label: '창세기 26장' },
      ],
      backlogForPlan: () => [],
    });
    assert.equal(c.homeHeroState().state, 'done', '오늘 분량을 다 읽고 밀림이 없으면 done 상태다');
    c.renderHomeHeroPlanBtn();
    assert.equal(c.heroBtn.textContent, '오늘의 말씀 보기', '오늘 모두 완료면 대표 버튼은 오늘의 말씀 보기');
    assert.ok(!c.subBtn.classList.contains('hidden'), '오늘 모두 완료면 보조 버튼이 보인다');
    assert.equal(c.subBtn.textContent, '순례 지도 보기', '오늘 모두 완료면 보조 버튼은 순례 지도 보기');
    c.goHomeHeroSub();
    assert.deepEqual(c.calls[c.calls.length - 1], ['view', 'stats'], '보조 버튼은 순례 지도(통계)로 간다');
  }
}

/* ================= Step 3 — 이어 읽기 본문 우선 ================= */
{
  // 진입 구분: 명시값 우선, 없으면 planId 유무로 가른다.
  const ctx = {};
  loadFns(ctx, navigationJs, ['readEntryMode']);
  assert.equal(ctx.readEntryMode('p1', undefined), 'continue', 'planId가 있으면 이어 읽기 진입이다');
  assert.equal(ctx.readEntryMode(undefined, undefined), 'direct', 'planId가 없으면 직접 장 탐색이다');
  assert.equal(ctx.readEntryMode('', undefined), 'direct', '빈 planId는 직접 장 탐색이다');
  assert.equal(ctx.readEntryMode(undefined, 'continue'), 'continue', '명시한 continue를 쓴다');
  assert.equal(ctx.readEntryMode('p1', 'direct'), 'direct', '명시한 direct가 planId보다 우선한다');
  // v170: planId가 없어도 저장된 계획이 있으면 본문 우선(continue)이다.
  assert.equal(ctx.readEntryMode(undefined, undefined, true), 'continue', '계획이 있으면 본문 우선이다 (v170)');
  assert.equal(ctx.readEntryMode(undefined, undefined, false), 'direct', '계획이 없으면 직접 장 탐색이다 (v170)');
  assert.equal(ctx.readEntryMode(undefined, 'direct', true), 'direct', '명시한 direct는 계획이 있어도 우선한다 (v170)');

  // 초기 화면: continue면 본문만, direct면 책·장 선택까지.
  function entryCtx() {
    const mk = () => {
      const classes = new Set();
      return {
        classList: {
          add: (c) => classes.add(c),
          remove: (c) => classes.delete(c),
          toggle: (c, f) => { if (f) classes.add(c); else classes.delete(c); },
          contains: (c) => classes.has(c),
        },
        classes,
      };
    };
    const planBar = mk(), selectCard = mk(), changeBtn = mk();
    changeBtn.classes.add('hidden');
    return {
      planBar, selectCard, changeBtn,
      $: (id) => ({ readPlanBar: planBar, readSelectCard: selectCard, btnChangeBook: changeBtn }[id] || null),
    };
  }
  {
    const ctx2 = entryCtx();
    loadFns(ctx2, navigationJs, ['applyReadEntry', 'isPlanCardExpanded', 'updatePlanToggleLabel']);
    ctx2.applyReadEntry('continue');
    assert.equal(ctx2.planBar.classes.has('hidden'), true, '이어 읽기에서는 계획 카드를 처음에 숨긴다');
    assert.equal(ctx2.selectCard.classes.has('hidden'), true, '이어 읽기에서는 책·장 선택을 처음에 숨긴다');
    assert.equal(ctx2.changeBtn.classes.has('hidden'), false, '이어 읽기에서는 책·장 변경 버튼을 보인다');
    ctx2.applyReadEntry('direct');
    assert.equal(ctx2.planBar.classes.has('hidden'), false, '책·장 변경을 누르면 계획 카드가 보인다');
    assert.equal(ctx2.selectCard.classes.has('hidden'), false, '책·장 변경을 누르면 책·장 선택이 보인다');
    assert.equal(ctx2.changeBtn.classes.has('hidden'), false, '계획 보기 버튼은 닫은 뒤 다시 열 수 있게 항상 보인다 (v151)');
  }
  {
    const ctx3 = entryCtx();
    loadFns(ctx3, navigationJs, ['applyReadEntry', 'isPlanCardExpanded', 'updatePlanToggleLabel']);
    ctx3.applyReadEntry('direct');
    assert.equal(ctx3.planBar.classes.has('hidden'), false, '직접 장 탐색에서는 계획 카드가 처음부터 보인다');
    assert.equal(ctx3.selectCard.classes.has('hidden'), false, '직접 장 탐색에서는 책·장 선택이 처음부터 보인다');
    assert.equal(ctx3.changeBtn.classes.has('hidden'), false, '직접 장 탐색에서도 계획 보기 버튼은 보인다 (v151)');
  }

  // view('read')가 진입 구분을 적용한다. 새 URL 체계·전역 플래그를 만들지 않는다.
  const viewFn = extractFn(navigationJs, 'view');
  assert.ok(viewFn.includes('applyReadEntry(readEntryMode(planId, entry, hasSavedPlan()))'), 'view(read)가 진입 구분을 적용한다 (v170: 계획 유무 포함)');
  assert.ok(!extractFn(navigationJs, 'applyReadEntry').match(/history|location/), '진입 구분에 URL·히스토리를 쓰지 않는다');

  // 특정 장으로 들어가는 호출은 본문 우선이다.
  const openReadingFn = extractFn(read('js/reader.js'), 'openReading');
  assert.ok(openReadingFn.includes("view('read',planId||'', entry || 'continue')"), 'openReading은 기본적으로 본문 우선이다');
  assert.ok(statsJs.includes("view('read', planId||undefined, 'continue')"), '순례 지도에서 책을 열면 본문 우선이다');

  // 정적 구조: 책·장 변경 버튼이 읽기 화면에 있다. 이전·다음·완료 버튼은 그대로 둔다.
  const readSection = html.slice(html.indexOf('<section id="read"'),
    html.indexOf('</section>', html.indexOf('<section id="read"')));
  assert.ok(readSection.includes('id="btnChangeBook"'), '책·장 변경 버튼이 있다');
  assert.ok(readSection.includes('>계획 보기</button>'), '계획 보기 버튼 문구 (v151)');
  assert.ok(!readSection.includes('id="btnClosePlanCard"'), '계획 카드 안 닫기 버튼은 삭제됐다 (v170: 상단 토글이 대신한다)');
  assert.ok(readSection.includes('id="btnEditPlan" data-action="editSavedPlan"'), '계획 카드 오른쪽 위 수정 버튼이 있다 (v151)');
  assert.ok(readSection.includes('id="readPlanBar"'), '계획 카드가 있다');
  assert.ok(readSection.includes('id="readSelectCard"'), '책·장 선택 카드가 있다');
  assert.ok(readSection.includes('id="bibleText"'), '본문 영역이 있다');
  assert.ok(readSection.includes('id="btnPrevCh"'), '이전 장 버튼이 그대로 있다');
  assert.ok(readSection.includes('id="btnNextCh"'), '다음 장 버튼이 그대로 있다');
  assert.ok(readSection.includes('id="btnMarkCh"'), '이 장 완료 버튼이 그대로 있다');
}

/* ================= Step 2 — Chart.js 지연 로딩 ================= */
(async () => {
  // 1) 초기 HTML은 Chart.js를 요청하지 않는다.
  assert.ok(!/<script[^>]*chart/i.test(html), 'index.html에 Chart.js script 태그가 없다');
  assert.ok(!html.includes('chart.umd.min.js'), 'index.html에 Chart.js 파일 참조가 없다');

  // 2) 서비스 워커 설치 시 Chart.js를 선요청하지 않는다. SHELL 목록에도 없다.
  const installStart = sw.indexOf("addEventListener('install'");
  const activateStart = sw.indexOf("addEventListener('activate'");
  const installBody = sw.slice(installStart, activateStart);
  assert.ok(!installBody.includes('CHART_URL'), 'sw 설치 시 Chart.js를 가져오지 않는다');
  assert.ok(!installBody.includes('cache.put'), 'sw 설치 시 Chart.js를 캐시에 넣지 않는다');
  const shellBlock = sw.slice(sw.indexOf('const SHELL = ['), sw.indexOf('];', sw.indexOf('const SHELL = [')));
  assert.ok(!shellBlock.includes('chart'), 'SHELL 목록에 Chart.js가 없다');

  // 3) 로더: 단일 Promise 재사용, 중복 삽입 방지, 실패 후 재시도 가능.
  function chartCtx() {
    const created = [];
    const appended = [];
    const errorBox = elStub();
    // 오류 상자는 hidden 클래스로 가려져 있다가 remove('hidden')으로 보인다.
    const hiddenClasses = new Set(['hidden']);
    errorBox.classList = {
      add: (c) => hiddenClasses.add(c),
      remove: (c) => hiddenClasses.delete(c),
      toggle: (c) => (hiddenClasses.has(c) ? hiddenClasses.delete(c) : hiddenClasses.add(c)),
      contains: (c) => hiddenClasses.has(c),
    };
    const errorText = elStub();
    const retryBtn = elStub();
    let retryHandler = null;
    retryBtn.addEventListener = (ev, fn) => { retryHandler = fn; };
    const ctx = {
      CHART_URL: '/js/vendor/chart.umd.min.js',
      chartLoadPromise: null,
      chartScriptInserted: false,
      window: {},
      document: {
        createElement: () => {
          const s = { src: '', attrs: {}, onload: null, onerror: null, setAttribute(k, v) { this.attrs[k] = v; } };
          created.push(s);
          return s;
        },
        head: { appendChild: (s) => appended.push(s) },
      },
      $: (id) => ({ chartLoadError: errorBox, chartLoadErrorText: errorText, chartRetryBtn: retryBtn }[id] || null),
      updateCharts: () => { ctx.chartUpdated = (ctx.chartUpdated || 0) + 1; },
      chartUpdated: 0,
      created,
      appended,
      errorBox,
      errorText,
      retryBtn,
      clickRetry: () => retryHandler && retryHandler(),
    };
    return ctx;
  }

  // 3a) 빠른 연속 진입·재진입: 같은 Promise, 스크립트 1개.
  {
    const ctx = chartCtx();
    loadFns(ctx, statsJs, ['loadChartJs', 'showChartLoadError', 'hideChartLoadError', 'bindChartRetry']);
    const p1 = ctx.loadChartJs();
    const p2 = ctx.loadChartJs();
    assert.equal(p1, p2, '진행 중 로딩은 같은 Promise를 재사용한다');
    assert.equal(ctx.created.length, 1, '스크립트 태그는 한 번만 삽입한다');
    assert.equal(ctx.appended.length, 1, '스크립트 태그는 한 번만 붙인다');
    assert.equal(ctx.created[0].src, '/js/vendor/chart.umd.min.js', '기존 로컬 벤더 파일을 그대로 쓴다');
    assert.ok(!extractFn(statsJs, 'loadChartJs').match(/cdn|integrity/i), '새 CDN이나 integrity를 도입하지 않는다');
    ctx.window.Chart = { fake: true };
    ctx.Chart = ctx.window.Chart;
    ctx.created[0].onload();
    assert.equal(await p1, ctx.window.Chart, '로딩이 끝나면 Chart를 돌려준다');
    const p3 = ctx.loadChartJs();
    assert.equal(await p3, ctx.window.Chart, '이미 로딩됐으면 즉시 돌려준다');
    assert.equal(ctx.created.length, 1, '재진입해도 스크립트를 다시 삽입하지 않는다');
  }

  // 3b) 실패하면 오류 안내만 뜨고(숫자 요약은 건드리지 않는다), 재시도가 된다.
  {
    const ctx = chartCtx();
    loadFns(ctx, statsJs, ['loadChartJs', 'showChartLoadError', 'hideChartLoadError', 'bindChartRetry']);
    const p1 = ctx.loadChartJs();
    ctx.created[0].onerror();
    await assert.rejects(p1, '로딩 실패는 reject된다');
    assert.equal(ctx.errorBox.classList.contains('hidden'), false, '실패하면 오류 상자가 표시된다');
    assert.equal(ctx.errorText.textContent.includes('차트를 불러오지 못했습니다'), true, '오류 안내 문구가 들어간다');
    const p2 = ctx.loadChartJs();
    assert.notEqual(p2, p1, '실패 뒤에는 새 Promise로 재시도한다');
    assert.equal(ctx.created.length, 2, '재시도하면 스크립트를 새로 삽입한다');
    ctx.window.Chart = { fake: true };
    ctx.Chart = ctx.window.Chart;
    ctx.created[1].onload();
    assert.equal(await p2, ctx.window.Chart, '재시도 로딩이 끝나면 Chart를 돌려준다');
  }

  // 3c) 재시도 버튼: 오류를 지우고 다시 로딩해 차트를 그린다.
  {
    const ctx = chartCtx();
    loadFns(ctx, statsJs, ['loadChartJs', 'showChartLoadError', 'hideChartLoadError', 'bindChartRetry']);
    ctx.bindChartRetry();
    const p = ctx.loadChartJs();
    ctx.created[0].onerror();
    await assert.rejects(p, '실패는 reject된다');
    ctx.clickRetry();
    // 재시도 로딩이 스크립트를 새로 삽입한 뒤에야 Chart가 정의된다.
    ctx.window.Chart = { fake: true };
    ctx.Chart = ctx.window.Chart;
    ctx.created[1].onload();
    // retry의 then이 돌면 updateCharts가 불린다(마이크로태스크를 비운다).
    await Promise.resolve();
    await Promise.resolve();
    assert.equal(ctx.chartUpdated, 1, '재시도 성공 뒤 차트를 다시 그린다');
  }

  // 4) stats()는 숫자 요약을 먼저 그리고 차트를 나중에 부른다.
  // 오프라인이면 차트 요청을 하지 않고 안내만 띄운다.
  {
    const statsFn = extractFn(statsJs, 'stats');
    assert.ok(statsFn.indexOf('renderStatsNumbers();') < statsFn.indexOf('loadChartJs()'),
      'stats()는 숫자 요약을 먼저 그리고 차트 로더를 나중에 부른다');
    assert.ok(statsFn.includes('navigator.onLine === false'),
      'stats()는 오프라인이면 차트 요청을 하지 않는다');
    assert.ok(statsFn.includes('오프라인입니다'), '오프라인 안내 문구가 있다');
    assert.ok(!statsFn.includes('updateCharts();') || statsFn.indexOf('renderStatsNumbers();') < statsFn.indexOf('updateCharts();'),
      '차트 갱신은 숫자 요약 뒤에 온다');
    assert.ok(statsFn.includes('renderPlanItemProgress();') && statsFn.indexOf('renderPlanItemProgress();') < statsFn.indexOf('renderWeeklySummary();'),
      '계획 진도 → 주간 요약 순서는 그대로 둔다');
  }

  console.log('logos-home-stats-read tests: OK (Step 1: 4-state home action; Step 2: lazy Chart.js loader, 0 initial requests, retry; Step 3: passage-first entry)');
})().catch((e) => { console.error(e); process.exit(1); });
