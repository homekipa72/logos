'use strict';
// 말씀의 길 UI 변경 6단계(폰 표시·안 쓰는 기능 정리·범위별 지도·홈 계획 제거·
// 순례 만들기 단순화·계획 종류별 지도 · v122).
// 사용자가 폰(iPhone, 390px)에서 확인한 문제 6가지를 한 번에 고친다.
// (1) 읽기 화면 글자 바가 뭉치고 본문이 오른쪽에서 잘린다.
// (2) 안 쓰던 카드·책갈피·밑줄 기능이 다시 보인다.
// (3) 순례 지도가 여전히 이상하다 — 한 줄 뱀 연결을 범위별 진도 확인으로 바꾼다.
// (4) 홈 하단 순례 계획은 필요 없다 — "말씀의 길 걷기" 버튼으로 연결된다.
// (5) 순례 만들기를 단순화한다.
// (6) 계획 종류별로 다른 지도를 보여준다.
// E2E 동작은 test/ui-smoke.spec.js에서 CI가 확인한다. 390px 실측은
// Chromium(390px 뷰포트)으로 읽기 화면·지도 화면을 확인한다.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const css = require('./css-all').readCss();
const statsJs = read('js/stats.js');
const plansUi = read('js/plans-ui.js');
const homeJs = read('js/home.js');
const readerJs = read('js/reader.js');
const navJs = read('js/navigation.js');
const appJs = read('js/app.js');
const domainJs = read('js/plans-domain.js');
const storageJs = read('js/plans-storage.js');
const workerJs = read('js/worker.js');
const shelfJs = read('js/verse-shelf.js');
const sw = read('sw.js');
const pkg = read('package.json');

const readSection = html.slice(html.indexOf('<section id="read"'), html.indexOf('</section>', html.indexOf('<section id="read"')));
const homeSection = html.slice(html.indexOf('<section id="home"'), html.indexOf('<section id="read"'));
const planSection = html.slice(html.indexOf('<section id="plan"'), html.indexOf('</section>', html.indexOf('<section id="plan"')));
const statsSection = html.slice(html.indexOf('<section id="stats"'), html.indexOf('</section>', html.indexOf('<section id="stats"')));

// --- 0) 캐시 버전과 테스트 연결 ---
assert.match(sw, /CACHE_VERSION = 'v196-program-pause-records'/, 'CACHE_VERSION은 v137-map-cert-labels');
assert.ok(read('scripts/run-tests.js').includes('test/malssumgil-step6-phone-map-create.test.js'), '신규 테스트를 npm test 실행기 목록에 연결한다');

// --- 1) 읽기 화면 폰 표시: 글자 바는 한 줄, 읽기 도구 버튼은 두 줄로 풀린다 ---
// 원인: main button.alt 규칙(명시도 0,2,2)이 글꼴 바·도구 버튼 규칙(0,2,0)을
// 이겨 14px 글자·좌우 14px 여백·최소 높이 40px을 입혔고, 한 줄에 5~6개를
// 우겨넣어 글자가 넘치거나 말줄임이 됐다. Chromium 390px 실측에서 확인했다.
// 고친 것: 같은 명시도에 뒤에 두어 이기고, 글자 바는 한 줄(내용 크기대로,
// 6개 합이 390px 안에 들어간다), 도구 버튼은 두 줄(3+2)로 푼다.
// 두 줄 글자 바는 높이가 100px가 돼 아래 고정 읽기 독과 겹쳐 2행째 버튼이
// 독 뒤에 가려지므로 한 줄을 유지한다.
{
  // 글자 바: 한 줄로 들어간다. 구분선은 한 줄에서는 다시 보인다.
  // v171: 폰에서는 명조·고딕 버튼이 없어져 구분선도 함께 숨긴다.
  assert.ok(/\.read-typebar\{\s*flex-wrap:nowrap;/.test(css), '글자 바는 모바일에서 한 줄로 들어간다');
  assert.ok(css.includes('#readingFontSerifBtn, #readingFontSansBtn, .read-typebar .typebar-sep{display:none}'), '폰에서는 글자체 버튼과 구분선을 함께 숨긴다 (v171)');
  assert.ok(css.includes('main .read-typebar button.typebar-btn{'), '글자 바 버튼 규칙은 main button 규칙과 같은 명시도(0,2,2)로 뒤에 둔다');
  const typebarRule = css.slice(css.indexOf('main .read-typebar button.typebar-btn{'), css.indexOf('}', css.indexOf('main .read-typebar button.typebar-btn{')) + 1);
  assert.ok(typebarRule.includes('flex:1 0 auto'), '글자 바 버튼은 내용 크기대로 한 줄에 들어간다');
  assert.ok(typebarRule.includes('font-size:13px'), '글자 바 버튼 글자는 13px로 보인다');
  assert.ok(typebarRule.includes('padding:8px 10px'), '글자 바 버튼 여백은 한 줄에 들어가게 줄인다');
  // 7단계: 고정 읽기 독은 없앴다. 장 이동 버튼은 본문 아래에 두고 본문과 같이 스크롤된다.
  assert.ok(!html.includes('id="readDock"'), '고정 읽기 독은 화면에 남지 않는다');
  assert.ok(!html.includes('read-dock-on'), '읽기 독 표시 상태(read-dock-on)도 남지 않는다');
  assert.ok(!readerJs.includes("classList.toggle('read-dock-on'"), '스크롤 시 읽기 독을 보이는 로직은 지운다');
  assert.ok(!navJs.includes("classList.remove('read-dock-on')"), '읽기 화면 진입 시 읽기 독을 끄는 로직은 지운다');
  assert.ok(!css.includes('.read-dock{'), '읽기 독 CSS는 지운다');
  assert.ok(!/\.read-typebar \.typebar-font\{\s*flex: 0 0 auto;/.test(css), '한 줄로 우겨넣던 옛 글꼴 버튼 규칙(30px 고정)은 남지 않는다');
  // 7단계: 읽기 도구 버튼 5개는 없앴다. 도구줄 CSS도 함께 지운다.
  assert.ok(!html.includes('class="row read-select-tools'), '읽기 도구줄은 화면에 남지 않는다');
  assert.ok(!css.includes('.read-select-tools{'), '읽기 도구줄 CSS는 지운다');
  assert.ok(!css.includes('main .read-select-tools button.read-tool-btn{'), '읽기 도구 버튼 CSS는 지운다');
  // 본문: 한글 단어 단위 줄바꿈 + words 열이 컨테이너를 넘지 않게 한다.
  const wordsRule = (css.match(/\.bible-verse \.words\{[^}]*\}/g) || []).find((r) => r.includes('word-break')) || '';
  assert.ok(wordsRule.includes('word-break:keep-all'), '본문은 한글 단어 단위로 줄을 바꾼다');
  assert.ok(wordsRule.includes('overflow-wrap:anywhere'), '본문은 긴 문자열도 열 안에서 꺾는다');
  assert.ok(css.includes('grid-template-columns:36px minmax(0,1fr);'), '본문 그리드에 들어갈 자식 없는 세 번째 auto 열을 없앤다');
  assert.ok(!css.includes('grid-template-columns:36px minmax(0,1fr) auto'), '본문 그리드 auto 열은 남지 않는다');
}

// --- 2) 안 쓰는 기능 정리: 선택 바 4개만, 보관함 화면 없음, 데이터는 유지 ---
{
  const barMatch = readSection.match(/<div id="selectBar"[^>]*>([\s\S]*?)<\/div>/);
  assert.ok(barMatch, '선택 바가 있다');
  const actions = [...barMatch[1].matchAll(/<button[^>]*>([^<]+)<\/button>/g)].map((m) => m[1].trim());
  assert.deepEqual(actions, ['전체', '공유', '구절 묵상', '순례 일기', '선택 완료', '닫기'], '선택 바는 전체·공유·구절 묵상·순례 일기·선택 완료·닫기만 둔다 (v161, v192 기록 추가, v193 이름 구분)');
  assert.ok(!html.includes('data-action="openSelectedVerseCard"'), '카드 버튼은 선택 바에 남지 않는다');
  assert.ok(!html.includes('data-action="saveSelectedShelf"'), '책갈피·밑줄·메모 버튼은 선택 바에 남지 않는다');
  assert.ok(!html.includes('id="verseShelfSection"'), '보관함 섹션은 화면에 남지 않는다');
  assert.ok(!html.includes('id="verseShelfList"'), '보관함 목록은 화면에 남지 않는다');
  assert.ok(shelfJs.includes('function addVerseShelf'), '보관함 저장 함수(addVerseShelf)는 건드리지 않는다');
  assert.ok(shelfJs.includes('function saveSelectedShelf'), '보관함 저장 함수(saveSelectedShelf)는 건드리지 않는다');
  assert.ok(shelfJs.includes('persistVerseShelf()'), '보관함 저장 호출(persistVerseShelf)은 그대로 둔다');
  assert.ok(storageJs.includes('function persistVerseShelf()'), '보관함 저장 정의(persistVerseShelf)는 그대로 둔다');
  assert.ok(storageJs.includes("jget('verseShelf_v1'"), '보관 기록 데이터(verseShelf_v1)는 그대로 읽는다');
}

// --- 3) 순례 지도 → 범위별 진도: 뱀 구조 없음, 범위 카드 8개 ---
{
  assert.ok(!statsJs.includes('function pilgrimMapPositions(){'), '뱀 점 위치 함수가 없다');
  assert.ok(!statsJs.includes('function pilgrimMapPath('), '뱀 금선 경로 함수가 없다');
  assert.ok(!statsJs.includes('PILGRIM_MAP_W'), '뱀 지도 상수가 없다');
  assert.ok(statsJs.includes('function pilgrimRangeCardHtml('), '범위 카드 HTML이 있다');
  assert.ok(statsJs.includes('function pilgrimRangeProgress('), '범위 진도 계산이 있다');
  assert.ok(!css.includes('.pilgrim-svg{') && !css.includes('.pilgrim-route{') && !css.includes('.pilgrim-traveled{'), '뱀 금선 CSS가 없다');
  assert.ok(css.includes('.pilgrim-era-card{'), '범위 카드 CSS가 있다');
  assert.ok(!css.includes('.pilgrim-book-dots{'), '책 점 한 줄 CSS는 없어야 한다');
  assert.ok(statsSection.includes('id="pilgrimMapSubtitle"'), '지도 부제 자리가 있다');
  assert.ok(!statsSection.includes('id="pilgrimMapLegend"'), '범례 자리는 없어야 한다(점이 없어져서)');
  // 이정표 문구는 전체 기준 그대로 둔다.
  assert.ok(statsJs.includes("function pilgrimMilestone(current){"), '이정표 문구 함수는 그대로 둔다');
  assert.ok(statsJs.includes("return '다음 이정표 · '"), '이정표 문구는 그대로 둔다');
}

// --- 4) 홈 하단 순례 계획 제거: 히어로 버튼 하나만 남는다 ---
{
  assert.ok(!homeSection.includes('id="homePlanList"'), '홈 계획 목록은 홈에 남지 않는다');
  assert.ok(!homeSection.includes('id="homeHint"'), '홈 계획 목록 안내 문구는 홈에 남지 않는다');
  assert.ok(!homeSection.includes('home-plan-card'), '홈 계획 카드는 홈에 남지 않는다');
  assert.ok(!homeSection.includes('id="homeHeroPlanBtn"'), 'v195: 진입 화면 아래 이전 메인 대표 버튼은 없다');
  assert.ok(!homeSection.includes('id="homeTodayCta"'), 'v195: 진입 화면 아래 오늘의 순례 블록은 없다');
  assert.ok(!plansUi.includes('function renderHomePlans'), '홈 계획 목록 렌더 함수는 지운다');
  assert.ok(!homeJs.includes('renderHomePlans'), 'dashboard()에서 홈 계획 목록을 그리지 않는다');
  assert.ok(!readerJs.includes('renderHomePlans'), '읽기 화면에서 홈 계획 목록을 그리지 않는다');
  assert.ok(!appJs.includes('renderHomePlans'), '계정 전환 재로딩에서 홈 계획 목록을 그리지 않는다');
  assert.ok(!css.includes('.home-plan-list{'), '홈 계획 목록 CSS는 지운다');
  assert.ok(!css.includes('.home-plan-card'), '홈 계획 카드 CSS는 지운다');
  // 계획 데이터·관리 기능은 그대로 둔다.
  assert.ok(plansUi.includes('function renderSavedPlans'), '저장된 말씀의 길 목록(계획 화면)은 그대로 둔다');
  assert.ok(plansUi.includes('function savePlan'), '계획 저장은 그대로 둔다');
  assert.ok(plansUi.includes('function deleteSavedPlan'), '계획 삭제는 그대로 둔다');
}

// --- 5) 순례 만들기 단순화 (설계 2-1번) ---
{
  // 5a) 범위 선택지는 보이는 것 두 개만: 전체통독·연대순 통독.
  const selectMatch = planSection.match(/<select id="planType"[^>]*>([\s\S]*?)<\/select>/);
  assert.ok(selectMatch, '범위 select가 있다');
  const visible = [...selectMatch[1].matchAll(/<option value="([^"]+)"([^>]*)>([^<]+)<\/option>/g)]
    .filter((m) => !/hidden/.test(m[2]))
    .map((m) => [m[1], m[3]]);
  assert.deepEqual(visible, [['all', '전체통독'], ['chrono', '연대순 통독']], '보이는 선택지는 전체통독·연대순 통독 두 개만');
  // 옛 종류 hidden 옵션도 삭제했다. 이미 저장된 옛 종류 계획은 편집 시 확인창을
  // 거쳐 전환하고, 분량 생성·라벨 맵은 건드리지 않는다.
  assert.ok(!selectMatch[1].includes('value="custom"'), '옛 시대 선택 hidden 옵션은 없다');
  assert.ok(!selectMatch[1].includes('value="customBooks"'), '옛 개별 선택 hidden 옵션은 없다');
  assert.ok(domainJs.includes("ot:'구약',nt:'신약',chrono:'연대순 통독',psalms:'시편',gospels:'복음서',custom:'연대순 통독',customBooks:'개별 선택'"), 'plans-domain.js 라벨 맵은 연대순 통독으로 통일한다');
  assert.ok(workerJs.includes("if (planType === 'ot')"), 'worker.js 분량 생성(구약)은 그대로 둔다');
  assert.ok(workerJs.includes("else if (planType === 'gospels')"), 'worker.js 분량 생성(복음서)은 그대로 둔다');
  assert.ok(workerJs.includes("var useChrono = (planType === 'chrono' || planType === 'custom')"), 'worker.js 분량 생성(연대순)은 그대로 둔다');
  // 5b) 시대 선택(12시대 체크박스)·개별 선택 패널은 만들기 화면에서 삭제했다.
  assert.ok(!planSection.includes('id="customPeriods"'), '시대 선택 패널은 없다');
  assert.ok(!planSection.includes('id="customBooksPanel"'), '개별 선택 패널은 없다');
  assert.ok(!planSection.includes('id="rangePreview"'), '개별 선택 전용 미리보기는 없다');
  assert.ok(!plansUi.includes('function renderPeriodChecks'), '시대 고르기 렌더 함수는 삭제한다');
  assert.ok(!plansUi.includes('function renderBookChecks'), '책 고르기 렌더 함수는 삭제한다');
  assert.ok(!plansUi.includes('function selectAllCustomBooks'), '개별 선택 빠른 선택 함수는 삭제한다');
  assert.ok(!plansUi.includes('function renderRangePreview'), '범위 미리보기 함수는 삭제한다');
  // 5c) 연대순 안내 문구는 연대순 선택 시에만 보인다.
  assert.ok(planSection.includes('id="chronoInfoCard" class="card hidden"') || planSection.includes('<div class="card hidden" id="chronoInfoCard">'), '연대순 안내 카드는 기본 숨김이다');
  assert.ok(planSection.includes('연대순 통독은 아래 <b>12시대 핵심 본문</b>만 포함합니다'), '연대순 안내 문구는 "연대순 통독은 아래…"이다');
  assert.ok(plansUi.includes("classList.toggle('hidden', !(planType==='chrono'||planType==='custom'))"), '연대순 안내는 연대순(chrono·custom) 선택 시에만 보인다');
  // 5d) 기간 선택 상자: 주일 제외보다 먼저, 읽기 순서처럼 선택 상자에 4개 값만 있다 (9단계).
  assert.ok(planSection.indexOf('id="planDurationSelect"') < planSection.indexOf('id="skipSundayBtn"'), '기간 선택 상자는 주일 제외 버튼보다 먼저 있다');
  assert.ok(!planSection.includes('id="planDurationBtn"'), '기간 버튼은 없어져야 한다 (9단계)');
  assert.ok(!planSection.includes('id="planDurationMenu"'), '기간 메뉴는 없어져야 한다 (9단계)');
  const durationSelectMatch = planSection.match(/<select id="planDurationSelect"[^>]*>([\s\S]*?)<\/select>/);
  assert.ok(durationSelectMatch, '기간 선택 상자가 있다');
  assert.ok(durationSelectMatch[0].includes('data-change="onPlanDurationSelect"'), '기간 선택 상자는 onPlanDurationSelect로 연결된다');
  const durations = [...durationSelectMatch[1].matchAll(/<option value="([^"]+)"[^>]*>([^<]+)<\/option>/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(durations, [['100', '100일'], ['280', '40주간'], ['365', '1년'], ['730', '2년'], ['custom', '직접 입력']], '기간 선택 상자는 100일·40주간·1년·2년·직접 입력만 둔다');
  assert.ok(appJs.includes('onPlanDurationSelect: function(){ onPlanDurationSelect(); },'), '기간 선택 동작이 연결된다');
  // 5e) 진행 방식·읽기 순서는 다음 줄로 내린다.
  assert.ok(planSection.indexOf('id="planDurationSelect"') < planSection.indexOf('id="planPaceMode"'), '진행 방식은 기간 선택 상자보다 아래 줄에 있다');
  assert.ok(planSection.indexOf('id="planPaceMode"') < planSection.indexOf('id="planReadOrder"'), '진행 방식·읽기 순서는 같은 줄에 있다');
  const paceRowAt = planSection.lastIndexOf('<div class="row flex-wrap-gap-10 mt-10"');
  assert.ok(paceRowAt > 0 && paceRowAt < planSection.indexOf('id="planPaceMode"'), '진행 방식·읽기 순서는 별도 행으로 내린다');
  assert.ok(!planSection.slice(planSection.indexOf('id="planDurationSelect"'), planSection.indexOf('id="planPaceMode"')).includes('planPaceMode'), '진행 방식은 기간 선택 상자와 메뉴 사이에 남지 않는다');
  // data.js는 건드리지 않는다.
  assert.ok(!statsJs.includes('const books='), '지도 코드가 books를 재정의하지 않는다');
}

// --- 6) 계획 종류별 지도 + 기간 버튼 동작 (vm) ---
function extractFn(src, name) {
  const start = src.indexOf('function ' + name + '(');
  assert.ok(start >= 0, name + ' 함수를 찾을 수 있어야 한다');
  const next = src.indexOf('\nfunction ', start + 1);
  return src.slice(start, next === -1 ? undefined : next);
}
function extractBlock(src, startMarker, endMarker) {
  const start = src.indexOf(startMarker);
  assert.ok(start >= 0, startMarker + ' 를 찾을 수 있어야 한다');
  const end = endMarker ? src.indexOf(endMarker, start + startMarker.length) : src.length;
  return src.slice(start, end === -1 ? src.length : end);
}
const NAMES = ['창세기', '탈출기', '레위기', '민수기', '신명기', '여호수아기', '판관기'];
const fixtureBooks = Array.from({ length: 73 }, (_, i) => [
  NAMES[i] || ('책' + (i + 1)), 0, i === 0 ? 50 : i === 1 ? 40 : i === 2 ? 27 : 10, 'X',
]);
const fixturePeriods = [
  { id: 1, name: '초기 세계', color: '#0d9488', desc: '창조와 인류의 시작' },
  { id: 2, name: '성조 시대', color: '#6b21a8', desc: '아브라함과 계약' },
  { id: 3, name: '이집트와 탈출', color: '#dc2626', desc: '해방과 구원' },
];
const fixtureChronoRanges = [[0, 1, 11, 1], [0, 12, 50, 2], [1, 1, 40, 3]];
function fixtureChapterRead() {
  const cr = {};
  for (let c = 1; c <= 50; c++) cr['0:' + c] = true; // 창세기 완독
  for (let c = 1; c <= 5; c++) cr['1:' + c] = true; // 탈출기 5/40
  return cr;
}
function eqJson(a, b, msg) { assert.equal(JSON.stringify(a), JSON.stringify(b), msg); }
function mapCtx(extra) {
  return Object.assign({
    books: fixtureBooks,
    periods: fixturePeriods,
    chronoRanges: fixtureChronoRanges,
    chapterRead: fixtureChapterRead(),
    verseKey: (b, c) => b + ':' + c,
    unit: (bi) => (fixtureBooks[bi][3] === 'Ps' ? '편' : '장'),
    chLabel: (bi, ch) => fixtureBooks[bi][0] + ' ' + ch + (fixtureBooks[bi][3] === 'Ps' ? '편' : '장'),
    safe: (s) => String(s),
    eraLabelForBook: (bi) => {
      if (bi <= 4) return '모세오경';
      if (bi <= 20) return '역사서';
      return '시서와 지혜서';
    },
    getActivePlan: () => null,
    buildSeqForPlan: () => [],
    planProgress: () => ({ seq: [] }),
    planChapterDone: () => false,
    savedPlans: [],
    view: () => {},
    selectBook: () => {},
    selectChapter: () => {},
    renderReadPlanPreview: () => {},
    $: () => null,
  }, extra || {});
}
const MAP_FNS = [
  'pilgrimEraForBook', 'pilgrimBookDone', 'pilgrimCurrentBook', 'pilgrimBookState', 'planBookMap', 'getBookProgress',
  'pilgrimEulo', 'pilgrimMilestone', 'pilgrimFirstUnreadChapter',
  'pilgrimBookRowHtml', 'pilgrimRangeBookListHtml',
  'pilgrimChronoBookProgress', 'pilgrimChronoBookListHtml',
  'togglePilgrimRange', 'togglePilgrimPeriod',
  'pilgrimRangeProgress', 'pilgrimRangeCardHtml', 'pilgrimRangeMapInnerHtml',
  'pilgrimMapMode', 'pilgrimChronoPeriodProgress', 'pilgrimChronoPeriodLabel',
  'pilgrimChronoCardHtml', 'pilgrimChronoMapInnerHtml', 'pilgrimMapInnerHtml',
  'renderPilgrimMap', 'openPilgrimBook',
];
function loadMapFns(ctx) {
  const consts = extractBlock(statsJs, 'const PILGRIM_MAP_ROWS', 'let pilgrimSelectedBook = null;')
    + 'let pilgrimSelectedBook = null;\n';
  const fns = MAP_FNS.map((n) => extractFn(statsJs, n)).join('\n');
  vm.createContext(ctx);
  vm.runInContext(consts + fns, ctx);
  const out = {};
  for (const n of MAP_FNS) out[n] = ctx[n];
  return out;
}

// 6a) 지도 종류: 연대순(chrono·custom)은 연대순 지도, 그 외는 범위별 지도.
{
  const f = loadMapFns(mapCtx({ getActivePlan: () => ({ id: 'p1', planType: 'chrono' }) }));
  assert.equal(f.pilgrimMapMode(), 'chrono', '연대순 통독 계획이면 연대순 지도');
  const fCustom = loadMapFns(mapCtx({ getActivePlan: () => ({ id: 'p2', planType: 'custom' }) }));
  assert.equal(fCustom.pilgrimMapMode(), 'chrono', '옛 시대 선택 계획도 연대순 지도');
  const fAll = loadMapFns(mapCtx({ getActivePlan: () => ({ id: 'p3', planType: 'all' }) }));
  assert.equal(fAll.pilgrimMapMode(), 'range', '전체통독 계획이면 범위별 지도');
  const fOt = loadMapFns(mapCtx({ getActivePlan: () => ({ id: 'p4', planType: 'ot' }) }));
  assert.equal(fOt.pilgrimMapMode(), 'range', '옛 구약 계획이면 범위별 지도가 기본이다');
  const fNone = loadMapFns(mapCtx());
  assert.equal(fNone.pilgrimMapMode(), 'range', '계획이 없으면 범위별 지도가 기본이다');
  // 지도 HTML 분기: 연대순이면 시대 카드, 전체통독이면 범위 카드.
  const chronoInner = f.pilgrimMapInnerHtml(1, 1);
  assert.ok(chronoInner.includes('1. 초기 세계'), '연대순 지도에는 1시대 카드가 있다');
  assert.ok(chronoInner.includes('2. 성조 시대'), '연대순 지도에는 2시대 카드가 있다');
  assert.ok(!chronoInner.includes('pilgrim-era-card" data-era='), '연대순 지도에는 범위 카드가 없다');
  const rangeInner = fAll.pilgrimMapInnerHtml(1, 1);
  assert.ok(rangeInner.includes('모세오경'), '범위별 지도에는 모세오경 카드가 있다');
  assert.ok(!rangeInner.includes('1. 초기 세계'), '범위별 지도에는 시대 카드가 없다');
}

// 6b) 연대순 시대 진도: data.js 연대순 데이터를 쓰고, 장 단위로 센다.
{
  const f = loadMapFns(mapCtx());
  // fixture: 창세기 1–50장 완독, 탈출기 1–5장 읽음.
  eqJson(f.pilgrimChronoPeriodProgress(1), { total: 11, done: 11, next: null }, '1시대(창세기 1–11장)는 11/11장 · 다음 본문 없음');
  eqJson(f.pilgrimChronoPeriodProgress(2), { total: 39, done: 39, next: null }, '2시대(창세기 12–50장)는 39/39장 · 다음 본문 없음');
  eqJson(f.pilgrimChronoPeriodProgress(3), { total: 40, done: 5, next: { book: 1, chapter: 6 } }, '3시대(탈출기)는 5/40장 · 다음 본문 탈출기 6장');
  assert.equal(f.pilgrimChronoPeriodLabel(1), '창세기 1–11장', '1시대 본문 범위 라벨');
  assert.equal(f.pilgrimChronoPeriodLabel(3), '탈출기 1–40장', '3시대 본문 범위 라벨');
  const card = f.pilgrimChronoCardHtml(fixturePeriods[2]);
  assert.ok(card.includes('3. 이집트와 탈출'), '시대 카드에 시대 이름');
  assert.ok(card.includes('5/40장 읽음'), '시대 카드에 읽은 분량');
  assert.ok(card.includes('다음 본문: <b>탈출기 6장</b>'), '시대 카드에 다음 본문');
  assert.ok(card.includes('data-action="openPilgrimBook" data-book="1"'), '시대 카드에서 이어서 읽기로 간다');
  const doneCard = f.pilgrimChronoCardHtml(fixturePeriods[0]);
  assert.ok(doneCard.includes('이 시대 본문을 모두 읽었습니다'), '다 읽은 시대는 모두 읽음 문구');
  assert.ok(!doneCard.includes('이어서 읽기'), '다 읽은 시대에는 이어서 읽기 버튼이 없다');
}

// 6c) 기간 버튼 동작: 펼치기·선택·라벨 동기화 (가짜 DOM).
{
  function fakeEl(value) {
    const classes = new Set();
    return {
      value: value || '',
      textContent: '',
      classList: {
        toggle: (c) => { if (classes.has(c)) { classes.delete(c); return false; } classes.add(c); return true; },
        add: (c) => classes.add(c),
        remove: (c) => classes.delete(c),
        contains: (c) => classes.has(c),
      },
      attrs: {},
      setAttribute: function (k, v) { this.attrs[k] = v; },
      getAttribute: function (k) { return this.attrs[k]; },
    };
  }
  const els = {
    planDurationSelect: fakeEl('365'),
    autoMode: fakeEl('days'),
    autoDays: fakeEl('365'),
    autoPerDay: fakeEl('3'),
    autoEnd: fakeEl(''),
  };
  const calls = [];
  els.autoDays.focus = () => calls.push('focusAutoDays');
  const ctx = {
    $: (id) => els[id] || null,
    planSkipSundays: false,
    onAutoModeChange: () => calls.push('onAutoModeChange'),
    // 10단계: 하루 분량·종료일 방식의 계산된 기간을 보여주므로 총 분량이 필요하다.
    totalChapters: () => 1328,
    start: '2026-12-06',
    days: 365,
  };
  vm.createContext(ctx);
  vm.runInContext(
    extractFn(plansUi, 'calendarDaysInclusive') + '\n'
    + extractFn(plansUi, 'planComputedReadingDays') + '\n'
    + extractFn(plansUi, 'syncPlanDurationSelect') + '\n'
    + extractFn(plansUi, 'onPlanDurationSelect') + '\n'
    + extractFn(plansUi, 'setPlanDuration') + '\n',
    ctx,
  );
  // 40주간 선택: 총 일수 방식 + 280일, 선택 상자에 280이 보인다.
  els.planDurationSelect.value = '280';
  ctx.onPlanDurationSelect();
  assert.equal(els.autoMode.value, 'days', '기간 선택은 총 일수 방식으로 바꾼다');
  assert.equal(els.autoDays.value, '280', '40주간은 280일로 설정된다');
  assert.ok(calls.includes('onAutoModeChange'), '기간 선택 뒤 기간 동기화를 한다');
  ctx.syncPlanDurationSelect();
  assert.equal(els.planDurationSelect.value, '280', '선택값이 선택 상자에 표시된다');
  // 라벨 동기화: 100일·1년·2년·직접 입력.
  els.autoDays.value = '100'; ctx.syncPlanDurationSelect();
  assert.equal(els.planDurationSelect.value, '100', '100일 선택');
  els.autoDays.value = '365'; ctx.syncPlanDurationSelect();
  assert.equal(els.planDurationSelect.value, '365', '1년 선택');
  els.autoDays.value = '730'; ctx.syncPlanDurationSelect();
  assert.equal(els.planDurationSelect.value, '730', '2년 선택');
  els.autoDays.value = '200'; ctx.syncPlanDurationSelect();
  assert.equal(els.planDurationSelect.value, 'custom', '목록에 없는 일수는 직접 입력으로 표시한다');
  // 직접 입력을 고르면 일수 입력란으로 이동한다.
  els.planDurationSelect.value = 'custom';
  ctx.onPlanDurationSelect();
  assert.ok(calls.includes('focusAutoDays'), '직접 입력을 고르면 일수 입력란으로 이동한다');
  // 하루 분량 방식이면 기간 선택 상자가 비활성화되고, 계산된 기간이 보인다 (10단계).
  // 총 1328분량 / 하루 3장 = 443일. 빈 칸이 되어서는 안 된다.
  els.autoMode.value = 'perDay'; ctx.syncPlanDurationSelect();
  assert.equal(els.planDurationSelect.disabled, true, '하루 분량 방식이면 기간 선택 상자는 비활성화된다');
  assert.equal(els.planDurationSelect.value, 'computed', '하루 분량 방식이면 계산된 기간 표시로 바뀐다');
  assert.equal(ctx.planComputedReadingDays(), 443, '하루 3장이면 계산된 기간은 443일');
  els.autoMode.value = 'days'; ctx.syncPlanDurationSelect();
  assert.equal(els.planDurationSelect.disabled, false, '총 일수 방식이면 기간 선택 상자가 활성화된다');
}

console.log('malssumgil-step6-phone-map-create tests: OK (phone reading, shelf removed, range map, home plan removed, create simplified, map by plan type)');
