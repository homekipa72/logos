'use strict';
// 말씀의 길 UI 변경 7단계(버튼 통일·읽기 화면 정리·홈 오늘의 말씀 숨기기·사용방법 안내 · v123).
// 사용자가 확인한 문제 4가지를 한 번에 고친다.
// (1) 버튼 이름이 길고 크기가 들쭉날쭉하다 — 역할별(주·보조·위험·상태·알약 동작)로 통일한다.
// (2) 읽기 화면 도구 버튼 5개를 없애고, 장 이동 버튼을 본문 아래로 옮긴다.
//     이 장 완료를 누르면 다음 장으로 넘어가 넘어간 본문의 맨 위로 이동한다.
// (3) 홈 오늘의 말씀 섹션은 숨긴다 — 매일미사는 말씀 탭에서 연다.
// (4) 메인 화면에 사용방법 안내 버튼을 달고, 안내문을 지금 상황에 맞게 고친다.
// E2E 동작은 test/ui-smoke.spec.js에서 CI가 확인한다. 390px 실측은
// Chromium(390px 뷰포트)으로 읽기 화면·홈 화면을 확인한다.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const css = require('./css-all').readCss();
const appJs = read('js/app.js');
const readerJs = read('js/reader.js');
const navJs = read('js/navigation.js');
const verseSelJs = read('js/verse-selection.js');
const vaultJs = read('js/certificate-vault.js');
const guideJs = read('js/guide.js');
const sw = read('sw.js');
const pkg = read('package.json');

const readSection = html.slice(html.indexOf('<section id="read"'), html.indexOf('</section>', html.indexOf('<section id="read"')));
const homeSection = html.slice(html.indexOf('<section id="home"'), html.indexOf('</section>', html.indexOf('<section id="home">')));

// --- 0) 캐시 버전과 테스트 연결 ---
assert.match(sw, /CACHE_VERSION = 'v141-design3-step1-home-button'/, 'CACHE_VERSION은 v137-map-cert-labels');
assert.ok(read('scripts/run-tests.js').includes('test/malssumgil-step7-buttons-guide.test.js'), '신규 테스트를 npm test 실행기 목록에 연결한다');

// --- 1) 버튼 역할별 통일: main button 규칙(명시도 0,2,2)에 지던 작은 버튼 규칙을 같은 명시도로 뒤에 둔다 ---
// 원인: main button:not(.alt):not(.chip)과 main button.alt:not(.chip)이
// min-height 40px·padding 10px 14px·14px를 입혀, 알약·작은 버튼 규칙(0,1,0~1,1)을
// 이겼다. 그래서 "발급 가능" span은 12px 알약인데 "인증서 발급하기" button은
// 40px 주 버튼 크기로 커졌다. 5단계 점 타원과 같은 원인이다.
{
  // 알약 버튼: :not(.alt)로 명시도(0,2,2)까지 올려 뒤에 두어 이긴다.
  // (7단계의 main button.badge-cert-chip(0,1,2)은 전역 규칙(0,2,2)에 져서
  // 40px·10px 14px가 먹혔고, 금색 알약이 배지보다 크게 보였다. 8단계에서 고친다.)
  assert.ok(css.includes('main button.badge-cert-chip:not(.alt){'), '알약 버튼 규칙은 :not(.alt)로 명시도 0,2,2까지 올린다');
  const chipRule = css.slice(css.indexOf('main button.badge-cert-chip:not(.alt){'), css.indexOf('}', css.indexOf('main button.badge-cert-chip:not(.alt){')) + 1);
  assert.ok(chipRule.includes('min-height:0'), '알약 버튼은 최소 높이를 0으로 한다');
  assert.ok(chipRule.includes('padding:1px 8px'), '알약 버튼 여백은 배지와 같다');
  assert.ok(chipRule.includes('font-size:.72rem'), '알약 버튼 글자는 배지와 같다');
  // 8단계: span(상태 표시)은 초록 테두리 그대로, button(동작)은 노란색 테두리 알약이다 (금색 채움 아님).
  const chipColorRule = css.slice(css.indexOf('main button.badge-cert-chip.read-cert-ready,'), css.indexOf('}', css.indexOf('main button.badge-cert-chip.read-cert-ready,')) + 1);
  assert.ok(chipColorRule.includes('background:transparent'), '알약 동작 버튼은 채움이 없다');
  assert.ok(chipColorRule.includes('color:var(--gold-text)'), '알약 동작 버튼은 노란색 글자이다');
  assert.ok(css.includes('main button.badge-cert-chip.read-cert-done'), '알약 보기 버튼도 노란색 테두리 규칙이 있다');
  // 작은 버튼: btn-compact*도 같은 원인으로 40px이 되던 것을 고친다.
  assert.ok(css.includes('main button.btn-compact{min-height:32px'), '작은 버튼은 32px 높이가 먹힌다');
  assert.ok(css.includes('main button.btn-compact-sm{min-height:30px'), '작은 버튼(sm)은 30px 높이가 먹힌다');
  assert.ok(css.includes('main button.btn-compact-xs{min-height:28px'), '작은 버튼(xs)은 28px 높이가 먹힌다');
  // 묵상 노트 버튼: .note-actions 규칙(0,2,0)도 main alt 규칙에 지던 것을 고친다.
  assert.ok(css.includes('main .note-actions button.note-btn{'), '묵상 노트 버튼 규칙은 main alt 규칙과 같은 명시도로 뒤에 둔다');
  // 작은 인라인 버튼: pad-2-8-sm도 같은 원인으로 40px이 되던 것을 고친다.
  assert.ok(css.includes('main button.alt.pad-2-8-sm{min-height:28px'), '작은 인라인 버튼은 28px 높이가 먹힌다');
  // 위험 버튼: button.alt 규칙에 져서 빨간색이 안 먹히던 것을 고친다.
  assert.ok(css.includes('main button.alt.danger-border{color:#b42318'), '위험 버튼은 빨간색이 먹힌다');
  // 구절 선택 바 버튼: 주 버튼과 같은 14px로 맞춘다.
  const copybarRule = css.slice(css.indexOf('#selectBar button,'), css.indexOf('}', css.indexOf('#selectBar button,')) + 1);
  assert.ok(copybarRule.includes('font-size:14px'), '선택 바 버튼 글자는 주 버튼과 같은 14px이다');
  // 버튼 이름 단순화: 라벨만 바꾼다 (ID·action 이름은 그대로 둔다).
  assert.ok(html.includes('id="btnBackHome" data-action="exitReading" data-arg="home">홈으로</button>'), '읽기 화면 뒤로 가기(홈)는 "홈으로"다');
  assert.ok(html.includes('id="btnBackPlan" data-action="exitReading" data-arg="plan">계획으로</button>'), '읽기 화면 뒤로 가기(계획)는 "계획으로"다');
  assert.ok(!html.includes('data-action="exitReading" data-arg="home">말씀의 길</button>'), '똑같은 "말씀의 길" 라벨 두 개는 남지 않는다');
  assert.ok(vaultJs.includes('>인증서 발급 대기</button>'), '인증서 발급 대기 버튼 라벨은 "인증서 발급 대기"이다');
  assert.ok(!vaultJs.includes('인증서 발급하기'), '"인증서 발급하기" 옛 라벨은 남지 않는다');
  // 상태 표시(발급 가능) span은 없애고 동작 버튼 하나만 둔다.
  assert.ok(!vaultJs.includes('>발급 가능</span>'), '발급 가능 상태 표시는 없앤다 (버튼 하나만 남긴다)');
}

// --- 2) 읽기 화면: 도구 버튼 5개 삭제 + 장 이동 버튼 본문 아래 + 완료 시 다음 장 자동 이동 ---
{
  // 2a) 도구 버튼 5개와 고정 독·본문 집중 종료 버튼이 없다.
  for (const action of ['loadChapter', 'prefetchBook', 'jumpToFirstUnread', 'toggleFocusMode', 'toggleSelectMode']) {
    assert.ok(!html.includes('data-action="' + action + '"'), '읽기 화면에 남지 않아야 한다: ' + action);
  }
  assert.ok(!html.includes('id="readDock"'), '고정 읽기 독은 화면에 남지 않는다');
  assert.ok(!html.includes('id="exitFocusBtn"'), '본문 집중 종료 버튼은 화면에 남지 않는다');
  assert.ok(!html.includes('class="row read-select-tools'), '읽기 도구줄은 화면에 남지 않는다');
  assert.ok(!html.includes('read-dock-on'), '읽기 독 표시 상태는 HTML에 남지 않는다');
  assert.ok(!readerJs.includes('function jumpToFirstUnread'), '안 읽은 장으로 함수는 지운다');
  assert.ok(!readerJs.includes('function prefetchBook'), '이 책 내려받기 함수는 지운다');
  assert.ok(!readerJs.includes('function toggleFocusMode'), '본문 집중 함수는 지운다');
  assert.ok(!readerJs.includes('read-dock-on'), '읽기 독 표시 로직은 지운다');
  assert.ok(!navJs.includes('read-dock-on'), '읽기 화면 진입 시 읽기 독 로직은 지운다');
  assert.ok(!appJs.includes('let focusMode'), '본문 집중 상태 변수는 지운다');
  for (const entry of ['toggleFocusMode: function', 'toggleSelectMode: function', 'prefetchBook: function', 'jumpToFirstUnread: function', 'loadChapter: function']) {
    assert.ok(!appJs.includes(entry), 'app.js ACTIONS에서 지운다: ' + entry);
  }
  // 구절 선택 함수는 E2E(test/ui-smoke.spec.js)가 복사 기능을 직접 구동할 때 쓰므로 둔다.
  assert.ok(verseSelJs.includes('function toggleSelectMode(force)'), '구절 선택 함수는 E2E 복사 테스트용으로 둔다');

  // 2b) 장 이동 버튼: DOM 순서는 본문 뒤 그대로 두고, CSS로 화면 하단 중앙에 떠 있게 한다 (8단계).
  // 7단계의 본문 아래 배치를 되돌린다. 스크롤해도 계속 보인다.
  const bibleTextAt = readSection.indexOf('id="bibleText"');
  const navAt = readSection.indexOf('read-nav-bottom');
  assert.ok(bibleTextAt > 0 && navAt > bibleTextAt, '장 이동 줄은 본문(bibleText)보다 아래에 있다');
  const navRow = readSection.slice(navAt, readSection.indexOf('</div>', navAt));
  assert.ok(navRow.includes('id="readNavFloat"'), '장 이동 줄은 플로팅 막대이다');
  assert.ok(navRow.includes('id="btnPrevCh"'), '플로팅 줄에 이전 장 버튼이 있다');
  assert.ok(navRow.includes('id="btnMarkCh"'), '플로팅 줄에 이 장 완료 버튼이 있다');
  assert.ok(navRow.includes('id="btnNextCh"'), '플로팅 줄에 다음 장 버튼이 있다');
  assert.ok(navRow.includes('data-action="moveChapter" data-arg="-1"'), '이전 장은 moveChapter(-1)이다');
  assert.ok(navRow.includes('data-action="markChapter"'), '이 장 완료는 markChapter이다');
  assert.ok(navRow.includes('data-action="moveChapter" data-arg="1"'), '다음 장은 moveChapter(1)이다');
  assert.ok(readSection.indexOf('id="btnPrevCh"') > bibleTextAt, '이전 장 버튼은 본문보다 아래에 있다');
  assert.ok(readSection.indexOf('id="btnMarkCh"') > bibleTextAt, '이 장 완료 버튼은 본문보다 아래에 있다');
  assert.ok(readSection.indexOf('id="btnNextCh"') > bibleTextAt, '다음 장 버튼은 본문보다 아래에 있다');
  const navCss = css.slice(css.indexOf('.read-nav-bottom{'), css.indexOf('}', css.indexOf('.read-nav-bottom{')) + 1);
  assert.ok(navCss.includes('position:fixed'), '장 이동 줄은 고정 위치이다');
  assert.ok(navCss.includes('left:50%'), '장 이동 줄은 화면 중앙에 있다');
  assert.ok(navCss.includes('transform:translateX(-50%)'), '장 이동 줄은 중앙 정렬이다');
  assert.ok(navCss.includes('bottom:calc(72px'), '장 이동 줄은 하단 네비보다 위에 있다');
  assert.ok(css.includes('@media(min-width:761px){\n  .read-nav-bottom{bottom:16px}'), '데스크톱에서는 화면 하단 16px에 둔다');
  assert.ok(css.includes('body.read-mode .read-typebar{bottom:80px}'), '글자 바는 플로팅 바보다 위에 있다');

  // 2c) moveChapter는 이동 여부를 돌려주고, 장을 옮긴 뒤 본문 맨 위로 이동한다 (vm).
  assert.ok(readerJs.includes('function scrollToChapterTop(){'), '본문 맨 위 이동 함수가 있다');
  assert.ok(readerJs.includes('p.then(scrollToChapterTop)'), '장 이동 뒤 본문 맨 위로 이동한다');
  assert.ok(readerJs.includes('if(nowDone) moveChapter(1);'), '이 장 완료를 누르면 다음 장으로 넘어간다');
  function extractFn(src, name) {
    const start = src.indexOf('function ' + name + '(');
    assert.ok(start >= 0, name + ' 함수를 찾을 수 있어야 한다');
    const next = src.indexOf('\nfunction ', start + 1);
    return src.slice(start, next === -1 ? undefined : next);
  }
  {
    const fixtureBooks = [
      ['창세기', 0, 3, 'Gn'],
      ['탈출기', 0, 2, 'Ex'],
    ];
    const scrolled = [];
    const loads = [];
    const ctx = {
      books: fixtureBooks,
      selectedBook: 0,
      selectedChapter: 3,
      getActiveReadSeq: () => null,
      refreshReadBookSelect: () => {},
      refreshReadChapterSelect: () => {},
      rememberLastRead: () => {},
      // thenable은 콜백을 바로 돌려, 본문을 불러온 뒤 맨 위로 가는지 동기적으로 확인한다.
      loadChapter: () => { loads.push([ctx.selectedBook, ctx.selectedChapter]); return { then: (cb) => { cb(); return { then: () => {} }; } }; },
      $: (id) => (id === 'chapterHeading' ? { scrollIntoView: () => scrolled.push('top') } : null),
    };
    vm.createContext(ctx);
    vm.runInContext(extractFn(readerJs, 'scrollToChapterTop') + '\n' + extractFn(readerJs, 'moveChapter'), ctx);
    // 창세기 3장 → 탈출기 1장으로 넘어간다.
    assert.equal(ctx.moveChapter(1), true, '다음 장이 있으면 이동한다');
    assert.deepEqual([ctx.selectedBook, ctx.selectedChapter], [1, 1], '마지막 장에서는 다음 책 1장으로 간다');
    assert.deepEqual(loads, [[1, 1]], '이동하면 본문을 불러온다');
    assert.deepEqual(scrolled, ['top'], '본문을 불러온 뒤 맨 위로 이동한다');
    // 이전 장이 없으면 이동하지 않는다.
    ctx.selectedBook = 0; ctx.selectedChapter = 1;
    assert.equal(ctx.moveChapter(-1), false, '첫 장에서는 이전으로 이동하지 않는다');
    // 마지막 책 마지막 장에서는 다음으로 이동하지 않는다.
    ctx.selectedBook = 1; ctx.selectedChapter = 2;
    assert.equal(ctx.moveChapter(1), false, '마지막 장에서는 다음으로 이동하지 않는다');
  }
}

// --- 3) 홈 오늘의 말씀 섹션 다시 보이기: 홈 버튼은 있고, 메뉴 항목은 숨긴다 (9단계) ---
{
  assert.ok(homeSection.includes('home-word-pill'), '홈 오늘의 말씀 알약 버튼은 다시 보여야 한다');
  assert.ok(homeSection.includes('오늘의 말씀 보기'), '홈에 오늘의 말씀 보기 문구가 있어야 한다');
  assert.ok(css.includes('.home-word-pill{'), '오늘의 말씀 알약 버튼 CSS가 있다');
  // 매일미사 화면 자체는 없애지 않는다. 홈 버튼으로 들어간다.
  assert.ok(html.includes('id="missaContent"'), '매일미사 화면은 그대로 둔다');
  // 사이드·하단 네비의 오늘의 말씀 항목은 숨긴다 (9단계). 버튼은 DOM에 남아 숨김 처리만 한다.
  assert.ok(html.includes('<button type="button" class="hidden" data-v="missa">오늘의 말씀</button>'), '사이드 네비 오늘의 말씀 항목은 숨긴다');
  assert.ok(html.includes('<button type="button" class="hidden" data-v="missa">'), '하단 네비 오늘의 말씀 항목은 숨긴다');
  // 시작 팝업(환영 모달)이 없어져 온보딩의 오늘의 말씀 버튼도 함께 없어진다 (9단계 3번).
  assert.ok(!html.includes('data-action="finishOnboard"'), '시작 팝업 버튼은 없어져야 한다');
  // 히어로 하단 주 버튼은 그대로 둔다.
  assert.ok(homeSection.includes('id="homeHeroPlanBtn"'), '히어로 하단 버튼은 남는다');
}

// --- 4) 메인 화면 사용방법 안내 버튼 + 안내문 검토 ---
{
  assert.ok(homeSection.includes('class="alt home-guide-btn" data-action="view" data-arg="guide">말씀의 길 안내</button>'), '홈 히어로 하단에 말씀의 길 안내 버튼이 있다');
  assert.ok(homeSection.indexOf('id="homeHeroPlanBtn"') < homeSection.indexOf('home-guide-btn'), '말씀의 길 안내 버튼은 히어로 주 버튼 아래에 있다');
  assert.ok(css.includes('.home-guide-btn{'), '말씀의 길 안내 버튼 CSS가 있다');
  assert.ok(html.includes('data-v="guide"'), '네비의 말씀의 길 안내 탭도 그대로 둔다');
  // 안내문 내용은 지금 상황에 맞는다 (js/guide.js topics).
  assert.ok(guideJs.includes('범위는 전체통독과 연대순 통독, 두 가지 중에서 고릅니다.'), '만들기 안내: 범위 선택지는 두 가지만');
  assert.ok(guideJs.includes('100일·40주간·1년·2년 중에서 고릅니다.'), '만들기 안내: 기간 펼침 버튼 4개 값');
  assert.ok(guideJs.includes('진행 방식과 읽기 순서를 확인합니다.'), '만들기 안내: 진행 방식·읽기 순서');
  assert.ok(guideJs.includes('12시대 핵심 본문만 포함합니다'), '만들기 안내: 연대순은 12시대 핵심 본문만');
  assert.ok(!guideJs.includes('구약·신약·복음서·시편 또는 원하는 성경 범위'), '만들기 안내에 옛 범위 선택지는 남지 않는다');
  assert.ok(guideJs.includes('화면 하단 중앙에 떠 있는 이전·이 장 완료·다음 장 버튼으로 장을 옮깁니다.'), '읽기 안내: 장 이동 버튼은 하단 중앙 플로팅 막대 (8단계)');
  assert.ok(guideJs.includes('이 장 완료를 누르면 다음 장으로 바로 넘어갑니다.'), '읽기 안내: 완료 시 다음 장 자동 이동');
  assert.ok(guideJs.includes('나의 증표함과 나의 인증서함에서 범위별 증표와 인증서를 살펴봅니다.'), '인증 안내: 증표함·인증서함');
  assert.ok(guideJs.includes('범위별 카드에서 진행 막대와 n/m권·다음 책을 확인합니다.'), '지도 안내: 범위별 카드');
  assert.ok(guideJs.includes('12시대 카드에서 시대별 진도를 확인합니다.'), '지도 안내: 연대순 12시대 카드');
  assert.ok(!guideJs.includes('지도에서 점을 눌러 책별 진도를 확인합니다.'), '지도 안내에 옛 뱀 지도 문구는 남지 않는다');
  assert.ok(guideJs.includes('읽기 화면의 글자 바에서도 글자 크기를 조절할 수 있습니다.'), '설정 안내: 글자 바 문구');
}

// --- 5) A11Y-01 회귀(6단계): 320px 5px 오버플로 — 진단·방어·CI 회수 ---
// CI run 128(v121)은 통과, run 129(8ff0c08)·130(9fe9bbc)은 실패. 로컬에서
// "통과" 보고는 playwright.config.js의 reuseExistingServer 때문에 3000번
// 포트 낡은 서버를 재사용했을 수 있어 믿을 수 없다. 그래서 A11Y-01만 따로
// 돌리지 않고 CI=true로 전체 E2E를 돌려 확인한다.
{
  const ci = read('.github/workflows/ci.yml');
  assert.ok(ci.includes('Upload test results on failure'), 'CI에 실패 시 테스트 결과 업로드 단계가 있다');
  assert.ok(ci.includes('actions/upload-artifact@v4'), 'CI 아티팩트 업로드는 upload-artifact@v4이다');
  assert.ok(ci.includes('path: test-results/'), 'CI는 test-results/를 아티팩트로 올린다');
  // 방어 CSS: 유일한 nowrap 문자열의 줄바꿈을 허용하고, 머리줄 자식의 최소
  // 크기를 0으로 한다. main{overflow-x:clip}은 범인을 가리므로 쓰지 않는다.
  assert.ok(css.includes('.pilgrim-era-count{margin-left:auto;font-size:13px;color:var(--muted);white-space:normal}'), '범위 카드 개수 문자열은 줄바꿈이 된다');
  assert.ok(css.includes('.pilgrim-era-head > *{min-width:0}'), '범위 카드 머리줄 자식은 최소 크기가 0이다');
  assert.ok(!css.replace(/\/\*[\s\S]*?\*\//g, '').includes('overflow-x:clip'), '오버플로를 가리는 main overflow-x:clip은 쓰지 않는다');
  // 진단 테스트: 오버플로 단언 전에 #stats 안 요소와 고정 요소를
  // 클래스·태그·좌표와 함께 실패 메시지에 담는다.
  const spec = read('test/ui-smoke.spec.js');
  assert.ok(spec.includes("document.querySelectorAll('#stats *')"), 'A11Y-01 진단은 #stats 안 모든 요소를 본다');
  assert.ok(spec.includes("'.bottom-nav, .read-dock, .copybar, .toast, .modal'"), 'A11Y-01 진단은 고정 요소도 본다');
  assert.ok(spec.includes('scrollWidth=${diag.scrollWidth}'), 'A11Y-01 진단은 scrollWidth를 찍는다');
  assert.ok(spec.includes('innerWidth=${diag.innerWidth}'), 'A11Y-01 진단은 innerWidth를 찍는다');
  assert.ok(spec.includes('right=${Math.round(r.right)}'), 'A11Y-01 진단은 요소의 오른쪽 좌표를 찍는다');
}

console.log('malssumgil-step7-buttons-guide tests: OK (button roles, read nav below text, home word hidden, guide button and content)');
