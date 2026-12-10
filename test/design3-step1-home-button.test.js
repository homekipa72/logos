'use strict';
// 설계 3 단계 1 — 홈 상태별 대표 버튼.
// 대표 버튼 하나가 계획 상태에 따라 다음 행동을 표시한다.
// - 계획 없음 → "오늘의 말씀 보기"(보조 "순례 만들기")
// - 읽을 분량이 남음 → "말씀의 길 이어 읽기"(계획 이름 + 실제로 열릴 첫 장 표시)
// - 오늘 분량 완료 + 밀린 분량 있음 → "남은 분량 이어 읽기"(오늘 완료 상태와 남은 분량 설명)
// - 오늘 읽을 분량이 모두 끝남 → "오늘의 말씀 보기"(보조 "순례 지도 보기")
// 표시와 이동은 homeHeroState() 한곳의 판정을 공유한다. 새 전역 상태나 중복
// 진도 계산은 만들지 않는다. E2E 동작은 test/ui-smoke.spec.js에서 CI가 확인한다.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const css = require('./css-all').readCss();
const plansUi = read('js/plans-ui.js');
const homeJs = read('js/home.js');
const appJs = read('js/app.js');
const sw = read('sw.js');

const homeSection = html.slice(html.indexOf('<section id="home">'), html.indexOf('</section>', html.indexOf('<section id="home">')));

function extractFn(src, name) {
  const start = src.indexOf('function ' + name + '(');
  assert.ok(start >= 0, name + ' 함수를 찾을 수 있어야 한다');
  const next = src.indexOf('\nfunction ', start + 1);
  return src.slice(start, next === -1 ? undefined : next);
}

// --- 1) 정적 구조: 대표 버튼 + 상태별 보조 버튼 + 액션 연결 ---
assert.match(homeSection, /<button type="button" class="home-word-main" id="homeHeroPlanBtn" data-action="homeHeroPlan">순례 만들기<\/button>/, '대표 버튼은 큰 금색 버튼 하나(기본 문구 순례 만들기)');
assert.match(homeSection, /<button type="button" class="alt home-hero-sub-btn hidden" id="homeHeroSubBtn" data-action="homeHeroSub">순례 만들기<\/button>/, '상태별 보조 버튼이 대표 버튼 아래에 있다(기본 숨김)');
assert.ok(css.includes('.home-hero-sub-btn{'), '보조 버튼 CSS가 있다');
assert.match(appJs, /homeHeroSub: function\(\)\{ goHomeHeroSub\(\); \}/, 'data-action homeHeroSub이 goHomeHeroSub으로 연결된다');
assert.match(plansUi, /function homeHeroState\(\)\{/, 'homeHeroState()가 있다');
assert.match(plansUi, /function goHomeHeroSub\(\)\{/, 'goHomeHeroSub()가 있다');
assert.ok(homeJs.includes('renderHomeHeroPlanBtn()'), 'dashboard()가 대표 버튼 문구를 갱신한다');

// --- 2) 상태 판정과 이동은 같은 계산을 쓴다 ---
assert.match(plansUi, /const st=homeHeroState\(\);\n  if\(st\.state==='noPlan'\)\{ view\('missa'\); return; \}/, 'goHomeHeroPlan은 homeHeroState()로 분기한다');
assert.ok(!plansUi.slice(plansUi.indexOf('function homeHeroState(){'), plansUi.indexOf('function renderHomeTodayCta(){')).includes('planProgress('), '상태 판정은 진도를 다시 계산하지 않는다(todayPortionPick·backlogForPlan만 쓴다)');
assert.ok(plansUi.includes("if(st.state==='backlog'){ readBacklog(st.plan.id); return; }"), '밀린 분량 상태는 readBacklog로 간다(밀린 분량 첫 장)');
assert.ok(plansUi.includes("if(st.state==='done'){ view('stats'); return; }"), '오늘 모두 끝남 상태의 보조 버튼은 순례 지도로 간다');

// --- 3) 오늘의 순례 블록: 계획 이름과 밀린 분량 설명 ---
{
  const ctaStart = plansUi.indexOf('function renderHomeTodayCta(){');
  const ctaEnd = plansUi.indexOf('\nfunction ', ctaStart + 1);
  const ctaBody = plansUi.slice(ctaStart, ctaEnd);
  assert.ok(ctaBody.includes("safe(pick.name)+(era?' · '+safe(era):'')"), '오늘 분량이 남으면 계획 이름을 함께 보인다');
  assert.ok(ctaBody.includes('backlogForPlan(pick)'), '오늘 분량이 없을 때 밀린 분량을 확인한다');
  assert.ok(ctaBody.includes("밀린 분량 '+backlog.length+'개'"), '밀린 분량이 있으면 개수를 보인다');
  assert.ok(ctaBody.includes('todayPortionLabel(backlog)'), '밀린 분량 첫 장을 표시한다');
}

// --- 4) 캐시 버전과 테스트 연결 ---
assert.match(sw, /CACHE_VERSION = 'v160-phone-fixes'/, 'CACHE_VERSION은 v160-phone-fixes');
assert.ok(read('scripts/run-tests.js').includes('test/design3-step1-home-button.test.js'), '신규 테스트를 npm test 실행기 목록에 연결한다');

// --- 5) 동작 테스트: 네 상태 (vm으로 함수만 실행) ---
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
function loadFns(ctx, names) {
  vm.createContext(ctx);
  for (const name of names) vm.runInContext(extractFn(plansUi, name), ctx);
}
function baseCtx(overrides) {
  const heroBtn = fakeEl();
  const subBtn = fakeEl();
  const ctaEl = { innerHTML: '', textContent: '' };
  const calls = [];
  const ctx = {
    $: (id) => (id === 'homeHeroPlanBtn' ? heroBtn : id === 'homeHeroSubBtn' ? subBtn : id === 'homeTodayCta' ? ctaEl : null),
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
  return Object.assign(ctx, overrides || {});
}
const FNS = ['todayPortionPick', 'homeHeroState', 'todayPortionLabel', 'eraLabelForBook', 'renderHomeTodayCta', 'renderHomeHeroPlanBtn', 'goHomeHeroPlan', 'goHomeHeroSub'];

function runState(name, setup) {
  const ctx = baseCtx(setup.ctx || {});
  loadFns(ctx, FNS);
  const out = setup.run(ctx);
  return { ctx, out };
}

// 5-1) 계획 없음 → 대표 "오늘의 말씀 보기", 보조 "순례 만들기"
{
  const { ctx } = runState('noPlan', {
    run(c) {
      assert.equal(c.homeHeroState().state, 'noPlan', '계획이 없으면 noPlan 상태다');
      c.renderHomeHeroPlanBtn();
      assert.equal(c.heroBtn.textContent, '오늘의 말씀 보기', '계획이 없으면 대표 버튼은 오늘의 말씀 보기');
      assert.ok(!c.subBtn.classList.contains('hidden'), '계획이 없으면 보조 버튼이 보인다');
      assert.equal(c.subBtn.textContent, '순례 만들기', '계획이 없으면 보조 버튼은 순례 만들기');
      c.goHomeHeroPlan();
      assert.deepEqual(c.calls[c.calls.length - 1], ['view', 'missa'], '대표 버튼은 매일미사로 간다');
      c.goHomeHeroSub();
      assert.deepEqual(c.calls[c.calls.length - 1], ['view', 'plan'], '보조 버튼은 순례 만들기로 간다');
      c.renderHomeTodayCta();
      assert.ok(c.ctaEl.innerHTML.includes('진행 중인 순례가 없습니다'), '계획이 없으면 오늘의 순례 블록에 없다고 보인다');
    },
  });
}

// 5-2) 읽을 분량 남음 → 대표 "말씀의 길 이어 읽기", 계획 이름 + 첫 장 표시
{
  const plan = { id: 'a', name: '전체통독' };
  const { ctx } = runState('continue', {
    ctx: {
      savedPlans: [plan],
      getActivePlan: () => plan,
      todayItemsForPlan: () => [
        { key: '0:1', done: false, book: 0, chapter: 1, label: '창세기 1장' },
        { key: '0:2', done: false, book: 0, chapter: 2, label: '창세기 2장' },
      ],
    },
    run(c) {
      const st = c.homeHeroState();
      assert.equal(st.state, 'continue', '안 읽은 오늘 분량이 있으면 continue 상태다');
      assert.equal(st.items[0].key, '0:1', '첫 분량은 창세기 1장이다');
      c.renderHomeHeroPlanBtn();
      assert.ok(c.heroBtn.classList.contains('hidden'), '읽을 분량이 남아도 이어 읽기 대표 버튼은 숨긴다 (v160)');
      // v150: 알약 삭제 후 이어 읽기 상태의 보조 버튼은 오늘의 말씀 보기다.
      assert.ok(!c.subBtn.classList.contains('hidden'), '읽을 분량이 남으면 보조 버튼이 보인다 (v150)');
      assert.equal(c.subBtn.textContent, '오늘의 말씀 보기', '보조 버튼은 오늘의 말씀 보기다 (v150)');
      c.goHomeHeroPlan();
      assert.deepEqual(c.calls[c.calls.length - 1], ['openTodayPortion'], '대표 버튼은 오늘 분량으로 이어 읽는다');
      c.renderHomeTodayCta();
      assert.ok(c.ctaEl.innerHTML.includes('창세기 1–2장'), '오늘의 순례 블록에 첫 분량(범위)이 보인다');
      assert.ok(c.ctaEl.innerHTML.includes('전체통독'), '오늘의 순례 블록에 계획 이름이 보인다');
    },
  });
}

// 5-3) 오늘 분량 완료 + 밀린 분량 있음 → 대표 "남은 분량 이어 읽기"
{
  const plan = { id: 'a', name: '전체통독' };
  const { ctx } = runState('backlog', {
    ctx: {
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
    },
    run(c) {
      const st = c.homeHeroState();
      assert.equal(st.state, 'backlog', '오늘 분량 완료 + 밀림이 있으면 backlog 상태다');
      assert.equal(st.todayDone, true, '오늘 분량 완료가 구분된다');
      assert.equal(st.backlog.length, 2, '밀린 분량 2개다');
      c.renderHomeHeroPlanBtn();
      assert.ok(c.heroBtn.classList.contains('hidden'), '밀림이 있어도 이어 읽기 대표 버튼은 숨긴다 (v160)');
      // v150: 밀림 상태의 보조 버튼도 오늘의 말씀 보기다.
      assert.ok(!c.subBtn.classList.contains('hidden'), '밀린 분량이 있어도 보조 버튼이 보인다 (v150)');
      assert.equal(c.subBtn.textContent, '오늘의 말씀 보기', '보조 버튼은 오늘의 말씀 보기다 (v150)');
      c.goHomeHeroPlan();
      assert.deepEqual(c.calls[c.calls.length - 1], ['readBacklog', 'a'], '대표 버튼은 밀린 분량 첫 장으로 간다');
      c.renderHomeTodayCta();
      assert.ok(c.ctaEl.innerHTML.includes('오늘 분량 완료'), '오늘 분량 완료 상태가 보인다');
      assert.ok(c.ctaEl.innerHTML.includes('밀린 분량 2개'), '밀린 분량 개수가 보인다');
      assert.ok(c.ctaEl.innerHTML.includes('창세기 1–2장'), '밀린 분량 첫 장이 보인다');
    },
  });
}

// 5-3b) 오늘 배정 없음 + 밀린 분량 있음 → 역시 backlog 상태
{
  const plan = { id: 'a', name: '전체통독' };
  const { ctx } = runState('backlog-noassign', {
    ctx: {
      savedPlans: [plan],
      getActivePlan: () => plan,
      todayItemsForPlan: () => [],
      backlogForPlan: () => [{ key: '0:5', book: 0, chapter: 5, label: '창세기 5장' }],
    },
    run(c) {
      const st = c.homeHeroState();
      assert.equal(st.state, 'backlog', '오늘 배정이 없어도 밀림이 있으면 backlog 상태다');
      assert.equal(st.todayDone, false, '오늘 배정 없음은 완료와 다르다');
      c.renderHomeTodayCta();
      assert.ok(c.ctaEl.innerHTML.includes('오늘 배정 없음'), '오늘 배정 없음이 보인다');
      assert.ok(c.ctaEl.innerHTML.includes('밀린 분량 1개'), '밀린 분량 개수가 보인다');
    },
  });
}

// 5-4) 오늘 읽을 분량 모두 끝남 → 대표 "오늘의 말씀 보기", 보조 "순례 지도 보기"
{
  const plan = { id: 'a', name: '전체통독' };
  const { ctx } = runState('done', {
    ctx: {
      savedPlans: [plan],
      getActivePlan: () => plan,
      todayItemsForPlan: () => [{ key: '0:1', done: true, book: 0, chapter: 1, label: '창세기 1장' }],
      backlogForPlan: () => [],
    },
    run(c) {
      assert.equal(c.homeHeroState().state, 'done', '오늘 분량 완료 + 밀림 없음이면 done 상태다');
      c.renderHomeHeroPlanBtn();
      assert.equal(c.heroBtn.textContent, '오늘의 말씀 보기', '오늘 모두 끝남이면 대표 버튼은 오늘의 말씀 보기');
      assert.ok(!c.subBtn.classList.contains('hidden'), '오늘 모두 끝남이면 보조 버튼이 보인다');
      assert.equal(c.subBtn.textContent, '순례 지도 보기', '오늘 모두 끝남이면 보조 버튼은 순례 지도 보기');
      c.goHomeHeroPlan();
      assert.deepEqual(c.calls[c.calls.length - 1], ['view', 'missa'], '대표 버튼은 매일미사로 간다');
      c.goHomeHeroSub();
      assert.deepEqual(c.calls[c.calls.length - 1], ['view', 'stats'], '보조 버튼은 순례 지도로 간다');
      c.renderHomeTodayCta();
      assert.ok(c.ctaEl.innerHTML.includes('오늘 분량 완료'), '오늘 분량 완료 상태가 보인다');
      assert.ok(!c.ctaEl.innerHTML.includes('밀린 분량'), '밀린 분량이 없으면 밀린 분량 문구가 없다');
    },
  });
}

// 5-5) 화면에 표시된 첫 장과 클릭 뒤 열린 장이 같다 (실제 openTodayPortion·openPlanReading 경유)
{
  const plan = { id: 'a', name: '전체통독' };
  const opened = {};
  const ctx = baseCtx({
    savedPlans: [plan],
    getActivePlan: () => plan,
    todayItemsForPlan: () => [
      { key: '0:1', done: false, book: 0, chapter: 1, label: '창세기 1장' },
      { key: '0:2', done: false, book: 0, chapter: 2, label: '창세기 2장' },
    ],
    lastReadByPlan: {},
    selectedBook: 0,
    selectedChapter: 0,
    setActivePlan: (id) => { opened.planId = id; },
    refreshReadBookSelect: () => {},
    refreshReadChapterSelect: (ch) => { opened.chapter = ch; },
    rememberLastRead: () => {},
    loadChapter: () => {},
    renderReadPlanPreview: () => {},
  });
  delete ctx.openTodayPortion;
  loadFns(ctx, [...FNS, 'openTodayPortion', 'openPlanReading']);
  ctx.renderHomeTodayCta();
  assert.ok(ctx.ctaEl.innerHTML.includes('창세기 1–2장'), '표시된 첫 분량은 창세기 1–2장이다');
  ctx.goHomeHeroPlan();
  assert.equal(opened.planId, 'a', '열린 계획이 표시된 계획이다');
  assert.equal(opened.chapter, 1, '클릭 뒤 열린 장은 표시된 첫 장(창세기 1장)과 같다');
}

console.log('design3-step1-home-button tests: OK (4 hero states, plan name + backlog display, displayed chapter equals opened chapter)');
