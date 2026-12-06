'use strict';
// 말씀의 길 UI 변경 8단계(인증서 버튼 노란 알약·장 이동 플로팅 바·기간 버튼 순서·드롭다운 · v124).
// 사용자가 스크린샷으로 확인하고 다듬어달라고 한 3가지.
// (1) 인증서 발급·인증서 보기 버튼을 '통독 완료' 배지와 같은 크기·형태로 하되 노란색으로.
//     7단계 금색 채움 알약은 전역 버튼 규칙(명시도 0,2,2)에 져서 40px·10px 14px이 먹혀
//     초록 테두리 배지보다 크게 보였다. :not(.alt)로 명시도를 올려 고친다.
// (2) 장 이동 버튼(이전·이 장 완료·다음 장)을 화면 하단 중앙에 떠 있는 막대로 —
//     스크롤해도 계속 보인다. 7단계의 본문 아래 배치를 되돌린다.
// (3) 만들기 기간 설정: 기간 버튼이 먼저, 주일 제외가 뒤. 기간 버튼을 누르면
//     바로 아래로 펼쳐지는 드롭다운(100일·40주간·1년·2년)이 열린다.
// E2E 동작은 test/ui-smoke.spec.js에서 CI가 확인한다. 390px 실측은
// Chromium(390px 뷰포트)으로 읽기 화면·만들기 화면을 확인한다.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const css = read('css/app.css');
const vaultJs = read('js/certificate-vault.js');
const plansUi = read('js/plans-ui.js');
const guideJs = read('js/guide.js');
const sw = read('sw.js');
const pkg = read('package.json');

const readSection = html.slice(html.indexOf('<section id="read"'), html.indexOf('</section>', html.indexOf('<section id="read"')));
const planSection = html.slice(html.indexOf('<section id="plan"'), html.indexOf('</section>', html.indexOf('<section id="plan"')));

// --- 0) 캐시 버전과 테스트 연결 ---
assert.match(sw, /CACHE_VERSION = 'v124-malssumgil-step8-cert-yellow-nav'/, 'CACHE_VERSION은 v124-malssumgil-step8-cert-yellow-nav');
assert.ok(pkg.includes('node test/malssumgil-step8-cert-yellow-nav.test.js'), '신규 테스트를 npm test 체인에 연결한다');

// --- 1) 인증서 발급·인증서 보기 버튼: 통독 완료 배지와 같은 크기·형태, 노란색 테두리 알약 ---
{
  // 알약 버튼 규칙은 전역 main button 규칙(0,2,2)과 같은 명시도로 뒤에 둔다.
  assert.ok(css.includes('main button.badge-cert-chip:not(.alt){'), '알약 버튼 규칙은 :not(.alt)로 명시도 0,2,2까지 올린다');
  const chipRule = css.slice(css.indexOf('main button.badge-cert-chip:not(.alt){'), css.indexOf('}', css.indexOf('main button.badge-cert-chip:not(.alt){')) + 1);
  assert.ok(chipRule.includes('min-height:0'), '알약 버튼은 최소 높이를 0으로 한다');
  assert.ok(chipRule.includes('padding:1px 8px'), '알약 버튼 여백은 배지(.badge-cert-chip)와 같다');
  assert.ok(chipRule.includes('font-size:.72rem'), '알약 버튼 글자는 배지와 같다');
  assert.ok(chipRule.includes('line-height:1.5'), '알약 버튼 줄 높이는 배지와 같다');
  // 색: 금색 채움이 아니라 노란색 테두리 알약이다.
  const chipColorRule = css.slice(css.indexOf('main button.badge-cert-chip.read-cert-ready,'), css.indexOf('}', css.indexOf('main button.badge-cert-chip.read-cert-ready,')) + 1);
  assert.ok(chipColorRule.includes('background:transparent'), '알약 발급 버튼은 채움이 없다');
  assert.ok(chipColorRule.includes('border-color:currentColor'), '알약 발급 버튼은 테두리만 있다');
  assert.ok(chipColorRule.includes('color:var(--gold-text)'), '알약 발급 버튼은 노란색 글자이다');
  assert.ok(!chipColorRule.includes('background:var(--gold)'), '알약 발급 버튼은 금색 채움이 아니다');
  // 상태 표시 span은 초록 테두리 그대로 둔다 (버튼 규칙은 span에 닿지 않는다).
  assert.ok(css.includes('.read-cert-done{color:var(--ok-text)}'), '통독 완료·발급 완료 표시는 초록색 그대로이다');
  assert.ok(css.includes('.read-cert-ready{color:var(--gold-text)}'), '발급 대기 표시는 노란색 그대로이다');
  // 책별 진도 행의 두 버튼은 클래스가 그대로이다 (CSS만 바뀐다).
  assert.ok(vaultJs.includes('class="badge-cert-chip read-cert-ready" data-action="issueCertificateFromRead"'), '책 행 인증서 발급 버튼 클래스는 그대로이다');
  assert.ok(vaultJs.includes('class="badge-cert-chip read-cert-done" data-action="openLatestCertificate"'), '책 행 인증서 보기 버튼 클래스는 그대로이다');
  assert.ok(vaultJs.includes('class="badge-cert-chip read-cert-done">발급 완료'), '발급 완료 표시는 span 그대로이다');
  // 증표 모달의 두 버튼도 같은 알약 클래스로 바꾼다.
  assert.ok(html.includes('id="badgeIssueCertBtn"') && html.includes('class="badge-cert-chip read-cert-ready" id="badgeIssueCertBtn"'), '모달 인증서 발급 버튼은 노란 알약이다');
  assert.ok(html.includes('class="badge-cert-chip read-cert-done hidden" id="badgeViewCertBtn"'), '모달 인증서 보기 버튼은 노란 알약이다');
  assert.ok(!html.includes('id="badgeIssueCertBtn"') || !html.includes('class="badge-share-primary" id="badgeIssueCertBtn"'), '모달 발급 버튼은 큰 주 버튼 클래스가 아니다');
  // 모달 버튼 줄은 알약 버튼을 늘이지 않는다.
  assert.ok(css.includes('.badge-share-actions button.badge-cert-chip{flex:0 0 auto'), '모달 알약 버튼은 늘리지 않는다');
  // 발급 기능·조건은 건드리지 않는다.
  assert.ok(vaultJs.includes('data-action="issueCertificateFromRead"'), '발급 동작은 그대로이다');
  assert.ok(vaultJs.includes('data-action="openLatestCertificate"'), '보기 동작은 그대로이다');
}

// --- 2) 장 이동 버튼: 화면 하단 중앙 플로팅 막대 ---
{
  // DOM 순서는 본문 뒤 그대로 두고, CSS로 고정한다.
  const bibleTextAt = readSection.indexOf('id="bibleText"');
  const navAt = readSection.indexOf('id="readNavFloat"');
  assert.ok(bibleTextAt > 0 && navAt > bibleTextAt, '장 이동 줄은 본문 뒤에 있다');
  const navRow = readSection.slice(navAt, readSection.indexOf('</div>', navAt));
  assert.ok(navRow.includes('id="btnPrevCh"'), '플로팅 줄에 이전 장 버튼이 있다');
  assert.ok(navRow.includes('id="btnMarkCh"'), '플로팅 줄에 이 장 완료 버튼이 있다');
  assert.ok(navRow.includes('id="btnNextCh"'), '플로팅 줄에 다음 장 버튼이 있다');
  // 고정 위치: 화면 하단 중앙, 하단 네비보다 위.
  const navCss = css.slice(css.indexOf('.read-nav-bottom{'), css.indexOf('}', css.indexOf('.read-nav-bottom{')) + 1);
  assert.ok(navCss.includes('position:fixed'), '장 이동 줄은 고정 위치이다');
  assert.ok(navCss.includes('left:50%'), '장 이동 줄은 화면 중앙에 있다');
  assert.ok(navCss.includes('transform:translateX(-50%)'), '장 이동 줄은 중앙 정렬이다');
  assert.ok(navCss.includes('bottom:calc(72px'), '장 이동 줄은 하단 네비보다 위에 있다');
  assert.ok(navCss.includes('z-index:45'), '장 이동 줄은 본문보다 위에 있다');
  assert.ok(navCss.includes('max-width:calc(100vw - 24px)'), '장 이동 줄은 화면 폭을 넘지 않는다');
  assert.ok(css.includes('@media(min-width:761px){\n  .read-nav-bottom{bottom:16px}'), '데스크톱에서는 화면 하단 16px에 둔다');
  // 본문 끝 내용이 플로팅 바에 가려지지 않게 아래 여백을 둔다.
  assert.ok(css.includes('#read{padding-bottom:56px}'), '읽기 화면 아래 여백이 있다');
  // 글자 바는 플로팅 바와 겹치지 않게 위에 둔다.
  assert.ok(css.includes('body.read-mode .read-typebar{bottom:80px}'), '글자 바는 플로팅 바보다 위에 있다 (데스크톱)');
  assert.ok(css.includes('body.read-mode .read-typebar{bottom:calc(132px + env(safe-area-inset-bottom,0px))}'), '글자 바는 플로팅 바보다 위에 있다 (모바일)');
  // 고정 독(readDock)은 여전히 없다.
  assert.ok(!html.includes('id="readDock"'), '옛 고정 독 id는 다시 생기지 않는다');
  // 완료 시 다음 장 자동 이동 + 맨 위 스크롤 동작은 그대로 둔다.
  assert.ok(read('js/reader.js').includes('if(nowDone) moveChapter(1);'), '이 장 완료를 누르면 다음 장으로 넘어간다');
  assert.ok(read('js/reader.js').includes('function scrollToChapterTop(){'), '본문 맨 위 이동 함수가 있다');
  // 안내문도 플로팅 막대로 맞춘다.
  assert.ok(guideJs.includes('화면 하단 중앙에 떠 있는 이전·이 장 완료·다음 장 버튼으로 장을 옮깁니다.'), '읽기 안내: 장 이동 버튼은 하단 중앙 플로팅 막대');
}

// --- 3) 만들기 기간 설정: 기간 버튼 먼저 + 버튼 바로 아래 드롭다운 ---
{
  // 순서: 기간 버튼이 먼저, 주일 제외가 뒤.
  assert.ok(planSection.indexOf('id="planDurationBtn"') < planSection.indexOf('id="skipSundayBtn"'), '기간 버튼은 주일 제외 버튼보다 먼저 있다');
  // 드롭다운: 버튼과 메뉴가 같은 래퍼에 있고, 메뉴가 버튼 바로 뒤에 있다.
  assert.ok(planSection.includes('<span class="plan-duration-wrap">'), '기간 버튼과 메뉴는 같은 래퍼에 있다');
  const wrapAt = planSection.indexOf('<span class="plan-duration-wrap">');
  const wrap = planSection.slice(wrapAt, planSection.indexOf('</span>', wrapAt));
  assert.ok(wrap.includes('id="planDurationBtn"'), '래퍼 안에 기간 버튼이 있다');
  assert.ok(wrap.includes('id="planDurationMenu"'), '래퍼 안에 기간 메뉴가 있다');
  assert.ok(wrap.indexOf('id="planDurationBtn"') < wrap.indexOf('id="planDurationMenu"'), '메뉴는 버튼 바로 뒤에 있다');
  assert.ok(planSection.includes('기간 · 1년 ▾'), '기간 버튼에 펼침 표시(▾)가 있다');
  // 메뉴는 버튼 바로 아래에 펼쳐지는 절대 위치 드롭다운이다.
  const menuCss = css.slice(css.indexOf('.plan-duration-menu{'), css.indexOf('}', css.indexOf('.plan-duration-menu{')) + 1);
  assert.ok(menuCss.includes('position:absolute'), '기간 메뉴는 절대 위치 드롭다운이다');
  assert.ok(menuCss.includes('top:calc(100% + 4px)'), '기간 메뉴는 버튼 바로 아래에 펼쳐진다');
  assert.ok(menuCss.includes('min-width:220px'), '기간 메뉴는 버튼보다 넓게 펼쳐진다');
  assert.ok(menuCss.includes('max-width:calc(100vw - 28px)'), '기간 메뉴는 화면 폭을 넘지 않는다');
  assert.ok(css.includes('.plan-duration-wrap{position:relative'), '드롭다운 기준은 버튼 래퍼이다');
  // 메뉴 항목은 그대로 4개 값만 둔다.
  const menuMatch = planSection.match(/<div id="planDurationMenu"[^>]*>([\s\S]*?)<\/div>/);
  assert.ok(menuMatch, '기간 메뉴가 있다');
  const durations = [...menuMatch[1].matchAll(/data-arg="(\d+)">([^<]+)<\/button>/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(durations, [['100', '100일'], ['280', '40주간'], ['365', '1년'], ['730', '2년']], '기간 메뉴는 100일·40주간·1년·2년만 둔다');
  // 버튼 라벨에 펼침 표시를 단다.
  assert.ok(plansUi.includes("btn.textContent='기간 · '+(PLAN_DURATION_LABELS[n]||(n+'일'))+' ▾'"), '기간 버튼 라벨에 펼침 표시를 단다');
  assert.ok(plansUi.includes("btn.textContent='기간 ▾'"), '하루 분량 방식이어도 펼침 표시를 단다');
  // 아래쪽 프리셋 줄은 건드리지 않는다.
  assert.ok(planSection.includes('data-action="autoPlanPreset" data-arg="40"'), '프리셋 40일은 그대로 둔다');
  assert.ok(planSection.includes('data-action="autoPlanPreset" data-arg="per:3"'), '프리셋 하루 3장은 그대로 둔다');
  // 진행 방식·읽기 순서는 메뉴보다 아래 줄에 그대로 둔다.
  assert.ok(planSection.indexOf('id="planDurationMenu"') < planSection.indexOf('id="planPaceMode"'), '진행 방식은 기간 메뉴보다 아래 줄에 있다');
}

console.log('malssumgil-step8-cert-yellow-nav tests: OK (cert yellow pill, floating nav bar, duration order and dropdown)');
