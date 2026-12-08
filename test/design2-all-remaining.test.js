'use strict';
// 설계 2-나머지 항목(1·2·3·4·6·7번) 한꺼번에 패키지 — 항목별 동작·문구 확인.
// 5번은 v138(374a1b0)에 이미 있다. 오늘의 말씀 로딩 속도 진단은 별도 건이라
// 여기서는 날짜 기준(안 A)과 폴백만 확인한다.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const sw = read('sw.js');
const plansDomain = read('js/plans-domain.js');
const plansStorage = read('js/plans-storage.js');
const plansUi = read('js/plans-ui.js');
const appJs = read('js/app.js');
const navJs = read('js/navigation.js');
const backupJs = read('js/backup.js');
const statsJs = read('js/stats.js');
const missaJs = read('js/missa.js');
const missaApi = read('api/missa.js');
const pwaJs = read('js/pwa-install.js');
const guideJs = read('js/guide.js');

function extractFn(src, name) {
  const start = src.indexOf('function ' + name + '(');
  assert.ok(start >= 0, name + ' 함수를 찾을 수 있어야 한다');
  const next = src.indexOf('\nfunction ', start + 1);
  return src.slice(start, next === -1 ? undefined : next);
}

async function main() {
// ---------- 1번: 순례 만들기 범위 통합 ----------
{
  // 1-1 라벨 "범위" (순서는 읽기 순서 설정이라 따로 둔다).
  const planSection = html.slice(html.indexOf('<section id="plan"'), html.indexOf('</section>', html.indexOf('<section id="plan"')));
  assert.ok(planSection.includes('<label class="block">범위\n'), '2번 항목 라벨은 "범위"이다');
  assert.ok(!planSection.includes('범위/순서'), '만들기 화면에 "범위/순서"는 없다');
  // 1-3 선택지는 전체통독·연대순 통독 2개만, 옛 패널은 없다.
  const selectMatch = planSection.match(/<select id="planType"[^>]*>([\s\S]*?)<\/select>/);
  assert.ok(selectMatch, '범위 선택 상자가 있다');
  const options = [...selectMatch[1].matchAll(/<option value="([^"]+)"[^>]*>([^<]+)<\/option>/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(options, [['all', '전체통독'], ['chrono', '연대순 통독']], '선택지는 2개만');
  assert.ok(!planSection.includes('id="customPeriods"'), '시대 고르기 패널은 없다 (a)');
  assert.ok(!planSection.includes('id="customBooksPanel"'), '개별 선택 패널은 없다');
  assert.ok(!planSection.includes('id="rangePreview"'), '개별 선택 미리보기는 없다');
  // 1-2 이름 통일: 연대순 통독.
  assert.ok(planSection.includes('연대순 통독은 아래 <b>12시대 핵심 본문</b>만 포함합니다'), '안내 카드 첫 문장은 "연대순 통독은 아래…"');
  assert.ok(planSection.includes('연대순 통독 성경 목록 (12시대 · 일부 책만)'), '안내 목록 제목도 "연대순 통독"');
  assert.ok(plansDomain.includes("chrono:'연대순 통독'"), 'planTypeLabel chrono는 연대순 통독');
  assert.ok(plansDomain.includes("custom:'연대순 통독'"), 'planTypeLabel custom은 연대순 통독(낡은 계획 표시용)');
  assert.ok(plansStorage.includes("chrono:'연대순 통독'"), '이관 이름 chrono는 연대순 통독');
  assert.ok(plansStorage.includes("custom:'연대순 통독'"), '이관 이름 custom은 연대순 통독');
  // 안내 카드 조건은 그대로 chrono||custom (상위 설계도의 chrono 축소안은 정정됨).
  assert.ok(plansUi.includes("classList.toggle('hidden', !(planType==='chrono'||planType==='custom'))"), '안내 카드 조건은 chrono||custom 그대로');
  // 삭제 가드: 옛 패널 함수가 다시 살아나지 않게 한다.
  for (const name of ['renderRangePreview', 'renderPeriodChecks', 'toggleCustomPeriod', 'renderBookChecks', 'toggleCustomBook', 'selectAllCustomBooks']) {
    assert.ok(!plansUi.includes('function ' + name), name + ' 함수는 삭제한다');
    assert.ok(!appJs.includes(name), name + ' 동작은 app.js에도 없다');
  }
  assert.ok(!plansUi.includes('periodBookLabels'), 'periodBookLabels는 plans-ui에서 안 쓴다');
  assert.ok(!plansStorage.includes('periodBookLabels'), 'periodBookLabels는 삭제한다');
  assert.ok(!navJs.includes('renderRangePreview'), 'navigation.js에 미리보기 호출은 없다');
  // (ii) 편집 시 전환: 매핑표와 확인창 연결.
  assert.ok(plansUi.includes('legacyPlanTypeTarget(p.planType)'), 'editSavedPlan은 전환 목표를 매핑표로 정한다');
  assert.ok(plansUi.includes("appConfirm('이 계획은 옛 종류("), '옛 종류 편집 시 확인창을 띄운다');
  assert.ok(plansUi.includes('setPlanTypeSelectValue(editPlanType)'), '편집 폼에는 전환된 종류를 넣는다');
  assert.ok(appJs.includes('setPlanTypeSelectValue(planType)'), 'app.js 첫 진입에도 값 가드가 있다');
  assert.ok(backupJs.includes('setPlanTypeSelectValue(planType)'), 'backup.js 복원에도 값 가드가 있다');
}

// 1번 매핑표·값 가드 동작 (vm).
{
  const ctx = { $: (id) => null, appConfirm: async () => true };
  vm.createContext(ctx);
  vm.runInContext(extractFn(plansUi, 'legacyPlanTypeTarget'), ctx);
  const target = ctx.legacyPlanTypeTarget;
  assert.equal(target('custom'), 'chrono', 'custom → chrono');
  assert.equal(target('ot'), 'all', 'ot → all');
  assert.equal(target('nt'), 'all', 'nt → all');
  assert.equal(target('psalms'), 'all', 'psalms → all');
  assert.equal(target('gospels'), 'all', 'gospels → all');
  assert.equal(target('customBooks'), 'all', 'customBooks → all');
  assert.equal(target('all'), null, 'all은 전환 대상이 아니다');
  assert.equal(target('chrono'), null, 'chrono는 전환 대상이 아니다');
  // 값 가드: 없는 값이면 all로 떨어뜨린다.
  const selectEl = { options: [{ value: 'all' }, { value: 'chrono' }], value: '' };
  const ctx2 = { $: (id) => (id === 'planType' ? selectEl : null) };
  vm.createContext(ctx2);
  vm.runInContext(extractFn(plansUi, 'setPlanTypeSelectValue'), ctx2);
  ctx2.setPlanTypeSelectValue('custom');
  assert.equal(selectEl.value, 'all', '옛 종류 값이면 all로 떨어뜨린다');
  ctx2.setPlanTypeSelectValue('chrono');
  assert.equal(selectEl.value, 'chrono', '있는 값이면 그대로 둔다');
}

// 1번 낡은 종류 6개가 계속 읽힌다 (vm: buildSeqForPlan).
{
  const fixtureBooks = Array.from({ length: 73 }, (_, i) => ['책' + (i + 1), 0, i === 0 ? 50 : i === 1 ? 40 : i === 2 ? 27 : 10, 'X']);
  const fixtureChrono = [[0, 1, 11, 1], [0, 12, 50, 2], [1, 1, 40, 3]];
  const ctx = {
    books: fixtureBooks,
    chronoRanges: fixtureChrono,
    planType: 'all',
    customPeriodSet: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    customBookSet: [...Array(73).keys()],
    planSeq: [],
  };
  vm.createContext(ctx);
  vm.runInContext(extractFn(plansDomain, 'rebuildPlanSeq') + '\n' + extractFn(plansDomain, 'buildSeqForPlan') + '\n' + extractFn(plansDomain, 'totalChapters'), ctx);
  const seqFor = (p) => vm.runInContext('buildSeqForPlan(' + JSON.stringify(p) + ')', ctx);
  assert.equal(seqFor({ planType: 'custom', customPeriodSet: [1, 2] }).length, 50, 'custom 부분집합(1·2시대)은 50장만 나온다');
  assert.equal(seqFor({ planType: 'custom' }).length, 90, 'custom 기본값(12시대 전부)은 90장이다');
  assert.equal(seqFor({ planType: 'customBooks', customBookSet: [1] }).length, 40, 'customBooks 고른 책만 나온다');
  assert.equal(seqFor({ planType: 'ot' }).length, 547, 'ot는 구약 46권 전장이다');
  assert.equal(seqFor({ planType: 'nt' }).length, 270, 'nt는 신약 27권 전장이다');
  assert.equal(seqFor({ planType: 'psalms' }).length, 10, 'psalms는 시편 1권(픽스처 10장)이다');
  assert.equal(seqFor({ planType: 'gospels' }).length, 40, 'gospels는 4복음서 픽스처 장수이다');
  assert.equal(ctx.planType, 'all', 'buildSeqForPlan 뒤 전역 planType은 복원된다');
  // 라벨: 낡은 종류 이름은 그대로, chrono·custom만 연대순 통독이다.
  vm.runInContext(extractFn(plansDomain, 'planTypeLabel'), ctx);
  assert.equal(ctx.planTypeLabel('chrono'), '연대순 통독');
  assert.equal(ctx.planTypeLabel('custom'), '연대순 통독');
  assert.equal(ctx.planTypeLabel('ot'), '구약');
  assert.equal(ctx.planTypeLabel('customBooks'), '개별 선택');
}

// ---------- 2번: 날짜 시차 (안 A: 기기 로컬 기준, KST 폴백) ----------
{
  assert.ok(missaJs.includes('function missaLocalDate'), 'missaLocalDate()가 있다');
  assert.ok(!missaJs.includes('Asia/Seoul'), 'js/missa.js에 KST 기준은 없다');
  assert.ok(missaJs.includes("'/api/missa?date='+encodeURIComponent(missaLocalDate())"), '오늘은 기기 로컬 날짜로 직접 요청한다');
  assert.ok(missaJs.includes('response.status===404'), '로컬 날짜가 목록에 없으면(404) 폴백한다');
  assert.ok(missaJs.includes("'/api/missa?today=1'"), '폴백은 today=1(KST)이다');
  assert.ok(missaJs.includes('missaFallbackNote'), '폴백 안내 자리가 있다');
  assert.ok(html.includes('id="missaFallbackNote"'), '폴백 안내 요소가 index.html에 있다');
  assert.ok(missaApi.includes('needsToday'), '?date= 조회는 원문 오늘 확인을 건너뛴다');
  assert.ok(missaApi.includes("query.today === '1' || query.list === '1'"), 'today=1·list=1 때만 findToday()를 쓴다');
  assert.ok(guideJs.includes('날짜는 기기 날짜 기준입니다'), '안내 토픽 03에 날짜 기준 한 줄이 있다');
}

// 2번 동작 (vm): 로컬 날짜 요청 + 404 시 KST 폴백, 날짜가 같으면 안내 없음.
{
  function missaCtx(fetchImpl) {
    const mkEl = () => {
      const hidden = new Set();
      return { textContent: '', innerHTML: '', value: '', disabled: false, _hidden: hidden,
        classList: { add: (c) => hidden.add(c), remove: (c) => hidden.delete(c), toggle: (c, f) => { if (f) hidden.delete(c); else hidden.add(c); } },
        replaceChildren: () => {}, appendChild: () => {} };
    };
    const els = {};
    const ids = ['missaStatus', 'missaRetry', 'missaContent', 'missaFallbackNote', 'missaDate', 'missaPrev', 'missaNext', 'missaDateLabel', 'missaHeading', 'missaReadings'];
    for (const id of ids) els[id] = mkEl();
    els.missaContent._hidden.add('hidden');
    els.missaFallbackNote._hidden.add('hidden');
    const ctx = {
      $: (id) => els[id] || null,
      document: { createElement: () => mkEl() },
      fetch: fetchImpl,
      applyTextStyle: () => {},
      console,
    };
    vm.createContext(ctx);
    vm.runInContext(missaJs, ctx);
    return { ctx, els };
  }
  const z = (n) => String(n).padStart(2, '0');
  const localToday = (() => { const d = new Date(); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); })();
  const nextDay = (() => { const d = new Date(); d.setDate(d.getDate() + 1); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); })();
  const massFor = (date) => ({ mass: { date, dateLabel: date, heading: '제목', title: '제목',
    sections: [{ title: '제1독서', text: '본문입니다.', source: '이사야서 40,1' }, { title: '복음', text: '복음 본문입니다.', source: '마르코복음 1,1' }] },
    items: [{ date, dateLabel: date, title: '제목' }] });
  // missaLocalDate는 기기 로컬 연·월·일을 쓴다 (UTC·KST가 아니다).
  {
    const { ctx } = missaCtx(async () => ({ status: 200, ok: true, json: async () => massFor(localToday) }));
    assert.equal(ctx.missaLocalDate(new Date(2026, 11, 6, 20, 30, 0)), '2026-12-06', '저녁 8시 30분도 로컬 날짜 그대로이다');
    assert.equal(ctx.missaLocalDate(new Date(2026, 0, 1, 0, 5, 0)), '2026-01-01', '자정 직후도 로컬 날짜이다');
  }
  // 로컬 날짜가 목록에 있으면 폴백 안내가 안 보인다.
  {
    const seen = [];
    const { ctx, els } = missaCtx(async (url) => { seen.push(url); return { status: 200, ok: true, json: async () => massFor(localToday) }; });
    await vm.runInContext('loadMissa()', ctx);
    assert.ok(seen[0].includes('date=' + localToday), '오늘 요청은 기기 로컬 날짜이다');
    assert.ok(!seen[0].includes('today=1'), '오늘 요청은 today=1이 아니다');
    assert.equal(vm.runInContext('currentMissaDate', ctx), localToday, '보여주는 날짜는 기기 날짜이다');
    assert.ok(els.missaFallbackNote._hidden.has('hidden'), '목록에 날짜가 있으면 폴백 안내가 안 보인다');
    assert.equal(vm.runInContext('missaLoaded', ctx), true, '본문을 불러왔다');
  }
  // 로컬 날짜가 목록에 없으면(404) KST 오늘로 폴백하고 안내가 보인다.
  {
    const seen = [];
    const { ctx, els } = missaCtx(async (url) => {
      seen.push(url);
      if (url.includes('today=1')) return { status: 200, ok: true, json: async () => massFor(nextDay) };
      return { status: 404, ok: false, json: async () => ({ error: '이 날짜는 원문 목록에서 찾을 수 없습니다.' }) };
    });
    await vm.runInContext('loadMissa()', ctx);
    assert.equal(seen.length, 2, '404 뒤에 today=1 폴백 요청이 한 번 더 간다');
    assert.ok(seen[1].includes('today=1'), '두 번째 요청은 today=1이다');
    assert.equal(vm.runInContext('currentMissaDate', ctx), nextDay, '폴백 날짜를 보여준다');
    assert.ok(!els.missaFallbackNote._hidden.has('hidden'), '폴백이면 한국 날짜 기준 안내가 보인다');
    assert.equal(vm.runInContext('missaLoaded', ctx), true, '폴백 본문도 불러왔다');
  }
  // missaDateIsStale은 기기 날짜로 잰다.
  {
    const { ctx } = missaCtx(async () => ({ status: 200, ok: true, json: async () => massFor(localToday) }));
    vm.runInContext('currentMissaDate = "' + localToday + '"', ctx);
    assert.equal(ctx.missaDateIsStale(), false, '기기 오늘 날짜면 다시 안 불러온다');
    vm.runInContext('currentMissaDate = "' + nextDay + '"', ctx);
    assert.equal(ctx.missaDateIsStale(), true, '기기 날짜와 다르면 다시 불러온다');
  }
}

// ---------- 3번: 앱 설치 ----------
{
  assert.ok(pwaJs.includes("choice.outcome === 'accepted'"), '수락·거절 결과를 구분한다');
  assert.ok(pwaJs.includes('브라우저 메뉴에서 직접 설치할 수 있습니다'), '거절 뒤 수동 설치 안내를 펼친다');
  assert.ok(pwaJs.includes('function detectInstallEnv'), '브라우저별 맞춤 안내 감지가 있다');
  assert.ok(pwaJs.includes('pwaInAppBanner'), '인앱 브라우저 탈출 안내가 있다');
  assert.ok(pwaJs.includes("addEventListener('pageshow'"), 'pageshow에서 상태를 다시 확인한다');
  assert.ok(pwaJs.includes("앱으로 실행 중입니다"), '설치됨 버튼 문구는 "앱으로 실행 중입니다"이다');
  assert.ok(!pwaJs.includes("b.textContent = '이미 설치됨'"), '"이미 설치됨" 문구는 없다');
  assert.ok(html.includes('data-install-env="ios"'), 'iOS 안내가 있다');
  assert.ok(html.includes('data-install-env="mac-safari"'), 'macOS Safari 안내가 있다');
  assert.ok(html.includes('data-install-env="desktop-firefox"'), '데스크톱 Firefox 안내가 있다');
  assert.ok(html.includes('Logos를 홈 화면에 추가하면 전체 화면으로 더 편하게 사용할 수 있습니다.'), '설치 카드 주어 빠진 문구를 고친다');
}

// 3번 동작 (vm): 환경 감지 + 거절 뒤 안내 펼치기.
{
  function pwaCtx(ua) {
    const listeners = {};
    const mkEl = () => ({ textContent: '', disabled: false, hidden: true, value: '',
      dataset: {},
      classList: { add: () => {}, remove: () => {}, toggle: () => {}, contains: () => false },
      addEventListener: () => {}, querySelectorAll: () => [] });
    const els = {};
    for (const id of ['pwaInstallBtn', 'pwaInstallStatus', 'pwaInstallHelp', 'pwaInAppBanner', 'pwaInAppText', 'pwaInAppHint', 'pwaInstallHelpAllBtn', 'pwaCopyLinkBtn']) els[id] = mkEl();
    els.pwaInstallHelp.querySelectorAll = () => [];
    const windowStub = {
      matchMedia: () => ({ matches: false }),
      navigator: { userAgent: ua, standalone: false, clipboard: { writeText: async () => {} } },
      addEventListener: (name, fn) => { (listeners[name] = listeners[name] || []).push(fn); },
      setTimeout: (fn) => fn(),
    };
    const ctx = {
      window: windowStub,
      document: { getElementById: (id) => els[id] || null, readyState: 'complete', addEventListener: () => {}, hidden: false },
      navigator: windowStub.navigator,
      location: { href: 'https://example.com/' },
      console,
    };
    ctx.window.document = ctx.document;
    vm.createContext(ctx);
    vm.runInContext(pwaJs, ctx);
    return { ctx, els, listeners, windowStub };
  }
  const detect = (ua) => pwaCtx(ua).ctx.window.pwaInstallDetect(ua);
  assert.equal(detect('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1').env, 'ios', '아이폰 Safari');
  assert.equal(detect('Mozilla/5.0 (Linux; Android 14; SM-G998B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36').env, 'android-chrome', '안드로이드 Chrome');
  assert.equal(detect('Mozilla/5.0 (Linux; Android 14; SM-G998B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/23.0 Chrome/115.0 Mobile Safari/537.36').env, 'android-samsung', 'Samsung Internet');
  assert.equal(detect('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15').env, 'mac-safari', 'macOS Safari');
  assert.equal(detect('Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0').env, 'desktop-firefox', '데스크톱 Firefox');
  assert.equal(detect('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36').env, 'desktop-chrome', '데스크톱 Chrome');
  const kakao = detect('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 KAKAOTALK 10.0.0');
  assert.equal(kakao.inApp, true, '카카오톡 인앱 브라우저를 잡는다');
  assert.equal(kakao.inAppName, '카카오톡', '인앱 브라우저 이름을 알려준다');
  assert.equal(detect('Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Instagram 300.0.0.0').inAppName, '인스타그램', '인스타그램 인앱 브라우저를 잡는다');
  // 거절 뒤 수동 안내가 펼쳐진다.
  {
    const { ctx, els, listeners } = pwaCtx('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    const evt = { preventDefault: () => {}, prompt: () => {}, userChoice: Promise.resolve({ outcome: 'dismissed' }) };
    for (const fn of listeners.beforeinstallprompt || []) fn(evt);
    assert.equal(els.pwaInstallBtn.disabled, false, '프롬프트가 오면 버튼이 켜진다');
    await vm.runInContext('window.promptPwaInstall()', ctx);
    assert.equal(els.pwaInstallHelp.hidden, false, '거절 뒤 수동 설치 안내가 펼쳐진다');
    assert.ok(els.pwaInstallStatus.textContent.includes('이번에는 설치 안내를 닫았습니다'), '거절 뒤 상태 문구가 그대로 남는다');
    assert.equal(els.pwaInstallBtn.disabled, true, '거절 뒤 버튼은 다시 비활성화된다');
  }
}

// ---------- 4번: 백업 상태 통합 ----------
{
  assert.ok(backupJs.includes('function renderBackupStatus'), 'renderBackupStatus()가 있다');
  assert.ok(backupJs.includes('function backupStatusHtml'), '공유 표시 HTML을 한곳에서 만든다');
  assert.ok(statsJs.includes('renderBackupStatus();'), 'stats()는 공유 표시기를 부른다');
  assert.ok(navJs.includes('renderBackupStatus()'), '환경 설정 화면 진입 시 공유 표시기를 갱신한다');
  assert.ok(backupJs.includes('renderBackupStatus();'), 'JSON 내보내기 뒤에도 공유 표시기를 갱신한다');
  assert.ok(html.includes('id="settingsBackupStatus"'), '환경 설정 카드에 상태 표시 자리가 있다');
  assert.ok(html.includes('data-action="gotoSettingsBackup"'), '지도 카드에 설정으로 가는 버튼이 있다');
  assert.ok(appJs.includes('gotoSettingsBackup: function'), '설정으로 가는 동작이 연결된다');
  assert.ok(html.includes('#syncStatus는 상태 표시가 아니라'), '#syncStatus는 동작 결과 메시지임을 주석으로 밝힌다');
}

// 4번 동작 (vm): 두 곳이 같은 상태를 보인다.
{
  function runStatus(store, cloudState, lastSync) {
    const mapEl = { innerHTML: '' };
    const settingsEl = { innerHTML: '' };
    const ctx = {
      store,
      $: (id) => (id === 'backupReminder' ? mapEl : id === 'settingsBackupStatus' ? settingsEl : null),
      safe: (s) => String(s),
      cloudState,
      safeStorageGet: () => lastSync,
      LAST_SYNC_KEY: 'logos_last_sync_at_v1',
      formatDate: (v) => '날짜(' + String(v).slice(0, 10) + ')',
      Date,
    };
    vm.createContext(ctx);
    vm.runInContext(extractFn(backupJs, 'backupStatusHtml') + '\n' + extractFn(backupJs, 'renderBackupStatus'), ctx);
    vm.runInContext('renderBackupStatus()', ctx);
    return { mapEl, settingsEl };
  }
  const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString();
  let r = runStatus({ lastBackupAt: '' }, { currentUser: null }, null);
  assert.equal(r.mapEl.innerHTML, r.settingsEl.innerHTML, '지도와 설정의 표시가 같다 (백업 없음)');
  assert.ok(r.mapEl.innerHTML.includes('첫 백업을 권장합니다'), '백업이 없으면 첫 백업을 권한다');
  assert.ok(r.mapEl.innerHTML.includes('계정을 연결하면 동기화 상태가 여기에 보입니다'), '계정이 없으면 연결 안내가 보인다');
  r = runStatus({ lastBackupAt: daysAgo(40) }, { currentUser: { email: 'a@b.c' } }, daysAgo(1));
  assert.ok(r.mapEl.innerHTML.includes('최신 백업이 필요합니다'), '30일 이상이면 최신 백업이 필요하다');
  assert.ok(r.mapEl.innerHTML.includes('마지막 클라우드 동기화 성공'), '계정이 있으면 동기화 성공 시각이 보인다');
  assert.ok(r.mapEl.innerHTML.includes('이 기기 기준'), 'JSON 백업은 이 기기 기준임을 밝힌다');
  r = runStatus({ lastBackupAt: daysAgo(10) }, { currentUser: null }, null);
  assert.ok(r.mapEl.innerHTML.includes('최신 백업을 권장합니다'), '7일 이상이면 최신 백업을 권장한다');
  r = runStatus({ lastBackupAt: daysAgo(2) }, { currentUser: null }, null);
  assert.ok(r.mapEl.innerHTML.includes('최근 백업이 완료되었습니다'), '최근 백업이면 완료 문구가 보인다');
  assert.equal(r.mapEl.innerHTML, r.settingsEl.innerHTML, '지도와 설정의 표시가 같다 (백업 있음)');
}

// ---------- 6번: 영어 눈썹글 ----------
{
  for (const eyebrow of ['BIBLE READER', 'READING PLAN', 'LECTIO DIVINA', 'SIGNS ALONG THE WAY', 'YOUR JOURNEY', 'LOGOS GUIDE', 'PREFERENCES', 'ADMINISTRATION', 'CERTIFICATE NUMBERS', 'OPTIONAL ACCOUNT', 'VERSE MEDITATION']) {
    assert.ok(!html.includes(eyebrow), '눈썹글 ' + eyebrow + '은 없다');
    assert.ok(!guideJs.includes(eyebrow), '가이드에 ' + eyebrow + '은 없다');
  }
  assert.ok(!guideJs.includes('START HERE'), '가이드 kicker START HERE는 없다');
  assert.ok(!guideJs.includes('EXPLORE LOGOS'), '가이드 kicker EXPLORE LOGOS는 없다');
  assert.ok(!guideJs.includes('VERBUM VITAE'), '라틴어 VERBUM VITAE는 없다');
  assert.ok(html.includes('<div class="eyebrow">매일미사</div>'), '한글 눈썹글 매일미사는 남는다');
  assert.ok(html.includes('순례의 증표'), '한글 눈썹글 순례의 증표는 남는다');
  assert.ok(!plansUi.includes('READING PLAN'), '계획 카드 미리보기의 영어 눈썹글도 없다');
  assert.ok(html.includes('Logos'), 'Logos 브랜드는 남는다');
}

// ---------- 7번: 말씀의 길 안내 ----------
{
  assert.ok(html.includes('<h1 class="h1" tabindex="-1" id="guidePageTitle">말씀의 길 안내</h1>'), '화면 H1은 말씀의 길 안내이다');
  assert.ok(html.includes('<button type="button" data-v="guide">말씀의 길 안내</button>'), '사이드 네비는 말씀의 길 안내이다');
  assert.ok(html.includes('<span class="nav-label">말씀의 길 안내</span>'), '하단 네비는 말씀의 길 안내이다');
  assert.ok(html.includes('>말씀의 길 안내</button>'), '홈 버튼도 말씀의 길 안내이다');
  assert.ok(!html.includes('사용방법'), 'index.html에 "사용방법"은 없다');
  assert.ok(!guideJs.includes('사용방법'), 'guide.js에 "사용방법"은 없다');
  assert.ok(!guideJs.includes('Logos 사용 안내'), 'guide.js에 "Logos 사용 안내"는 없다');
}

// 7번 토픽 순서·이름 (vm: guide.test.js와 같은 가짜 브라우저).
{
  const host = { innerHTML: '', querySelector: (sel) => (sel === '.guide-heading' ? { focus() {}, setAttribute() {} } : null) };
  const windowStub = {
    matchMedia: () => ({ matches: false }),
    setTimeout: (fn) => fn(),
    view: (id) => { if (id === 'guide' && windowStub.renderGuide) windowStub.renderGuide(); },
    toast: () => {},
  };
  const documentStub = {
    getElementById: (id) => (id === 'guideContent' ? host : id === 'guideTopics' ? { scrollIntoView: () => {} } : id === 'guideTopicsHeading' ? { focus() {}, id: 'guideTopicsHeading' } : { scrollIntoView() {}, focus() {} }),
    querySelectorAll: () => [],
  };
  const ctx = { window: windowStub, document: documentStub, console, String, Array };
  vm.createContext(ctx);
  vm.runInContext(guideJs, ctx);
  const topics = ctx.window.logosGuideTopics;
  assert.deepEqual([...topics.map((t) => t.id)], ['reading-plan', 'bible-reading', 'daily-word', 'statistics', 'badges', 'meditation', 'backup-sync', 'app-settings'], '토픽 순서는 만들기 → 걷기 → 오늘의 말씀 → 지도 → 인증 → 노트 → 백업 → 설치이다');
  assert.deepEqual([...topics.map((t) => t.number)], ['01', '02', '03', '04', '05', '06', '07', '08'], '토픽 번호는 01~08이다');
  assert.deepEqual([...topics.map((t) => t.title)], ['순례 만들기', '말씀의 길 걷기', '오늘의 말씀', '나의 순례 지도', '말씀의 길 인증', '말씀의 길 노트', '기록 백업과 동기화', '앱 설치와 환경 설정'], '토픽 제목이 새 순서에 맞는다');
  for (const topic of topics) assert.ok(topic.steps.length >= 3 && topic.steps.length <= 5, topic.id + ' 단계는 3~5개이다');
  assert.ok(host.innerHTML.includes('말씀의 길 안내'), '안내 홈 H2는 말씀의 길 안내이다');
  assert.ok(host.innerHTML.includes('기능별 안내'), '섹션 제목은 기능별 안내이다');
  assert.ok(host.innerHTML.includes('말씀의 길을 처음 사용하시나요?'), '처음 안내 문구는 말씀의 길 기준이다');
  assert.ok(host.innerHTML.includes('오늘의 말씀 읽기'), '처음 시작 3단계는 오늘의 말씀 읽기이다');
  assert.ok(host.innerHTML.includes('나의 순례 지도 확인'), '처음 시작 4단계는 순례 지도 확인이다');
  assert.ok(!host.innerHTML.includes('오늘의 성경 읽기'), '옛 화면 이름 오늘의 성경 읽기는 없다');
  assert.ok(!host.innerHTML.includes('인증과 통계 확인하기'), '옛 화면 이름 인증과 통계는 없다');
  ctx.window.openGuideTopic('statistics');
  assert.ok(host.innerHTML.includes('말씀의 길 안내 전체 보기'), '상세 뒤로 버튼은 말씀의 길 안내 전체 보기이다');
  ctx.window.openGuideTopic('badges');
  assert.ok(host.innerHTML.includes('말씀의 길 걷기로 이동해 읽음을 표시합니다'), '인증 토픽 05의 옛 화면 이름은 고쳤다');
}

// ---------- 캐시 버전·테스트 연결 ----------
assert.match(sw, /CACHE_VERSION = 'v141-design3-step1-home-button'/, 'CACHE_VERSION은 v141-design3-step1-home-button');
assert.ok(read('scripts/run-tests.js').includes('test/design2-all-remaining.test.js'), '신규 테스트를 npm test 실행기 목록에 연결한다');

console.log('design2-all-remaining tests: OK (1 plan-create, 2 local date + KST fallback, 3 install, 4 shared backup status, 6 eyebrows, 7 guide order)');
}

main().catch((err) => { console.error(err); process.exit(1); });
