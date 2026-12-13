'use strict';
// 말씀의 길 UI 변경 2단계b(홈 버튼 단일화) + 설계 3 단계 1(홈 상태별 대표 버튼).
// 홈 히어로 하단의 버튼 자리를 하나로 통일한다. 큰 금색 "오늘의 말씀 보기" 버튼은
// 알약형과 중복이라 없애고, 남은 대표 버튼 하나가 계획 상태에 따라 다음 행동을 표시한다.
// 설계 3 단계 1: 계획 없음 → "오늘의 말씀 보기"(보조 "순례 만들기"), 읽을 분량 남음 →
// "말씀의 길 이어 읽기", 오늘 완료 + 밀림 있음 → "남은 분량 이어 읽기",
// 오늘 모두 끝남 → "오늘의 말씀 보기"(보조 "순례 지도 보기"). 걷기는 위에 나온
// "오늘의 순례" 분량과 같은 계획·분량으로 이어진다. 오늘 분량이 없으면 이어읽기로 간다.
// 9단계: 홈 오늘의 말씀 알약 버튼을 다시 보인다. E2E 동작은 test/ui-smoke.spec.js에서 CI가 확인한다.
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
const pkg = read('package.json');

const homeSection = html.slice(html.indexOf('<section id="home">'), html.indexOf('</section>', html.indexOf('<section id="home">')));

// --- 1) 홈 히어로 하단 버튼은 하나뿐 — 9단계: 오늘의 말씀 보기 알약은 홈에 다시 보인다 ---
assert.match(homeSection, /<button type="button" class="home-word-main" id="homeHeroPlanBtn" data-action="homeHeroPlan">순례 만들기<\/button>/, '히어로 하단 버튼 하나(큰 금색, 기본 문구 순례 만들기)');
// v150: 알약 버튼 삭제. 오늘의 말씀 진입은 대표·보조 버튼이 맡는다.
assert.equal((homeSection.match(/오늘의 말씀 보기<\/button>/g) || []).length, 0, '홈 정적 HTML에 오늘의 말씀 보기 버튼은 없다 (v150)');
assert.ok(!homeSection.includes('home-word-pill'), '알약형 오늘의 말씀 보기 버튼은 삭제됐다 (v150)');
assert.ok(!css.includes('.home-word-pill{'), '오늘의 말씀 알약 버튼 CSS도 삭제됐다 (v150)');
assert.match(homeSection, /<button type="button" class="alt home-guide-btn" data-action="view" data-arg="guide">말씀의 길 안내<\/button>/, '사용방법 안내 버튼은 히어로 하단 주 버튼 아래에 둔다');
assert.match(homeSection, /<button type="button" class="alt home-hero-sub-btn hidden" id="homeHeroSubBtn" data-action="homeHeroSub">순례 만들기<\/button>/, '상태별 보조 버튼이 있다(기본 숨김, 기본 문구 순례 만들기)');
assert.ok(css.includes('.home-hero-sub-btn{'), '상태별 보조 버튼 CSS가 있다');
assert.ok(!homeSection.includes('home-plan-create-btn'), '옛 순례 만들기 버튼은 없어져야 한다');
assert.ok(!css.includes('.home-plan-create-btn'), '쓰지 않는 순례 만들기 버튼 CSS도 지운다');
assert.ok(!homeSection.includes('data-action="view" data-arg="plan"'), '히어로 하단 버튼은 view/plan이 아니라 homeHeroPlan 액션을 쓴다');

// --- 2) 분량 고르기는 한곳에 — 홈에 보이는 분량과 걷기 버튼이 같은 기준을 쓴다 ---
assert.match(plansUi, /function todayPortionPick\(\)\{/, '오늘의 순례 분량 고르기(todayPortionPick)가 한곳에 있다');
const ctaStart = plansUi.indexOf('function renderHomeTodayCta(){');
const ctaEnd = plansUi.indexOf('\nfunction ', ctaStart + 1);
const ctaBody = plansUi.slice(ctaStart, ctaEnd);
assert.ok(ctaBody.includes('todayPortionPick()'), '오늘의 순례 블록이 todayPortionPick를 쓴다');
assert.ok(!ctaBody.includes('openPlanReading'), '오늘의 순례 블록에는 읽기 바로가기 버튼이 없다');

// --- 3) 걷기는 오늘 분량으로, 오늘 분량이 없으면 이어읽기로 ---
assert.match(plansUi, /mode==='todayPortion'/, "openPlanReading에 'todayPortion' 분기가 있다");
assert.match(plansUi, /todayItemsForPlan\(p\)\.filter\(x=>!x\.done\)/, '오늘 분량은 아직 안 읽은 오늘 배정만 본다');
const portionStart = plansUi.indexOf("} else if(mode==='todayPortion'){");
const portionEnd = plansUi.indexOf('\n  } else {', portionStart);
const portionBody = plansUi.slice(portionStart, portionEnd);
assert.ok(portionBody.includes('lastReadByPlan[planId]'), '오늘 분량이 없으면 마지막 읽은 곳으로 간다');
assert.ok(portionBody.includes('startItemsForPlan(p)'), '마지막 읽은 곳도 없으면 시작 분량으로 간다');
const todayPortionStart = plansUi.indexOf('function openTodayPortion(){');
const todayPortionEnd = plansUi.indexOf('\nfunction ', todayPortionStart + 1);
const todayPortionBody = plansUi.slice(todayPortionStart, todayPortionEnd);
assert.ok(todayPortionBody.includes('todayPortionPick()'), 'openTodayPortion이 todayPortionPick를 쓴다');
assert.ok(todayPortionBody.includes('resumeLastRead()'), '오늘 분량이 없으면 이어읽기(resumeLastRead)로 간다');
assert.ok(!todayPortionBody.includes("openPlanReading(p.id,'today')"), '걷기는 밀린 분량부터 가는 today 모드를 쓰지 않는다');

// --- 4) 버튼 문구 전환과 액션 연결 (설계 3 단계 1: 네 상태) ---
assert.match(plansUi, /function homeHeroState\(\)\{/, '대표 버튼 상태는 homeHeroState() 한곳에서 정한다');
assert.match(plansUi, /function renderHomeHeroPlanBtn\(\)\{/, '히어로 버튼 문구 렌더가 있다');
assert.match(plansUi, /noPlan:\['오늘의 말씀 보기'/, '계획이 없으면 대표 버튼은 오늘의 말씀 보기');
assert.match(plansUi, /continue:\['말씀의 길 이어 읽기'/, '읽을 분량이 남으면 대표 버튼은 말씀의 길 이어 읽기');
assert.match(plansUi, /backlog:\['말씀의 길 이어 읽기'/, '오늘 완료 + 밀림이 있어도 대표 버튼은 말씀의 길 이어 읽기 (v161)');
assert.match(plansUi, /done:\['오늘의 말씀 보기'/, '오늘 모두 끝남이면 대표 버튼은 오늘의 말씀 보기');
assert.match(plansUi, /function goHomeHeroPlan\(\)\{/, '히어로 버튼 동작(goHomeHeroPlan)이 있다');
assert.match(plansUi, /function goHomeHeroSub\(\)\{/, '보조 버튼 동작(goHomeHeroSub)이 있다');
assert.match(appJs, /homeHeroPlan: function\(\)\{ goHomeHeroPlan\(\); \}/, 'data-action homeHeroPlan이 goHomeHeroPlan으로 연결된다');
assert.match(appJs, /homeHeroSub: function\(\)\{ goHomeHeroSub\(\); \}/, 'data-action homeHeroSub이 goHomeHeroSub으로 연결된다');
assert.ok(homeJs.includes('renderHomeHeroPlanBtn()'), 'dashboard()가 히어로 버튼 문구를 갱신한다');
const newCodeStart = plansUi.indexOf('function todayPortionPick(){');
const goEnd = plansUi.indexOf('\nfunction ', plansUi.indexOf('function goHomeHeroSub(){') + 1);
const newCode = plansUi.slice(newCodeStart, goEnd === -1 ? undefined : goEnd);
assert.ok(!newCode.includes('store.'), '새 코드는 저장소를 만지지 않는다(새 저장 키 없음)');
assert.ok(!newCode.includes('localStorage'), '새 코드는 localStorage를 직접 만지지 않는다');

// --- 5) 캐시 버전과 테스트 연결 ---
assert.match(sw, /CACHE_VERSION = 'v184-program40-vault-progress'/, 'CACHE_VERSION은 v137-map-cert-labels');
assert.ok(read('scripts/run-tests.js').includes('test/malssumgil-step2b-home-button.test.js'), '신규 테스트를 npm test 실행기 목록에 연결한다');

// --- 6) 동작 테스트: todayPortionPick (vm으로 함수만 실행) ---
function extractFn(src, name) {
  const start = src.indexOf('function ' + name + '(');
  assert.ok(start >= 0, name + ' 함수를 찾을 수 있어야 한다');
  const next = src.indexOf('\nfunction ', start + 1);
  return src.slice(start, next === -1 ? undefined : next);
}
function runWith(src, name, ctx) {
  vm.createContext(ctx);
  vm.runInContext(extractFn(src, name), ctx);
  return ctx[name];
}
{
  const planA = { id: 'a', name: '전체통독' };
  const planB = { id: 'b', name: '구약' };
  const byPlan = {
    a: [{ key: 'a1', done: true }],
    b: [{ key: 'b1', done: false, book: 3, chapter: 5 }],
  };
  const ctx = {
    savedPlans: [planA, planB],
    getActivePlan: () => planA,
    todayItemsForPlan: (p) => byPlan[p.id] || [],
  };
  const pickFn = runWith(plansUi, 'todayPortionPick', ctx);
  // 활성 계획에 안 읽은 오늘 분량이 없으면 다른 계획을 고른다.
  // (vm 영역 객체라 deepStrictEqual 대신 필드로 비교한다.)
  let picked = pickFn();
  assert.equal(picked.plan.id, 'b', '활성 계획에 오늘 분량이 없으면 다른 진행 중 계획을 고른다');
  assert.equal(picked.items.length, 1, '고른 계획의 오늘 분량 1개');
  assert.equal(picked.items[0].key, 'b1', '고른 계획의 오늘 분량');

  ctx.savedPlans = [];
  assert.equal(pickFn(), null, '계획이 없으면 null이다');

  ctx.savedPlans = [planA, planB];
  byPlan.a = [{ key: 'a1', done: false, book: 0, chapter: 1 }];
  picked = pickFn();
  assert.equal(picked.plan.id, 'a', '활성 계획에 오늘 분량이 있으면 활성 계획을 고른다');
  assert.equal(picked.items[0].key, 'a1', '활성 계획의 오늘 분량');

  byPlan.a = [{ key: 'a1', done: true }];
  byPlan.b = [{ key: 'b1', done: true }];
  assert.equal(pickFn(), null, '오늘 분량을 다 읽었으면 null이다(이어읽기로 간다)');
}

// --- 7) 동작 테스트: openPlanReading 'todayPortion' 모드 ---
{
  const plan = { id: 'p1', name: '전체통독' };
  function runOpen({ todays, lastRead, startItems }) {
    const calls = [];
    const ctx = {
      savedPlans: [plan],
      lastReadByPlan: lastRead ? { p1: lastRead } : {},
      todayItemsForPlan: () => todays,
      startItemsForPlan: () => startItems || [],
      buildSeqForPlan: () => [],
      booksInReadScope: () => [0],
      chaptersInReadScope: () => [1],
      setActivePlan: (id) => calls.push(['setActivePlan', id]),
      view: (v, arg) => calls.push(['view', v, arg]),
      refreshReadBookSelect: () => calls.push(['refreshReadBookSelect']),
      refreshReadChapterSelect: (ch) => calls.push(['refreshReadChapterSelect', ch]),
      rememberLastRead: () => {},
      loadChapter: () => calls.push(['loadChapter']),
      renderReadPlanPreview: () => {},
      selectedBook: 0,
      selectedChapter: 1,
    };
    const fn = runWith(plansUi, 'openPlanReading', ctx);
    fn('p1', 'todayPortion');
    return { ctx, calls };
  }
  // 오늘 분량이 있으면 그 첫 분량으로 간다(밀린 분량이 먼저가 아니다).
  // 장은 refreshReadChapterSelect가 고르므로 호출 인자로 확인한다.
  const chapterOf = (r) => (r.calls.find((c) => c[0] === 'refreshReadChapterSelect') || [])[1];
  let r = runOpen({ todays: [{ book: 3, chapter: 5, done: false }], lastRead: { book: 9, chapter: 9 }, startItems: [{ book: 0, chapter: 1 }] });
  assert.equal(r.ctx.selectedBook, 3, '오늘 분량의 책으로 간다');
  assert.equal(chapterOf(r), 5, '오늘 분량의 장으로 간다');
  assert.ok(r.calls.some((c) => c[0] === 'view' && c[1] === 'read'), '읽기 화면으로 이동한다');
  // 오늘 분량이 없으면 마지막 읽은 곳으로 간다.
  r = runOpen({ todays: [{ book: 3, chapter: 5, done: true }], lastRead: { book: 7, chapter: 2 }, startItems: [{ book: 0, chapter: 1 }] });
  assert.equal(r.ctx.selectedBook, 7, '오늘 분량이 없으면 마지막 읽은 책으로 간다');
  assert.equal(chapterOf(r), 2, '오늘 분량이 없으면 마지막 읽은 장으로 간다');
  // 마지막 읽은 곳도 없으면 시작 분량으로 간다.
  r = runOpen({ todays: [], lastRead: null, startItems: [{ book: 1, chapter: 1 }] });
  assert.equal(r.ctx.selectedBook, 1, '마지막 읽은 곳이 없으면 시작 분량의 책으로 간다');
  assert.equal(chapterOf(r), 1, '마지막 읽은 곳이 없으면 시작 분량의 장으로 간다');
}

// --- 8) 동작 테스트: 히어로 버튼 문구와 분기 (설계 3 단계 1: 네 상태) ---
// 네 상태 전부는 test/design3-step1-home-button.test.js에서 검증한다.
// 여기서는 대표 두 상태(계획 없음 / 읽을 분량 남음)만 확인한다.
{
  const classes = new Set(['hidden']);
  const btnClasses = new Set();
  const btn = { textContent: '', attrs: {}, classList: { add(c) { btnClasses.add(c); }, remove(c) { btnClasses.delete(c); }, contains(c) { return btnClasses.has(c); }, toggle(c, f) { if (f === undefined) { btnClasses.has(c) ? btnClasses.delete(c) : btnClasses.add(c); } else if (f) btnClasses.add(c); else btnClasses.delete(c); } }, setAttribute(k, v) { this.attrs[k] = v; } };
  const sub = {
    textContent: '', attrs: {},
    classList: { add(c) { classes.add(c); }, remove(c) { classes.delete(c); }, contains(c) { return classes.has(c); }, toggle(c, f) { if (f === undefined) { classes.has(c) ? classes.delete(c) : classes.add(c); } else if (f) classes.add(c); else classes.delete(c); } },
    setAttribute(k, v) { this.attrs[k] = v; },
  };
  const calls = [];
  const plan = { id: 'a', name: '전체통독' };
  const ctx = {
    $: (id) => (id === 'homeHeroPlanBtn' ? btn : id === 'homeHeroSubBtn' ? sub : null),
    savedPlans: [],
    getActivePlan: () => null,
    todayItemsForPlan: () => [],
    backlogForPlan: () => [],
    view: (v) => calls.push(['view', v]),
    openTodayPortion: () => calls.push(['openTodayPortion']),
    readBacklog: (id) => calls.push(['readBacklog', id]),
  };
  for (const name of ['todayPortionPick', 'homeHeroState', 'renderHomeHeroPlanBtn', 'goHomeHeroPlan', 'goHomeHeroSub']) {
    runWith(plansUi, name, ctx);
  }
  ctx.renderHomeHeroPlanBtn();
  assert.equal(btn.textContent, '오늘의 말씀 보기', '계획이 없으면 대표 버튼은 오늘의 말씀 보기');
  assert.ok(!classes.has('hidden'), '계획이 없으면 보조 버튼이 보인다');
  assert.equal(sub.textContent, '순례 만들기', '계획이 없으면 보조 버튼은 순례 만들기');
  ctx.goHomeHeroPlan();
  assert.deepEqual(calls, [['view', 'missa']], '계획이 없으면 대표 버튼은 매일미사로 간다');
  ctx.goHomeHeroSub();
  assert.deepEqual(calls, [['view', 'missa'], ['view', 'plan']], '계획이 없으면 보조 버튼은 순례 만들기로 간다');

  ctx.savedPlans = [plan];
  ctx.getActivePlan = () => plan;
  ctx.todayItemsForPlan = () => [{ key: '0:1', done: false, book: 0, chapter: 1 }];
  ctx.renderHomeHeroPlanBtn();
  assert.ok(!btnClasses.has('hidden'), '진행 중에는 말씀의 길 이어 읽기 대표 버튼을 보인다 (v161)');
  // v150: 알약 삭제 후 보조 버튼은 오늘의 말씀 보기다.
  assert.ok(classes.has('hidden'), '진행 중에는 보조 오늘의 말씀 보기를 숨긴다 (v161)');
  ctx.goHomeHeroPlan();
  assert.deepEqual(calls, [['view', 'missa'], ['view', 'plan'], ['openTodayPortion']], '읽을 분량이 남으면 오늘의 순례 분량으로 간다');
}

console.log('malssumgil-step2b-home-button tests: OK (single hero button, today portion pick, todayPortion mode fallback, label toggle)');
