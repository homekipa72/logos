'use strict';
// 말씀의 길 UI 변경 9단계(순례 만들기 이름·1개 제한·기간 선택 상자·시작 팝업 삭제·
// 읽기 화면 계획 카드 + 편집·홈 문구·오늘의 말씀 자리·범위 증표·인증서 복원 · v125).
// E2E 동작은 test/ui-smoke.spec.js에서 CI가 확인한다.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const css = require('./css-all').readCss();
const plansUi = read('js/plans-ui.js');
const logosHome = read('js/logos-home.js');
const preview = read('js/read-preview.js');
const guideJs = read('js/guide.js');
const appJs = read('js/app.js');
const vaultJs = read('js/certificate-vault.js');
const sw = read('sw.js');
const pkg = read('package.json');

const homeSection = html.slice(html.indexOf('<section id="home">'), html.indexOf('<section id="read"'));
const planSection = html.slice(html.indexOf('<section id="plan"'), html.indexOf('</section>', html.indexOf('<section id="plan"')));
const readSection = html.slice(html.indexOf('<section id="read"'), html.indexOf('</section>', html.indexOf('<section id="read"')));

// --- 1) 순례 만들기 이름 정리 + 계획 1개만 ---
{
  assert.match(html, /<h1 class="h1" tabindex="-1">순례 만들기<\/h1>/, '계획 화면 제목은 순례 만들기');
  assert.ok(!planSection.includes('나만의 말씀의 길'), '계획 화면에 옛 제목 나만의 말씀의 길이 없어야 한다');
  assert.ok(planSection.includes('① 말씀의 길 이름 설정 → ② 통독 범위 → ③ 말씀의 길 시작일 → ④ 말씀의 길 설정 순서로 진행한 뒤 계획을 저장합니다. 말씀의 길과 연대순 통독은 각각 계획 1개씩 저장할 수 있습니다.'), '위쪽 안내 문구는 프로그램별 계획에 맞는다');
  assert.ok(planSection.includes('1. 말씀의 길 이름 설정'), '1번은 말씀의 길 이름 설정');
  assert.ok(planSection.includes('3. 말씀의 길 시작일'), '3번은 말씀의 길 시작일');
  assert.ok(planSection.includes('4. 말씀의 길 설정 (자동배분 및 직접 입력 가능)'), '4번은 말씀의 길 설정');
  assert.ok(!planSection.includes('통독 이름 설정'), '옛 문구 통독 이름 설정이 없어야 한다');
  assert.ok(!planSection.includes('통독 시작일'), '옛 문구 통독 시작일이 없어야 한다');
  assert.ok(!planSection.includes('통독 기간 설정'), '옛 문구 통독 기간 설정이 없어야 한다');
  assert.ok(!planSection.includes('최대 4개'), '옛 문구 최대 4개가 없어야 한다');
assert.ok(!planSection.includes('저장된 말씀의 길'), '저장된 목록은 삭제했다 (v164)');
  assert.match(plansUi, /const sameProgramPlan=savedPlans\.find\(x=>planProgramId\(x\)===targetProgramId/, '새 계획은 같은 프로그램 계획이 있으면 막는다');
  assert.ok(plansUi.includes("targetTitle+' 계획은 1개만 저장할 수 있습니다. 기존 계획을 편집하거나 삭제한 뒤 다시 저장해 주세요.'"), '프로그램별 1개 제한 안내 문구');
  assert.ok(!plansUi.includes('savedPlansList'), '저장된 목록 렌더는 삭제했다 (v164)');
  assert.ok(plansUi.includes("message:'「'+name+'」 계획을 저장했습니다.'"), '저장 알림은 프로그램별 계획 기준으로 표시한다');
  assert.ok(!plansUi.includes('최대 4개'), 'plans-ui.js에 최대 4개 문구가 없어야 한다');
  assert.ok(guideJs.includes('말씀의 길과 연대순 통독은 각각 계획 1개씩 보관할 수 있고'), '사용방법 안내도 프로그램별 계획에 맞는다');
  assert.ok(!guideJs.includes('최대 4개'), '사용방법 안내에 최대 4개 문구가 없어야 한다');
  // 저장 키는 바꾸지 않는다 (plans-storage.js의 savedPlans 키 그대로).
  assert.ok(read('js/plans-storage.js').includes("store.savedPlans"), '저장 키 savedPlans는 그대로 둔다');
}

// --- 2) 기간 선택 상자 + 프리셋 줄 삭제 ---
{
  const selectMatch = planSection.match(/<select id="planDurationSelect"[^>]*>([\s\S]*?)<\/select>/);
  assert.ok(selectMatch, '기간 선택 상자가 있다');
  assert.ok(selectMatch[0].includes('data-change="onPlanDurationSelect"'), '기간 선택 상자는 onPlanDurationSelect로 연결된다');
  const options = [...selectMatch[1].matchAll(/<option value="([^"]+)"[^>]*>([^<]+)<\/option>/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(options, [['100', '100일'], ['280', '40주간'], ['365', '1년'], ['730', '2년'], ['custom', '직접 입력']], '기간 선택 상자는 100일·40주간·1년·2년·직접 입력만 둔다');
  assert.ok(!planSection.includes('id="planDurationBtn"'), '기간 버튼은 없어져야 한다');
  assert.ok(!planSection.includes('id="planDurationMenu"'), '기간 메뉴는 없어져야 한다');
  assert.ok(!planSection.includes('autoPlanPreset'), '프리셋 줄은 없어져야 한다');
  assert.ok(!plansUi.includes('function autoPlanPreset('), '프리셋 함수는 없어져야 한다');
  assert.ok(!appJs.includes('autoPlanPreset:'), '프리셋 액션 연결은 없어져야 한다');
  assert.ok(!plansUi.includes('togglePlanDurationMenu'), '기간 메뉴 토글 함수는 없어져야 한다');
  assert.ok(plansUi.includes('function syncPlanDurationSelect(){'), '기간 선택 상자 동기화 함수가 있다');
  assert.ok(plansUi.includes('function onPlanDurationSelect(){'), '기간 선택 상자 변경 함수가 있다');
  assert.ok(plansUi.includes('function setPlanDuration(n){'), '기간 값 설정 함수(setPlanDuration)는 그대로 둔다');
  assert.ok(appJs.includes('onPlanDurationSelect: function(){ onPlanDurationSelect(); },'), '기간 선택 동작이 연결된다');
  // 하루 분량은 방식 '하루 분량' + 하루 장 수 입력으로 여전히 정할 수 있다.
  assert.ok(planSection.includes('<option value="perDay">하루 분량</option>'), '방식 선택에 하루 분량이 있다');
  assert.ok(planSection.includes('id="autoPerDay"'), '하루 장 수 입력이 있다');
}

// --- 3) 시작 팝업 삭제 ---
{
  assert.ok(!html.includes('id="onboardModal"'), '환영 모달 HTML이 없어야 한다');
  assert.ok(!html.includes('말씀의 길을 시작해 보세요.'), '환영 모달 제목이 없어야 한다');
  assert.ok(!html.includes('오늘 하루 그만보기'), '오늘 하루 그만보기 버튼이 없어야 한다');
  assert.ok(!html.includes('js/onboarding.js'), '환영 모달 스크립트 연결이 없어야 한다');
  assert.ok(!fs.existsSync(path.join(root, 'js/onboarding.js')), 'js/onboarding.js 파일이 없어야 한다');
  assert.ok(!css.includes('#onboardModal'), '환영 모달 CSS가 없어야 한다');
  for (const name of ['finishOnboard', 'dismissOnboardToday', 'closeOnboardModal', 'hideOnboardForDay', 'reopenGuideWelcome']) {
    assert.ok(!appJs.includes(name), 'app.js에 ' + name + '이(가) 없어야 한다');
  }
  assert.ok(!guideJs.includes('reopenGuideWelcome'), '사용방법의 처음 안내 다시 보기 버튼이 없어야 한다');
  assert.ok(!sw.includes('/js/onboarding.js'), '서비스 워커 캐시 목록에 onboarding.js가 없어야 한다');
}

// --- 4) 읽기 화면 계획 카드 + 수정 버튼 + 제목 ---
{
  assert.match(readSection, /<h1 class="h1 mb-6" tabindex="-1" id="readTitle">말씀의 길 걷기<\/h1>/, '읽기 화면 제목은 말씀의 길 걷기');
  assert.ok(preview.includes("btnEditPlan"), '수정 버튼은 계획 카드 오른쪽 위로 옮겼다 (v151)');
  assert.ok(preview.includes("planSummaryHtml(p,'compact')"), '읽기 화면 계획 카드는 축소형 공용 부품을 쓴다 (통합 3단계)');
  assert.ok(plansUi.includes("safe(p.start)+' 시작"), '축소형 공용 부품에 시작일을 보인다');
  assert.ok(!preview.includes('durText'), '읽기 화면 계획 카드에 기간을 직접 적지 않는다 (공용 부품이 그린다)');
  assert.ok(guideJs.includes("title:'말씀의 길 걷기'"), '사용방법 02번 제목도 말씀의 길 걷기');
  assert.ok(guideJs.includes("destinationLabel:'말씀의 길 걷기'"), '사용방법 02번 이동 버튼도 말씀의 길 걷기');
}

// --- 5) 홈 문구 + 오늘의 말씀 자리 ---
{
  assert.match(plansUi, /function homeHeroState\(programId\)\{/, '홈 대표 버튼 상태는 homeHeroState(programId) 한곳에서 정한다 (설계 3 단계 1)');
  assert.ok(read('js/program-catalog.js').includes("'이어 읽기'"), 'v196: 진행 중 대표 버튼은 이어 읽기다');
  assert.ok(!plansUi.includes('function renderHomeHeroPlanBtn()'), 'v195: 이전 메인 대표 버튼 렌더는 없다');
  // v150: 알약 버튼 삭제. 진입은 대표·보조 버튼이 맡는다.
  assert.ok(!homeSection.includes('home-word-pill'), '홈 오늘의 말씀 알약 버튼은 삭제됐다 (v150)');
  assert.ok(!css.includes('.home-word-pill{'), '오늘의 말씀 알약 버튼 CSS도 삭제됐다 (v150)');
  assert.ok(html.includes('<button type="button" class="hidden" data-v="missa">오늘의 말씀</button>'), '사이드 네비 오늘의 말씀 항목은 숨긴다');
  assert.ok(!html.includes('<nav class="bottom-nav"'), '하단 메뉴는 없다 (v197)');
  assert.ok(html.includes('id="missaContent"'), '매일미사 화면 자체는 그대로 둔다');
  assert.ok(guideJs.includes('홈 화면 아래쪽의 「오늘의 말씀 보기」 버튼으로 오늘의 말씀을 엽니다.'), '사용방법 03번은 홈 버튼으로 연다고 안내한다');
}

// --- 6) 범위 증표·범위 인증서 복원 ---
{
  // 증표함: 범위/전체/권별 보기가 있다. (10단계: 보기 탭과 시대 칩을 한 줄로 합쳤다.)
  assert.ok(html.includes('id="badgeFilterTabs"'), '증표함 필터가 한 줄로 합쳐져 있다');
  assert.ok(!html.includes('id="badgeViewTabs"'), '옛 보기 탭 줄은 없어야 한다');
  assert.ok(!html.includes('id="badgeEraTabs"'), '옛 시대 탭 줄은 없어야 한다');
  assert.ok(!html.includes('data-badge-view="range"'), '보기 탭: 범위 칩은 삭제됐다 (v152)');
  assert.ok(html.includes('data-badge-view="all" data-action="resetBadgeFilters">전체</button>'), '전체 칩은 보기와 시대를 함께 전체로 되돌린다');
  assert.ok(html.includes('data-badge-view="book" data-action="setBadgeView" data-arg="book">권별</button>'), '보기 탭: 권별');
  {
    const rowStart = html.indexOf('id="badgeFilterTabs"');
    const row = html.slice(rowStart, html.indexOf('</div>', rowStart));
    assert.ok(!row.includes('>범위<'), '범위 칩이 없다 (v152)');
    assert.ok(row.indexOf('묵시록') < row.indexOf('>권별<'), '권별은 묵시록 다음에 있다');
  }
  assert.ok(vaultJs.includes('function setBadgeView(view){'), '보기 전환 함수(setBadgeView)가 있다');
  assert.ok(appJs.includes("setBadgeView: function(el){ setBadgeView(el.dataset.arg || 'all'); },"), '보기 전환 액션이 연결된다');
  assert.ok(vaultJs.includes('function resetBadgeFilters(){'), '전체 되돌리기 함수(resetBadgeFilters)가 있다');
  assert.ok(appJs.includes('resetBadgeFilters: function(){ resetBadgeFilters(); },'), '전체 되돌리기 액션이 연결된다');
  assert.ok(vaultJs.includes("badgeView==='range'?fullList.filter(d=>d.bookIndex==null && !d.program40)"), '범위 보기는 범위 증표만 보인다 (v177: 성경통독 40주간 증표 제외)');
  // 인증서함: 미발급 범위 인증서 자리가 있다.
  assert.ok(vaultJs.includes('function rangeCertificatePlaceholders(){'), '미발급 범위 인증서 자리 함수가 있다');
  assert.ok(vaultJs.includes('function rangeCertificatePlaceholderHtml(def){'), '미발급 범위 인증서 카드 함수가 있다');
  assert.ok(vaultJs.includes('allBadgeDefs().filter(d=>d.bookIndex==null && !d.program40 && !issuedIds.has(d.id)'), '미발급 자리는 범위 인증서만 둔다 (8개 범위 + 구약·신약·연대기 + 전체 통독·말씀의 길 완료 = 13종, v177: 성경통독 40주간 증서 제외)');
  assert.ok(vaultJs.includes('cert-placeholder-note'), '미발급 자리 안내 문구가 있다');
  assert.ok(css.includes('.cert-placeholder-note{grid-column:1/-1'), '미발급 자리 안내 문구 CSS가 있다');
  // 발급 조건·로직은 건드리지 않는다.
  assert.ok(vaultJs.includes('function issueCertificateFromBadge') || read('js/certificate-issue.js').includes('function issueCertificateFromBadge'), '발급 함수는 그대로 둔다');
}

// --- 7) 캐시 버전과 테스트 연결 ---
assert.match(sw, /CACHE_VERSION = 'v201-library-menu-signature'/, 'CACHE_VERSION은 v137-map-cert-labels');
assert.ok(read('scripts/run-tests.js').includes('test/malssumgil-step9-plan-restore.test.js'), '신규 테스트를 npm test 실행기 목록에 연결한다');

// --- 동작 테스트: vm으로 함수만 실행 ---
function extractFn(src, name) {
  const start = src.indexOf('function ' + name + '(');
  assert.ok(start >= 0, name + ' 함수를 찾을 수 있어야 한다');
  const next = src.indexOf('\nfunction ', start + 1);
  return src.slice(start, next === -1 ? undefined : next);
}

// 1개 제한: savePlan 동작
{
  function runSave({ plans, editingId }) {
    const alerts = [];
    const plan = { id: 'p1', name: '전체통독', planType: 'all', days: 365, start: '2026-12-06' };
    const ctx = {
      $: (id) => ({
        planName: { value: '' }, planType: { value: 'all' }, start: { value: '2026-12-06' },
        autoMode: { value: 'days' }, autoDays: { value: '365' }, autoPerDay: { value: '3' },
        autoEnd: { value: '' }, planReadOrder: { value: 'backlogFirst' }, planPaceMode: { value: 'fixed' },
      }[id] || null),
      savedPlans: plans.slice(),
      editingPlanId: editingId || '',
      editingPlanSnapshot: null,
      planSkipSundays: false, planCalendarDays: 365, days: 365, start: '2026-12-06', planType: 'all',
      customPeriodSet: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], customBookSet: [0],
      store: {},
      syncPeriodFromAuto: () => {}, effectiveDays: () => 365, rebuildPlanSeq: () => {},
      totalChapters: () => 100, planTypeLabel: () => '전체통독',
      appAlert: (m) => alerts.push(String(m)), renderSavedPlans: () => {},
      appDialog: (o) => { alerts.push(String(o.message)); return Promise.resolve(false); }, view: () => {},
      dashboard: () => {}, preview: () => {}, persistPlans: () => {},
      setActivePlan: () => {},
      planProgramId: (p) => (p.planType === 'chrono' || p.planType === 'custom' ? 'chrono' : 'malssumgil'),
    };
    vm.createContext(ctx);
    vm.runInContext(extractFn(plansUi, 'savePlan'), ctx);
    vm.runInContext('savePlan()', ctx);
    return { alerts, savedPlans: ctx.savedPlans };
  }
  // 이미 1개 있으면 새로 만들기를 막는다.
  let r = runSave({ plans: [{ id: 'p1', name: '전체통독' }], editingId: '' });
  assert.equal(r.savedPlans.length, 1, '1개가 있으면 새로 저장하지 않는다');
  assert.ok(r.alerts.some((m) => m.includes('1개만 저장할 수 있습니다')), '1개 제한 안내를 보인다');
  // 계획이 없으면 저장한다.
  r = runSave({ plans: [], editingId: '' });
  assert.equal(r.savedPlans.length, 1, '계획이 없으면 저장한다');
  assert.ok(r.alerts.some((m) => m.includes('계획을 저장했습니다.')), '저장 알림을 보인다');
  // 편집 중인 기존 계획은 다시 저장할 수 있다.
  r = runSave({ plans: [{ id: 'p1', name: '전체통독' }], editingId: 'p1' });
  assert.equal(r.savedPlans.length, 1, '편집 저장은 개수를 늘리지 않는다');
  assert.ok(!r.alerts.some((m) => m.includes('1개만 저장할 수 있습니다')), '편집 저장은 제한에 걸리지 않는다');
}

// 기간 선택 상자: setPlanDuration 동작
{
  const els = {
    planDurationSelect: { value: '365', disabled: false },
    autoMode: { value: 'days' }, autoDays: { value: '365' },
  };
  const ctx = {
    $: (id) => els[id] || null,
    planSkipSundays: false,
    onAutoModeChange: () => {},
  };
  vm.createContext(ctx);
  vm.runInContext(
    extractFn(plansUi, 'syncPlanDurationSelect') + '\n'
    + extractFn(plansUi, 'onPlanDurationSelect') + '\n'
    + extractFn(plansUi, 'setPlanDuration') + '\n',
    ctx,
  );
  ctx.planSkipSundays = true;
  ctx.setPlanDuration('280');
  assert.equal(ctx.planSkipSundays, true, '기간을 바꿔도 주일 제외는 유지된다');
  assert.equal(els.autoMode.value, 'days', '기간 선택은 총 일수 방식으로 바꾼다');
  assert.equal(els.autoDays.value, '280', '40주간은 280일로 설정된다');
  ctx.syncPlanDurationSelect();
  assert.equal(els.planDurationSelect.value, '280', '선택 상자에 280이 보인다');
}

// 읽기 화면 계획 카드: renderReadPlanPreview 동작
{
  const metaEl = { innerHTML: '' };
  const boxEl = { innerHTML: '', querySelector: () => null, addEventListener: () => {} };
  const plan = { id: 'p1', name: '전체통독', planType: 'all', start: '2026-12-06', days: 365, skipSundays: false };
  const ctx = {
    $: (id) => ({ readPlanMeta: metaEl, readPlanPreview: boxEl }[id] || null),
    document: { querySelector: () => null, body: { classList: { toggle: () => {} } } },
    getActivePlan: () => plan,
    planProgress: () => ({ done: 10, total: 100, pct: 10, status: '진행 중', seq: [], backlog: [], skipped: 0, endStr: '2027년 12월 5일' }),
    planTypeLabel: () => '전체통독',
    todayItemsForPlan: () => [],
    checkBadgeAwards: () => {},

    safe: (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])),
  };
  vm.createContext(ctx);
  vm.runInContext(extractFn(plansUi, 'planSummaryHtml'), ctx);
  vm.runInContext(extractFn(preview, 'todayEmptyReason'), ctx);
  vm.runInContext(extractFn(preview, 'renderReadPlanPreview'), ctx);
  vm.runInContext('renderReadPlanPreview()', ctx);
  assert.ok(metaEl.innerHTML.includes('전체통독'), '계획 카드에 계획 이름이 보인다');
  assert.ok(metaEl.innerHTML.includes('2026-12-06'), '계획 카드에 시작일이 보인다');
  assert.ok(metaEl.innerHTML.includes('/ 365일'), '축소형 큰 제목에 기간이 보인다 (미리보기 형식)');
  assert.ok(metaEl.innerHTML.includes('read-plan-title'), '축소형은 미리보기 형식이다');
  assert.ok(metaEl.innerHTML.includes('<b>10</b>') && metaEl.innerHTML.includes('/ 100'), '계획 카드에 진도가 보인다');
  assert.ok(!metaEl.innerHTML.includes('data-action="editSavedPlan"'), '계획 요약 안에 수정 버튼이 중복되지 않는다 (v151)');
}

// 범위 증표·인증서: renderBadges 보기 + renderCertificateVault 미발급 자리
{
  const store = {};
  const isPlainObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const jget = (k, fb) => {
    try {
      const raw = store[k];
      if (raw == null) return fb;
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      return isPlainObj(parsed) ? parsed : fb;
    } catch (e) { return fb; }
  };
  const chapterRead = {};
  const gridEl = { innerHTML: '', querySelectorAll: () => [] };
  const summaryEl = { textContent: '' };
  const nearEl = { innerHTML: '', classList: { add() {}, remove() {} } };
  const vaultGridEl = { innerHTML: '', querySelectorAll: () => [] };
  const vaultTitleEl = { textContent: '' };
  const vaultDescEl = { textContent: '' };
  const vaultSummaryEl = { textContent: '' };
  const doc = {
    getElementById: (id) => ({
      badgeGrid: gridEl, badgeSummary: summaryEl, badgeNear: nearEl,
      certificateVaultGrid: vaultGridEl, certificateVaultTitle: vaultTitleEl,
      certificateVaultDesc: vaultDescEl, certificateVaultSummary: vaultSummaryEl,
    }[id] || null),
    querySelectorAll: () => [],
    addEventListener: () => {},
    activeElement: null,
  };
  const ctx = vm.createContext({
    console,
    store, jget, isPlainObj, chapterRead,
    document: doc,
    window: {},
    setTimeout: (fn) => 0,
    clearTimeout: () => {},
    toast: () => {},
    view: () => {},
    saveVerseData: () => {},
    planState: () => ({ chapters: {}, verses: {} }),
    savePlanReadingState: () => {},
    persistCumulativeReading: () => {},
    savedPlans: [],
    renderReadPlanPreview: () => {},
  });
  ['js/data.js', 'js/certificate-assets.js', 'js/badge-definitions.js', 'js/badge-progress.js', 'js/certificate-issue.js', 'js/certificate-vault.js', 'js/certificate-share.js'].forEach((f) => vm.runInContext(read(f), ctx));
  const run = (code) => vm.runInContext(code, ctx);
  const countCards = (htmlText) => (htmlText.match(/data-badge="/g) || []).length;
  // 전체 보기: 범위 13 + 권별 73 + 성경통독 40주간 전용 묶음 1 = 87개.
  run("setBadgeView('all')");
  assert.equal(countCards(gridEl.innerHTML), 87, '전체 보기: 87개 카드 (40주간 전용 묶음 1개 포함)');
  assert.ok(summaryEl.textContent.includes('전체 87'), '전체 보기 요약은 전체 87');
  // 범위 보기: 범위 증표 13개만.
  run("setBadgeView('range')");
  assert.equal(countCards(gridEl.innerHTML), 13, '범위 보기: 범위 증표 13개만');
  assert.ok(!gridEl.innerHTML.includes('data-badge="book_0"'), '범위 보기에는 권별 증표가 없다');
  assert.ok(gridEl.innerHTML.includes('data-badge="pentateuch"'), '범위 보기: 모세오경이 보인다');
  assert.ok(summaryEl.textContent.includes('범위'), '범위 보기 요약에 범위 표시');
  // 권별 보기: 권별 증표 73개만.
  run("setBadgeView('book')");
  assert.equal(countCards(gridEl.innerHTML), 73, '권별 보기: 권별 증표 73개만');
  assert.ok(!gridEl.innerHTML.includes('data-badge="pentateuch"'), '권별 보기에는 범위 증표가 없다');
  // 구버전 setBadgeTab은 보기로 이어진다.
  run("setBadgeTab('range')");
  assert.equal(countCards(gridEl.innerHTML), 13, '구버전 범위 탭은 범위 보기로 이어진다');
  run("setBadgeView('all')");
  // 인증서함: 발급된 기록이 없어도 미발급 범위 인증서 자리가 보인다.
  // 범위 인증서는 13종(8개 범위 + 구약·신약·연대기 + 전체 통독·말씀의 길 완료)이다.
  run('renderCertificateVault()');
  // 10단계: 미발급 자리는 증표 카드가 아니라 인증서 형태다 (증표 아이콘 없음, 인증서 이미지 자리 있음).
  assert.equal((vaultGridEl.innerHTML.match(/class="cert-placeholder-frame"/g) || []).length, 13, '미발급 범위 인증서 자리 13종이 보인다');
  assert.ok(!vaultGridEl.innerHTML.includes('badge-ico'), '인증서함 미발급 자리에는 증표 아이콘이 없어야 한다');
  assert.ok(vaultGridEl.innerHTML.includes('아직 발급된'), '발급된 인증서가 없다는 안내도 함께 보인다');
  assert.equal(vaultSummaryEl.textContent, '보관 0개', '보관 개수는 발급된 기록만 센다');
  // 사도행전 범위 인증서를 발급한 뒤에는 자리가 12종으로 줄고 발급 카드가 보인다.
  run("certificateRecords['LOGOS-2026-0001']={certificateNo:'LOGOS-2026-0001',defId:'acts',count:1,seq:1,issuedAt:'2026-12-01T09:00:00.000Z',completedAt:'2026-12-01T09:00:00.000Z',kind:'범위 완독 인증서',category:'range',title:'사도행전 완독 인증',memberName:'이철희',baptismName:'사도요한',chaptersDone:28,chaptersTotal:28,versesDone:0,versesTotal:0,planName:'',periodStart:'',immutable:true};");
  run('renderCertificateVault()');
  assert.equal((vaultGridEl.innerHTML.match(/class="cert-placeholder-frame"/g) || []).length, 12, '발급한 범위 인증서 자리는 빠진다');
  assert.ok(vaultGridEl.innerHTML.includes('사도행전'), '발급된 사도행전 인증서 카드가 보인다');
  assert.equal(vaultSummaryEl.textContent, '보관 1개', '보관 개수는 발급된 기록만 센다');
}

console.log('malssumgil-step9-plan-restore tests: OK (plan name + 1 limit, duration select, no welcome popup, read plan card + edit, home wording + daily word place, range badges + certificates restored)');
