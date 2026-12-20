'use strict';
// v187 — Logos 홈 도입(작업 카드 C): 프로그램 등록 정보·카드 상태·딥링크.
// - 등록은 말씀의 길(malssumgil)과 성경통독 40주간(program40) 둘만이다.
// - 네 가지 카드 상태(둘 다 미시작/말씀의 길만/40주간만/둘 다 진행)가
//   모두 깨지지 않고, 완료 상태도 구분한다.
// - 라우터는 허용 목록 세 주소만 해석하고 모르는 view는 홈으로 정규화한다.
// - 신규 파일 연결(index·sw·server)과 캐시 버전 핀을 확인한다.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const catalogJs = read('js/program-catalog.js');
const routerJs = read('js/router.js');
const logosHomeJs = read('js/logos-home.js');
const logosHomeCss = read('css/logos-home.css');
const html = read('index.html');
const sw = read('sw.js');
const server = read('server.js');

/* ---------- 1) 프로그램 등록 정보 ---------- */
function loadCatalog(ctx) {
  vm.createContext(ctx);
  return vm.runInContext(catalogJs + '\n;ProgramCatalog', ctx);
}
{
  const catalog = loadCatalog({});
  const list = catalog.list();
  assert.equal(list.length, 2, '등록 프로그램은 둘만이다');
  assert.equal(list.map((p) => p.id).join(','), 'malssumgil,program40', '등록 순서');
  const fields = ['id', 'title', 'summary', 'platform', 'status', 'order',
    'entryView', 'href', 'durationLabel', 'cadenceLabel', 'requiresAccount',
    'dataKeys', 'resumePolicy'];
  for (const def of list) {
    for (const f of fields) assert.ok(f in def, def.id + ' 등록 정보에 ' + f + '가 있다');
    assert.equal(def.platform, 'logos', def.id + ' platform');
    assert.equal(def.status, 'active', def.id + ' status');
    assert.equal(def.requiresAccount, false, def.id + ' 계정 없이 사용 가능');
  }
  assert.equal(catalog.get('malssumgil').entryView, 'read', '말씀의 길 진입 화면');
  assert.equal(catalog.get('malssumgil').href, '/?view=malssumgil', '말씀의 길 주소');
  assert.equal(catalog.get('program40').entryView, 'program40', '40주간 진입 화면');
  assert.equal(catalog.get('program40').href, '/?view=program40', '40주간 주소');
  assert.equal(catalog.get('program40').dataKeys.join(','), 'program40weeks_v1', '40주간 데이터 키');
  assert.equal(catalog.get('program100'), null, '100주간은 아직 등록하지 않는다');
}

/* ---------- 2) 네 가지 카드 상태 ---------- */
function program40Stub(started) {
  return {
    Program40: {
      masteredWeeksFromState: () => (started ? [1, 2] : []),
      puzzlePieces: (issued) => ({ open: issued.filter((w) => w <= 40), final: false }),
      weekRangeLabel: (w) => '제' + w + '주 범위'
    },
    program40State: () => ({
      startedAt: started ? '2026-12-01' : null,
      video: started ? { 3: { progress: 0.5, done: false } } : {},
      issued: {}, completedAt: null,
      runId: started ? 'legacy-program40' : null,
      status: started ? 'in_progress' : 'not_started', completedDays: {}
    }),
    program40Overall: () => ({
      mastered: started ? [1, 2] : [],
      currentWeek: started ? 3 : 1,
      allDone: false
    }),
    program40Marks: () => (started ? { '0:1': true } : {}),
    program40WeekStatus: () => ({
      days: [1, 2, 3, 4, 5, 6, 7].map((d) => ({ complete: d <= 3 }))
    })
  };
}
function malssumgilStub(started) {
  const plan = { id: 'p1', name: '순례' };
  return {
    savedPlans: started ? [plan] : [],
    completedPlans: [],
    getActivePlan: () => (started ? plan : null),
    homeHeroState: () => (started
      ? { state: 'continue', plan, items: [{ book: 0, chapter: 3 }] }
      : { state: 'noPlan' }),
    todayPortionLabel: () => '창세기 3장',
    planProgress: () => ({ pct: 30 })
  };
}
{
  const cases = [
    [false, false, 'not_started', 'not_started'],
    [true, false, 'in_progress', 'not_started'],
    [false, true, 'not_started', 'in_progress'],
    [true, true, 'in_progress', 'in_progress']
  ];
  for (const [mStarted, pStarted, mState, pState] of cases) {
    const ctx = { ...malssumgilStub(mStarted), ...program40Stub(pStarted) };
    const cards = loadCatalog(ctx).buildCards();
    assert.equal(cards.length, 2, '카드는 두 장이다');
    assert.equal(cards[0].progress.state, mState,
      '말씀의 길 상태 (시작=' + mStarted + ')');
    assert.equal(cards[1].progress.state, pState,
      '40주간 상태 (시작=' + pStarted + ')');
    for (const card of cards) {
      assert.ok(card.title && card.summary, card.id + ' 제목·소개가 있다');
      assert.ok(card.progress.label, card.id + ' 진행 표시가 있다');
      assert.ok(card.primaryAction.label, card.id + ' 버튼 문구가 있다');
      assert.ok(card.progress.percent >= 0 && card.progress.percent <= 100,
        card.id + ' 진행률이 범위 안이다');
    }
  }
  // 진행 중 카드의 구체 표시: 오늘 분량과 이번 주·퍼즐 정보가 실린다.
  const both = loadCatalog({ ...malssumgilStub(true), ...program40Stub(true) }).buildCards();
  assert.equal(both[0].progress.label, '오늘 분량 창세기 3장', '말씀의 길 오늘 분량 표시');
  assert.equal(both[0].progress.percent, 30, '말씀의 길 진행률');
  assert.equal(both[0].primaryAction.label, '이어 읽기', '말씀의 길 버튼');
  assert.ok(both[1].progress.label.includes('제3주'), '40주간 현재 주차 표시');
  assert.ok(both[1].progress.detail.includes('이번 주 3/7일'), '40주간 이번 주 표시');
  assert.ok(both[1].progress.detail.includes('퍼즐 2/40조각'), '40주간 퍼즐 표시');
  assert.ok(both[1].progress.detail.includes('이렛날 영상 50%'), '40주간 영상 진행 표시');
  assert.equal(both[1].primaryAction.label, '이어 보기', '40주간 버튼');

  // 완료 상태 구분.
  const doneCtx = {
    savedPlans: [],
    completedPlans: [{ id: 'old' }],
    ...program40Stub(true)
  };
  doneCtx.program40Overall = () => ({ mastered: [], currentWeek: 41, allDone: true });
  const done = loadCatalog(doneCtx).buildCards();
  assert.equal(done[0].progress.state, 'completed', '말씀의 길 완료 상태');
  assert.equal(done[0].primaryAction.label, '다시 순례하기', '완료 뒤 버튼');
  assert.equal(done[1].progress.state, 'completed', '40주간 완료 상태');
  assert.equal(done[1].progress.percent, 100, '40주간 완료 진행률');

  // 도메인 함수가 없어도 미시작 카드로 떨어진다(홈 전체가 깨지지 않는다).
  const bare = loadCatalog({}).buildCards();
  assert.equal(bare.map((c) => c.progress.state).join(','),
    'not_started,not_started', '도메인 함수 없이도 카드가 그려진다');
}

/* ---------- 3) 라우터 파싱·정규화 ---------- */
{
  const ctx = { URL, URLSearchParams };
  vm.createContext(ctx);
  const router = vm.runInContext(routerJs + '\n;LogosRouter', ctx);
  assert.equal(JSON.stringify(router.parse('')),
    JSON.stringify({ requested: null, viewId: 'home', known: true }), '쿼리 없으면 홈');
  assert.equal(JSON.stringify(router.parse('?view=logos')),
    JSON.stringify({ requested: 'logos', viewId: 'home', known: true }), 'view=logos는 홈');
  assert.equal(JSON.stringify(router.parse('?view=malssumgil')),
    JSON.stringify({ requested: 'malssumgil', viewId: 'read', known: true }), 'view=malssumgil은 말씀의 길');
  assert.equal(JSON.stringify(router.parse('?view=program40')),
    JSON.stringify({ requested: 'program40', viewId: 'program40', known: true }), 'view=program40은 40주간');
  assert.equal(JSON.stringify(router.parse('?view=unknown')),
    JSON.stringify({ requested: 'unknown', viewId: 'home', known: false }), '모르는 view는 홈으로 정규화');
  assert.equal(JSON.stringify(router.parse('?view=')),
    JSON.stringify({ requested: null, viewId: 'home', known: true }), '빈 view는 홈');
  assert.equal(router.href('home'), '/', '홈 주소');
  assert.equal(router.href('read'), '/?view=malssumgil', '말씀의 길 주소');
  assert.equal(router.href('program40'), '/?view=program40', '40주간 주소');
  // 화면 이동 시 주소 동기화: 세 화면은 맞추고, 그 밖 화면은 view를 지운다.
  assert.equal(router.urlForView('program40', 'https://example.test/'),
    '/?view=program40', '40주간으로 이동하면 주소가 맞는다');
  assert.equal(router.urlForView('read', 'https://example.test/?view=program40'),
    '/?view=malssumgil', '말씀의 길로 이동하면 주소가 바뀐다');
  assert.equal(router.urlForView('home', 'https://example.test/?view=program40'),
    '/', '홈으로 이동하면 view가 지워진다');
  assert.equal(router.urlForView('notes', 'https://example.test/?view=program40'),
    '/', '그 밖 화면에서는 view가 지워져 새로고침 때 홈으로 온다');
  assert.equal(router.initialRoute('?view=unknown', 'https://example.test/?view=unknown').url,
    '/', '모르는 view 첫 진입은 홈 주소로 정규화');
  assert.equal(router.initialRoute('?view=program40', 'https://example.test/?view=program40').viewId,
    'program40', '딥링크 첫 진입 화면');
}

/* ---------- 4) 파일 연결·캐시 버전 ---------- */
{
  assert.ok(html.includes('id="logosProgramList"'), '홈에 프로그램 목록 자리가 있다');
  assert.ok(!html.includes('id="program40HomeCard"'), '기존 40주간 홈 카드 자리는 통합되어 없다');
  assert.ok(html.includes('<link rel="stylesheet" href="/css/logos-home.css">'), 'logos-home.css 연결');
  const scripts = [...html.matchAll(/<script src="([^"]+)" defer><\/script>/g)].map((m) => m[1]);
  const at = (f) => scripts.indexOf(f);
  assert.ok(at('/js/router.js') >= 0 && at('/js/router.js') < at('/js/navigation.js'),
    'router는 navigation보다 먼저 읽힌다');
  assert.ok(at('/js/program-catalog.js') > at('/js/program-40weeks-ui.js'),
    '카탈로그는 40주간 화면 뒤에 읽힌다');
  assert.ok(at('/js/logos-home.js') > at('/js/program-catalog.js') &&
    at('/js/logos-home.js') < at('/js/app.js'),
    'logos-home은 카탈로그 뒤, app 앞에 읽힌다');
  assert.match(sw, /CACHE_VERSION = 'v208-today-note-web-simplify'/, 'CACHE_VERSION은 v208-today-note-web-simplify');
  for (const f of ['/css/logos-home.css', '/js/router.js',
    '/js/program-catalog.js', '/js/logos-home.js']) {
    assert.ok(sw.includes("'" + f + "'"), 'sw.js SHELL에 ' + f + '가 있다');
    assert.ok(server.includes("['" + f + "', ['" + f.slice(1) + "'"),
      'server.js 허용 목록에 ' + f + '가 있다');
  }
  assert.ok(read('scripts/run-tests.js').includes('test/logos-home-v187.test.js'),
    '신규 테스트를 npm test 실행기 목록에 연결한다');
  assert.ok(!logosHomeJs.includes('logos-program-bar'), '홈 진행 막대는 v201에서 삭제됐다');
  assert.ok(!logosHomeJs.includes('style='), '카드 HTML에 인라인 style이 없다(CSP)');
  assert.doesNotMatch(logosHomeCss, /(?<![-\w])color:\s*var\(--gold\)/,
    '글자색에는 --gold 대신 --gold-text를 쓴다');
  assert.ok(read('js/home.js').includes('renderLogosPrograms()'),
    'dashboard()가 프로그램 목록을 그린다');
  assert.ok(read('js/app.js').includes('openProgram: function'),
    '카드 버튼 data-action이 연결되어 있다');
}

console.log('logos-home-v187: ok');
