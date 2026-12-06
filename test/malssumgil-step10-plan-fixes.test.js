'use strict';
// 말씀의 길 UI 변경 10단계(하루 분량 기간 표시·진행 방식/읽기 순서 글자 크기·
// 홈 오늘의 말씀 자리·읽기 화면 계획 섹션 카드 + 통독 현황 순례 지도 이동·
// 절 읽음 표시 삭제·증표함 필터 한 줄·인증서함 증표 제거 · v126).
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
const preview = read('js/read-preview.js');
const statsJs = read('js/stats.js');
const readerJs = read('js/reader.js');
const vaultJs = read('js/certificate-vault.js');
const appJs = read('js/app.js');
const sw = read('sw.js');
const pkg = read('package.json');

const homeSection = html.slice(html.indexOf('<section id="home">'), html.indexOf('</section>', html.indexOf('<section id="home">')));
const planSection = html.slice(html.indexOf('<section id="plan"'), html.indexOf('</section>', html.indexOf('<section id="plan"')));
const readSection = html.slice(html.indexOf('<section id="read"'), html.indexOf('</section>', html.indexOf('<section id="read"')));
const statsSection = html.slice(html.indexOf('<section id="stats"'), html.indexOf('</section>', html.indexOf('<section id="stats"')));

// --- 1) 하루 분량 방식일 때 기간이 보인다 + 진행 방식·읽기 순서 글자 크기 ---
{
  assert.ok(plansUi.includes('function planComputedReadingDays(){'), '계산된 읽기 일수 함수가 있다');
  assert.ok(plansUi.includes("if(v==='computed') return;"), '계산된 기간 표시는 바꿀 값이 아니다');
  assert.ok(!planSection.includes('<label class="small">진행 방식'), '진행 방식 라벨에 small 클래스가 없어야 한다');
  assert.ok(!planSection.includes('<label class="small">읽기 순서'), '읽기 순서 라벨에 small 클래스가 없어야 한다');
  assert.ok(planSection.includes('<label>진행 방식'), '진행 방식 라벨은 위 줄과 같은 크기다');
  assert.ok(planSection.includes('<label>읽기 순서'), '읽기 순서 라벨은 위 줄과 같은 크기다');
}

// --- 2) 홈 오늘의 말씀 보기는 날짜 바로 아래 노란 알약 ---
{
  const pill = homeSection.indexOf('home-word-pill');
  const divider = homeSection.indexOf('home-hero-divider');
  const today = homeSection.indexOf('homeTodayCta');
  const heroBtn = homeSection.indexOf('homeHeroPlanBtn');
  assert.ok(pill >= 0 && divider > pill && today > divider && heroBtn > today,
    '순서는 날짜 → 오늘의 말씀 보기 → 오늘의 순례 → 말씀의 길 걷기 버튼');
  assert.ok(homeSection.includes('class="alt home-word-pill"'), '오늘의 말씀 보기 알약 버튼이 있다');
  assert.ok(homeSection.includes('data-action="view" data-arg="missa">오늘의 말씀 보기</button>'), '오늘의 말씀 보기 버튼은 매일미사 화면으로 간다');
}

// --- 3-1) 읽기 화면 계획 카드 섹션화 + 통독 현황 순례 지도 이동 ---
{
  assert.ok(readSection.includes('<h3 class="m-0">말씀의 길 걷기 계획</h3>'), '읽기 화면 위쪽 계획 카드에 제목이 있다');
  assert.ok(readSection.includes('id="readPlanMeta"'), '계획 요약 자리는 그대로 둔다');
  assert.ok(!preview.includes('class="read-books-details'), '읽기 화면 미리보기에는 통독 현황이 없어야 한다 (v113 글꼴 바 동기화 함수는 그대로 둔다)');
  assert.ok(preview.includes("p.name!==rangeLabel"), '계획 이름이 범위와 같으면 한 번만 보인다');
  assert.ok(preview.includes('read-plan-sub'), '계획 카드 아랫줄(기간·진도·상태)은 별도 줄로 보인다');
  assert.ok(statsSection.includes('id="statsBooksStatus"'), '순례 지도 화면에 통독 현황 자리가 있다');
  assert.ok(statsJs.includes('function renderStatsBooksStatus(){'), '순례 지도에 통독 현황 렌더링 함수가 있다');
  assert.ok(statsJs.includes("statsBooksStatus"), '통독 현황은 순례 지도 화면에 그린다');
  assert.ok(css.includes('.read-plan-sub{'), '계획 카드 아랫줄 CSS가 있다');
}

// --- 3-2) 성경 본문 선택에서 절 읽음 표시 삭제 ---
{
  assert.ok(!readSection.includes('id="chapterProgress"'), '장 목록 아래 절 읽음 표시가 없어야 한다');
  assert.ok(!readSection.includes('id="readChProgressBar"'), '절 읽음 진행 막대가 없어야 한다');
  assert.ok(!readSection.includes('id="chapterStatus"'), '기기 저장본 문구가 없어야 한다');
  assert.ok(readSection.includes('id="chapterGrid"'), '장 목록 자체는 그대로 둔다');
  assert.ok(readSection.includes('id="verseBook"'), '성경 선택 상자는 그대로 둔다');
  assert.ok(readSection.includes('id="verseChapter"'), '장 선택 상자는 그대로 둔다');
  // reader.js는 지운 요소를 참조하지 않아야 한다 (유령 ID 가드).
  assert.ok(!readerJs.includes('chapterStatus'), 'reader.js에 chapterStatus 참조가 없어야 한다');
  assert.ok(!readerJs.includes('chapterProgress'), 'reader.js에 chapterProgress 참조가 없어야 한다');
  assert.ok(!readerJs.includes('readChProgressBar'), 'reader.js에 readChProgressBar 참조가 없어야 한다');
}

// --- 4-1) 증표함 필터 칩 한 줄로 합치기 ---
{
  assert.ok(html.includes('id="badgeFilterTabs"'), '증표함 필터가 한 줄로 합쳐져 있다');
  assert.ok(!html.includes('id="badgeViewTabs"'), '옛 보기 탭 줄은 없어야 한다');
  assert.ok(!html.includes('id="badgeEraTabs"'), '옛 시대 탭 줄은 없어야 한다');
  const rowStart = html.indexOf('id="badgeFilterTabs"');
  const row = html.slice(rowStart, html.indexOf('</div>', rowStart));
  const order = ['범위', '전체', '모세오경', '역사서', '지혜서', '예언서', '복음서', '사도행전', '서간', '묵시록', '권별'];
  let last = -1;
  for (const label of order) {
    const at = row.indexOf('>' + label + '<');
    assert.ok(at > last, '필터 순서: ' + label + '은 앞 칩보다 뒤에 있다');
    last = at;
  }
  assert.ok(html.includes('data-badge-view="all" data-action="resetBadgeFilters">전체</button>'), '전체 칩은 보기와 시대를 함께 전체로 되돌린다');
  assert.ok(vaultJs.includes('function resetBadgeFilters(){'), '전체 되돌리기 함수가 있다');
  assert.ok(appJs.includes('resetBadgeFilters: function(){ resetBadgeFilters(); },'), '전체 되돌리기 액션이 연결된다');
  assert.ok(vaultJs.includes('function setBadgeView(view){'), '보기 전환 함수는 그대로 둔다');
  assert.ok(vaultJs.includes('function setBadgeEra(era){'), '시대 필터 함수는 그대로 둔다');
}

// --- 4-2) 인증서함에서 증표 항목 삭제 — 인증서만 보관 ---
{
  const fnStart = vaultJs.indexOf('function rangeCertificatePlaceholderHtml(def){');
  assert.ok(fnStart >= 0, '미발급 범위 인증서 자리 함수가 있다');
  const fnText = vaultJs.slice(fnStart, vaultJs.indexOf('\nfunction ', fnStart + 1));
  assert.ok(!fnText.includes('badgeIconHtml'), '미발급 자리에는 증표 아이콘이 없어야 한다');
  assert.ok(!fnText.includes('badge-ico'), '미발급 자리에는 증표 아이콘 요소가 없어야 한다');
  assert.ok(fnText.includes('cert-placeholder-frame'), '미발급 자리는 인증서 이미지 자리(빈 틀) 형태다');
  assert.ok(fnText.includes('certificate-vault-card'), '미발급 자리는 인증서 카드 형태다');
  assert.ok(css.includes('.cert-placeholder-frame{'), '인증서 이미지 자리 CSS가 있다');
  assert.ok(css.includes('.cert-placeholder-frame-title{'), '인증서 자리 제목 CSS가 있다');
}

// --- 7) 캐시 버전과 테스트 연결 ---
assert.match(sw, /CACHE_VERSION = 'v130-logos-v2-brand'/, 'CACHE_VERSION은 v130-logos-v2-brand');
assert.ok(read('scripts/run-tests.js').includes('test/malssumgil-step10-plan-fixes.test.js'), '신규 테스트를 npm test 실행기 목록에 연결한다');

// --- 동작 테스트: vm으로 함수만 실행 ---
function extractFn(src, name) {
  const start = src.indexOf('function ' + name + '(');
  assert.ok(start >= 0, name + ' 함수를 찾을 수 있어야 한다');
  const next = src.indexOf('\nfunction ', start + 1);
  return src.slice(start, next === -1 ? undefined : next);
}

// 1) 기간 선택 상자: 하루 분량·종료일 방식이면 계산된 기간이 보인다.
{
  function fakeSelect(value) {
    const options = [
      { value: '100', textContent: '100일' },
      { value: '280', textContent: '40주간' },
      { value: '365', textContent: '1년' },
      { value: '730', textContent: '2년' },
      { value: 'custom', textContent: '직접 입력' },
    ];
    return {
      value: value || '',
      disabled: false,
      options,
      querySelector: (s) => {
        const m = s.match(/option\[value="([^"]+)"\]/);
        return m ? (options.find((o) => o.value === m[1]) || null) : null;
      },
      appendChild: (o) => { options.push(o); return o; },
    };
  }
  const els = {
    planDurationSelect: fakeSelect('365'),
    autoMode: { value: 'days' },
    autoDays: { value: '365' },
    autoPerDay: { value: '3' },
    autoEnd: { value: '' },
    start: { value: '2026-12-06' },
  };
  const ctx = {
    $: (id) => els[id] || null,
    document: { createElement: () => ({ value: '', textContent: '' }) },
    totalChapters: () => 1328,
    start: '2026-12-06',
    days: 365,
    planSkipSundays: false,
    onAutoModeChange: () => {},
  };
  vm.createContext(ctx);
  vm.runInContext(
    extractFn(plansUi, 'planComputedReadingDays') + '\n'
    + extractFn(plansUi, 'syncPlanDurationSelect') + '\n'
    + extractFn(plansUi, 'onPlanDurationSelect') + '\n'
    + extractFn(plansUi, 'setPlanDuration') + '\n',
    ctx,
  );
  // 하루 분량: 총 1328분량 / 하루 3장 = 443일.
  els.autoMode.value = 'perDay';
  ctx.syncPlanDurationSelect();
  assert.equal(els.planDurationSelect.disabled, true, '하루 분량 방식이면 기간 선택 상자는 비활성화된다');
  assert.equal(els.planDurationSelect.value, 'computed', '하루 분량 방식이면 계산된 기간 표시로 바뀐다');
  assert.equal(els.planDurationSelect.options.find((o) => o.value === 'computed').textContent, '443일', '계산된 기간은 443일로 보인다');
  assert.equal(ctx.planComputedReadingDays(), 443, '하루 3장이면 계산된 기간은 443일');
  // 계산된 기간 표시는 바꿀 값이 아니다.
  const before = els.autoDays.value;
  ctx.onPlanDurationSelect();
  assert.equal(els.autoDays.value, before, '계산된 기간을 골라도 일수가 바뀌지 않는다');
  // 종료일: 2026-12-06 ~ 2027-09-11 = 280일.
  els.autoMode.value = 'endDate';
  els.autoEnd.value = '2027-09-11';
  ctx.syncPlanDurationSelect();
  assert.equal(els.planDurationSelect.value, 'computed', '종료일 방식이면 계산된 기간 표시로 바뀐다');
  assert.equal(els.planDurationSelect.options.find((o) => o.value === 'computed').textContent, '280일', '계산된 기간은 280일로 보인다');
  // 총 일수 방식은 그대로: 365일은 1년, 목록에 없는 일수는 직접 입력.
  els.autoMode.value = 'days';
  els.autoDays.value = '365';
  ctx.syncPlanDurationSelect();
  assert.equal(els.planDurationSelect.value, '365', '1년 선택');
  assert.equal(els.planDurationSelect.disabled, false, '총 일수 방식이면 기간 선택 상자가 활성화된다');
  els.autoDays.value = '200';
  ctx.syncPlanDurationSelect();
  assert.equal(els.planDurationSelect.value, 'custom', '목록에 없는 일수는 직접 입력으로 표시한다');
}

// 3-1) 읽기 화면 계획 카드: 이름이 범위와 같으면 한 번만 보인다.
{
  function runMeta(plan) {
    const metaEl = { innerHTML: '' };
    const boxEl = { innerHTML: '', querySelector: () => null, addEventListener: () => {} };
    const ctx = {
      $: (id) => ({ readPlanMeta: metaEl, readPlanPreview: boxEl }[id] || null),
      document: { querySelector: () => null, body: { classList: { toggle: () => {} } } },
      getActivePlan: () => plan,
      planProgress: () => ({ done: 0, total: 379, pct: 0, status: '시작 가능', seq: [], backlog: [], skipped: 0, endStr: '2027년 9월 11일' }),
      planTypeLabel: () => '연대기별',
      todayItemsForPlan: () => [],
      checkBadgeAwards: () => {},
      syncBooksTypebar: () => {},
      safe: (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])),
    };
    vm.createContext(ctx);
    vm.runInContext(extractFn(preview, 'renderReadPlanPreview'), ctx);
    vm.runInContext('renderReadPlanPreview()', ctx);
    return metaEl.innerHTML;
  }
  // 이름 없이 저장한 연대기별 계획: '연대기별'이 한 번만 보인다.
  let meta = runMeta({ id: 'p1', name: '연대기별', planType: 'chrono', start: '2026-12-06', days: 240, skipSundays: true });
  assert.equal((meta.match(/연대기별/g) || []).length, 1, '이름과 범위가 같으면 한 번만 보인다');
  assert.ok(meta.includes('2026-12-06 시작'), '계획 카드에 시작일이 보인다');
  assert.ok(meta.includes('240일'), '계획 카드에 기간이 보인다');
  assert.ok(meta.includes('0/379'), '계획 카드에 진도가 보인다');
  assert.ok(meta.includes('read-plan-sub'), '기간·진도·상태는 아랫줄에 보인다');
  assert.ok(meta.includes('data-action="editSavedPlan"'), '계획 카드에 편집 버튼이 있다');
  // 이름이 따로 있으면 이름과 범위가 둘 다 보인다.
  meta = runMeta({ id: 'p2', name: '나의 첫 통독', planType: 'chrono', start: '2026-12-06', days: 240, skipSundays: true });
  assert.ok(meta.includes('나의 첫 통독'), '이름이 따로 있으면 이름이 보인다');
  assert.ok(meta.includes('연대기별'), '이름이 따로 있으면 범위도 보인다');
}

// 3-1) 순례 지도 통독 현황: 책별 행이 보인다.
{
  const boxEl = { innerHTML: '' };
  const ctx = {
    $: (id) => (id === 'statsBooksStatus' ? boxEl : null),
    // data.js가 $를 document.getElementById로 정의하므로 document도 둔다.
    document: { getElementById: (id) => (id === 'statsBooksStatus' ? boxEl : null) },
    getActivePlan: () => ({ id: 'p1', planType: 'customBooks' }),
    planProgress: () => ({
      seq: [{ book: 0, chapter: 1 }, { book: 0, chapter: 2 }, { book: 1, chapter: 1 }],
    }),
    planChapterDone: (pid, key) => key === '0:1' || key === '0:2',
    verseKey: (bi, c) => bi + ':' + c,
    checkBadgeAwards: () => {},
    readBookCertHtml: (defId, done, total) => (done >= total ? '<button type="button">인증서 보기</button>' : ''),
    safe: (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])),
  };
  vm.createContext(ctx);
  vm.runInContext(read('js/data.js'), ctx);
  vm.runInContext(extractFn(statsJs, 'renderStatsBooksStatus'), ctx);
  vm.runInContext('renderStatsBooksStatus()', ctx);
  assert.equal((boxEl.innerHTML.match(/read-book-row/g) || []).length, 2, '책별 행이 2개 보인다');
  assert.ok(boxEl.innerHTML.includes('창세기'), '첫 책은 창세기');
  assert.ok(boxEl.innerHTML.includes('탈출기'), '두 번째 책은 탈출기');
  assert.ok(boxEl.innerHTML.includes('2/2'), '창세기는 2/2');
  assert.ok(boxEl.innerHTML.includes('통독 완료'), '다 읽은 책에는 통독 완료 배지가 있다');
  assert.ok(boxEl.innerHTML.includes('인증서 보기'), '다 읽은 책에는 인증서 보기 버튼이 있다');
}

// 4-1) 전체 되돌리기 + 4-2) 인증서함 미발급 자리는 인증서 형태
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
  // 시대 필터 + 범위 보기를 건 뒤 전체로 되돌리면 86개가 보인다.
  run("setBadgeEra('pentateuch')");
  run("setBadgeView('range')");
  assert.ok(countCards(gridEl.innerHTML) < 86, '필터를 걸면 보이는 증표가 줄어든다');
  run('resetBadgeFilters()');
  assert.equal(countCards(gridEl.innerHTML), 86, '전체로 되돌리면 86개 증표가 보인다');
  assert.ok(summaryEl.textContent.includes('전체 86'), '전체로 되돌린 요약은 전체 86');
  // 인증서함: 미발급 자리는 인증서 형태(빈 틀)이고 증표 아이콘이 없다.
  run('renderCertificateVault()');
  assert.equal((vaultGridEl.innerHTML.match(/class="cert-placeholder-frame"/g) || []).length, 13, '미발급 범위 인증서 자리 13종이 보인다');
  assert.ok(!vaultGridEl.innerHTML.includes('badge-ico'), '인증서함에는 증표 아이콘이 없어야 한다');
  assert.ok(vaultGridEl.innerHTML.includes('아직 발급받지 않았습니다'), '미발급 자리에는 발급 전 문구가 있다');
}

console.log('malssumgil-step10-plan-fixes tests: OK (daily amount period, font size, home daily word place, read plan section + status moved, verse progress removed, badge filter one row, certificate vault only certificates)');
