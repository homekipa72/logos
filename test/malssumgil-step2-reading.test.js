'use strict';
// 말씀의 길 UI 변경 2단계(읽기 확정) — 조합형 설계도 4쪽 오늘의 말씀 보기 + 6쪽 읽기(C).
// 본문 읽기 화면을 C형 읽기 중심형으로 확정하고, 오늘의 말씀 보기 전용 화면을 만든다.
// 1단계 홈은 건드리지 않고, 3단계 순례 지도(A형)도 건드리지 않는다.
// E2E 동작은 test/ui-smoke.spec.js에서 CI가 확인한다.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const css = require('./css-all').readCss();
const missaJs = read('js/missa.js');
const missaApi = read('api/missa.js');
const readerJs = read('js/reader.js');
const settingsUi = read('js/settings-ui.js');
const appJs = read('js/app.js');
const navigationJs = read('js/navigation.js');
const readPreviewJs = read('js/read-preview.js');
const sw = read('sw.js');
const pkg = JSON.parse(read('package.json'));

const section = (id) => {
  const start = html.indexOf('<section id="' + id + '"');
  assert.ok(start >= 0, '섹션이 있어야 한다: ' + id);
  return html.slice(start, html.indexOf('</section>', start));
};
const missaSection = section('missa');
const homeSection = section('home');
const readSection = section('read');
const typebar = readSection.slice(
  readSection.indexOf('<div class="read-typebar"'),
  readSection.indexOf('</div>', readSection.indexOf('<div class="read-typebar"'))
);

// --- 1) 읽기(C): 명조 본문, 넓은 여백, 넉넉한 줄 간격 ---
assert.match(css, /\.bible-text, #bibleText\.bible-text\{[^}]*font-family:"Noto Serif KR",Georgia,serif/, '본문은 명조 기본');
assert.match(css, /\.bible-text, #bibleText\.bible-text\{[^}]*padding:6px clamp\(14px,4vw,40px\) 16px/, '본문 여백을 넓게 둔다');
assert.ok(!css.includes('line-height:1.65'), '절 행의 고정 줄 간격 1.65를 없애 설정값(기본 2.05)이 적용되게 한다');
assert.match(css, /\.bible-verse\{[^}]*line-height:inherit/, '절 행 줄 간격은 설정값을 상속한다');
const missaTextRule = css.slice(css.indexOf('.missa-reading .textpage{'), css.indexOf('}', css.indexOf('.missa-reading .textpage{')));
assert.ok(missaTextRule.includes('font-family:"Noto Serif KR",Georgia,serif'), '오늘의 말씀 본문은 명조');
assert.ok(missaTextRule.includes('line-height:2.05'), '오늘의 말씀 본문 줄 간격은 읽기 화면과 같다');
// 본문 영역(카드)에는 제목과 본문만: 안내 문구는 카드 밖으로 옮긴다.
assert.ok(readSection.includes('<p class="small read-note" id="readBodyNote">절을 누르면 읽음 표시가 저장됩니다.'), '읽음 안내 문구는 본문 카드 밖에 둔다');
assert.ok(!readSection.includes('</div><p class="small">절을 누르면'), '안내 문구가 본문 카드 안에 남아 있지 않다');

// --- 2) 글꼴 바: 크기(작게·보통·크게)와 글꼴(명조·고딕) 전환만, 하단 고정 + 가라앉기 ---
for (const action of ['data-action="nudgeFont" data-arg="-1"', 'data-action="resetFontSize"', 'data-action="nudgeFont" data-arg="1"',
  'data-action="setReadingFont" data-arg="serif"', 'data-action="setReadingFont" data-arg="sans"', 'data-action="hideReadTypebar"']) {
  assert.ok(typebar.includes(action), '글꼴 바에 있어야 한다: ' + action);
}
assert.ok(!typebar.includes('focusModeBtn'), '본문 집중은 글꼴 바에 두지 않는다');
assert.ok(!typebar.includes('selectModeBtn'), '구절 선택은 글꼴 바에 두지 않는다');
assert.ok(!typebar.includes('글꼴 선택'), '설정 화면으로 가는 글꼴 선택 버튼은 글꼴 바에 두지 않는다');
// 7단계: 읽기 도구 버튼 5개(다시 불러오기·이 책 내려받기·안 읽은 장으로·본문 집중·구절 선택)는 없앴다.
assert.ok(!html.includes('class="row read-select-tools'), '읽기 도구줄은 화면에 남지 않는다');
assert.ok(!html.includes('data-action="loadChapter"'), '다시 불러오기 버튼은 남지 않는다');
assert.ok(!html.includes('data-action="prefetchBook"'), '이 책 내려받기 버튼은 남지 않는다');
assert.ok(!html.includes('data-action="jumpToFirstUnread"'), '안 읽은 장으로 버튼은 남지 않는다');
assert.ok(!html.includes('data-action="toggleFocusMode"'), '본문 집중 버튼은 남지 않는다');
assert.ok(!html.includes('data-action="toggleSelectMode"'), '구절 선택 버튼은 남지 않는다');
// v113 동작 유지: 통독 현황이 열리면 글꼴 바가 나타나지 않는다.
assert.ok(css.includes('body.read-books-open .read-typebar{display:none}'), '현황이 열리면 글꼴 바를 숨기는 v113 동작을 유지한다');
assert.match(css, /body\.typebar-sunk \.read-typebar\{[^}]*opacity:0/, '읽는 동안 글꼴 바는 투명하게 가라앉는다');
assert.ok(css.includes('pointer-events:none'), '가라앉은 글꼴 바는 손댈 수 없게 한다');
assert.ok(readerJs.includes('function showReadTypebar()'), '글꼴 바 다시 보이기');
assert.ok(readerJs.includes('function hideReadTypebar()'), '글꼴 바 숨기기');
assert.ok(readerJs.includes('function initReadTypebarSink()'), '가라앉기 초기화');
assert.ok(readerJs.includes("addEventListener('scroll'"), '아래로 스크롤하면 가라앉는다');
assert.ok(readerJs.includes("addEventListener('pointerdown'"), '화면을 손대면 다시 나타난다');
assert.ok(navigationJs.includes('showReadTypebar()'), '읽기 화면에 들어가면 글꼴 바를 보여준다');
assert.ok(!readPreviewJs.includes('showReadTypebar'), '통합 4단계: 삭제한 동기화 함수와 함께 글꼴 바 다시 보이기 호출도 읽기 미리보기에서 사라진다 (읽기 화면 진입은 navigation.js가 맡는다)');
// 글꼴 전환은 기존 설정 키를 그대로 쓴다 (다음 장과 오늘의 말씀 보기에도 이어진다).
assert.ok(settingsUi.includes('function setReadingFont(kind)'), '명조·고딕 전환');
assert.ok(settingsUi.includes('function resetFontSize()'), '글자 보통 크기');
assert.ok(settingsUi.includes('function syncReadingFontButtons'), '명조·고딕 버튼 상태 표시');
assert.ok(settingsUi.includes("document.querySelectorAll('#missaReadings .textpage')"), '오늘의 말씀 본문에도 같은 글꼴 설정을 적용한다');
for (const action of ['setReadingFont:', 'resetFontSize:', 'hideReadTypebar:', 'backFromMissa:']) {
  assert.ok(appJs.includes(action), 'app.js ACTIONS에 있어야 한다: ' + action);
}

// --- 3) 오늘의 말씀 보기 (B 확장): 전용 화면, 제1독서·화답송·복음, 출처 → 본문 ---
assert.ok(missaSection.indexOf('‹ 서재') < missaSection.indexOf('<h1'), '맨 위에 돌아가기가 있다');
assert.ok(missaSection.includes('data-action="navBack"'), '돌아가기는 뒤로 가기와 같은 동작');
assert.ok(missaSection.includes('오늘의 전례독서와 복음 · 매일미사'), '화면 설명은 오늘의 전례독서와 복음');
assert.ok(missaSection.includes('id="missaRetry"'), '다시 시도 버튼을 둔다');
assert.ok(missaSection.includes('id="missaPrev"'), '날짜 이동(이전)을 둔다');
assert.ok(missaSection.includes('id="missaToday"'), '오늘 버튼을 둔다');
assert.ok(!homeSection.includes('missaReadings'), '홈에는 본문을 싣지 않는다');
assert.ok(!homeSection.includes('bibleText'), '홈에는 본문을 싣지 않는다');
assert.ok(missaJs.includes("const MISSA_READING_TITLES=['제1독서','제2독서','화답송','복음']"), '전례독서와 복음만 표시한다');
assert.ok(missaJs.indexOf('missa-reading-label') < missaJs.indexOf('missa-reading-source'), '표시 순서: 구분 라벨 → 출처');
assert.ok(missaJs.indexOf('missa-reading-source') < missaJs.indexOf("textpage reading-text"), '표시 순서: 출처 → 본문');
assert.ok(missaJs.includes("setMissaStatus('오늘의 말씀을 불러오지 못했습니다."), '불러오기 실패 안내는 설계도 문구 그대로');
assert.ok(missaJs.includes('function missaDateIsStale()'), '날짜가 바뀌면 다시 불러온다');
assert.ok(missaJs.includes('applyTextStyle()'), '오늘의 말씀 본문도 읽기 화면과 같은 글꼴 설정을 쓴다');
assert.ok(missaApi.includes('function extractMissaSource(text)'), '출처는 API 파서에서 본문 앞줄로부터 분리한다');
assert.ok(missaApi.includes('sections.push({ title, text: parsed.body, source: parsed.source })'), '파서 계약에 source를 더한다');
assert.ok(navigationJs.includes('history.pushState({logosView:viewId,logosSub:sub||null,logosIndex:navIndex}'), '화면 전환을 뒤로 가기 기록에 남긴다 (v169 일반화)');
assert.ok(navigationJs.includes("addEventListener('popstate'"), '기기 뒤로 가기도 홈으로 돌아간다');
assert.ok(navigationJs.includes('missaDateIsStale()'), '날짜가 바뀌면 오늘의 말씀을 다시 불러온다');

// --- 4) 1단계 홈은 건드리지 않는다 ---
assert.ok(!read('js/home.js').includes('missaReadings'), 'home.js는 오늘의 말씀 보기를 만지지 않는다');
// v198: 말씀의 길·연대순 상단 메뉴와 돌아가기 라벨에 순례 지도가 들어간다(승인 설계).
assert.ok(navigationJs.includes("stats:'순례 지도'"), '순례 지도 돌아가기 라벨 (v198)');

// --- 5) 배포: 캐시 버전은 2단계용으로 올린다 (2단계b v117처럼 뒤 단계에서 또 올려도 된다) ---
// (모듈화 3차: 버전 이름이 malssumgil-step 형식이 아닐 수도 있어 접미사는 묻지 않는다.)
// v130부터 13x대라 패턴을 1[12]에서 1[23]으로 넓혔다 (v120-v139 허용).
// v140부터 14x대라 패턴을 1[23]에서 1[2345]로 넓혔다 (v120-v149 허용).
assert.match(sw, /const CACHE_VERSION = 'v(1[2-9]\d|[2-9]\d\d)-/, 'CACHE_VERSION은 2단계(v116) 이후 단계 버전이어야 한다');
assert.ok(read('scripts/run-tests.js').includes('test/malssumgil-step2-reading.test.js'), 'npm test 실행기 목록에 2단계 테스트를 연결한다');

console.log('malssumgil step2 reading tests: OK');
