'use strict';
// 9단계: 시작 팝업(환영 모달)을 없앤다 — 소스 수준에서 확인한다.
// E2E 동작은 test/ui-smoke.spec.js에서 CI가 확인한다.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const css = require('./css-all').readCss();
const plansUi = read('js/plans-ui.js');
const preview = read('js/read-preview.js');
const appJs = read('js/app.js');
const vault = read('js/certificate-vault.js');

// --- 1) 시작 팝업 삭제: 환영 모달 HTML·스크립트·액션·키가 남지 않는다 ---
assert.ok(!html.includes('id="onboardModal"'), '환영 모달 HTML이 없어야 한다');
assert.ok(!html.includes('말씀의 길을 시작해 보세요.'), '환영 모달 제목이 없어야 한다');
assert.ok(!html.includes('오늘 하루 그만보기'), '오늘 하루 그만보기 버튼이 없어야 한다');
assert.ok(!html.includes('js/onboarding.js'), '환영 모달 스크립트 연결이 없어야 한다');
assert.ok(!fs.existsSync(path.join(root, 'js/onboarding.js')), 'js/onboarding.js 파일이 없어야 한다');
for (const name of ['finishOnboard', 'dismissOnboardToday', 'closeOnboardModal', 'hideOnboardForDay', 'maybeShowOnboard', 'openOnboardModal', 'onboardHideUntil_v1', 'reopenGuideWelcome']) {
  assert.ok(!appJs.includes(name), 'app.js에 ' + name + '이(가) 없어야 한다');
}
assert.ok(!read('js/guide.js').includes('reopenGuideWelcome'), '사용방법의 처음 안내 다시 보기 버튼이 없어야 한다');
assert.ok(!read('sw.js').includes('/js/onboarding.js'), '서비스 워커 캐시 목록에 onboarding.js가 없어야 한다');

// --- 2) 순례 만들기: 홈 생성 진입점은 히어로 하단 버튼 하나로 고정 (1단계, 2단계b에서 단일 버튼으로) ---
// ② 카드는 없어졌고, 홈의 순례 만들기 진입은 히어로 하단에서만 한다.
// 2단계b: 큰 금색 "오늘의 말씀 보기" 버튼이 없어지고 하단 버튼 하나(#homeHeroPlanBtn)가
// 계획 없으면 "순례 만들기", 있으면 "말씀의 길 걷기"로 바뀐다.
// 설계 3 단계 1: 대표 버튼이 상태별로 바뀌어 계획 없음 상태에서는 보조 버튼(#homeHeroSubBtn)이
// 순례 만들기를 맡는다. 정적 HTML의 순례 만들기 문구는 대표 기본값 + 숨긴 보조 버튼 2개이고,
// 실행 중에는 보이는 순례 만들기 버튼이 하나뿐이다.
// v172: 사이드 메뉴 진입점(#planNavBtn)이 하나 더 생겨 정적 문구는 3개가 된다.
assert.match(html, /<button type="button" class="home-word-main" id="homeHeroPlanBtn" data-action="homeHeroPlan">순례 만들기<\/button>/, '홈 히어로 하단 버튼 하나(기본 문구 순례 만들기)');
assert.equal((html.match(/>순례 만들기<\/button>/g) || []).length, 3, 'index.html의 순례 만들기 문구는 대표 기본값 + 숨긴 보조 버튼 + 사이드 메뉴 진입점이다');
assert.ok(!html.includes('homePlanShortcut'), '② 카드(homePlanShortcut)는 1단계에서 제거된다');
assert.match(html, /<h1 class="h1 home-hero-title sr-only" tabindex="-1">말씀의 길<\/h1>/, '홈 H1 프로그램명은 말씀의 길 그대로');
assert.match(html, /<span class="nav-label">홈<\/span>/, '하단 네비 홈 라벨 축약 (v169)');
assert.match(html, /<h1 class="h1" tabindex="-1">순례 만들기<\/h1>/, '계획 화면 H1은 순례 만들기 (9단계)');
assert.match(plansUi, /아래 「순례 만들기」로 범위와 기간을 정해 주세요/, '빈 상태 안내 문구(오늘의 순례 — 6단계에서 홈 계획 목록이 없어져도 안내는 남는다)');
assert.ok(!/>순례 만들기<\/button>/.test(plansUi), 'plans-ui.js에는 중복 순례 만들기 버튼이 없어야 한다');
assert.match(preview, /홈에서 「순례 만들기」로 저장해 주세요/, '읽기 미리보기 안내 문구');
assert.ok(!html.includes('말씀의 길 만들기'), 'index.html에 옛 생성 문구는 남지 않아야 한다');
assert.ok(!plansUi.includes('말씀의 길 만들기'), 'plans-ui.js에 옛 생성 문구는 남지 않아야 한다');

// --- 3) 인증서 버튼 코드 상태 (회귀 가드: 코드는 이미 올바름) ---
assert.match(vault, /class="badge-cert-chip read-cert-ready" data-action="issueCertificateFromRead"[^>]*>인증서 발급 대기<\/button>/, '통독 화면 발급 대기 버튼은 노란색 테두리 알약 (8단계)');
assert.match(vault, /class="badge-cert-chip read-cert-done" data-action="openLatestCertificate"[^>]*>인증서 보기<\/button>/, '통독 화면 보기 버튼은 노란색 테두리 알약 (8단계)');
assert.match(html, /id="badgeViewCertBtn" data-action="openLatestCertificate">인증서 보기<\/button>/, '모달 인증서 보기 버튼');
const sw = read('sw.js');
// CACHE_VERSION은 단계마다 한 번씩 올린다 (2단계에서 v116). v115 이후 단계 버전이면 된다.
// (모듈화 3차: 버전 이름이 malssumgil-step 형식이 아닐 수도 있어 접미사는 묻지 않는다.)
// v130부터 13x대라 패턴을 1[12]에서 1[23]으로 넓혔다 (v120-v139 허용).
// v140부터 14x대라 패턴을 1[23]에서 1[2345]로 넓혔다 (v120-v149 허용).
assert.match(sw, /CACHE_VERSION = 'v(1[2-9]\d|[2-9]\d\d)-/, '서비스 워커 캐시 버전이 올라가 배포 시 옛 캐시가 정리된다');

// --- 4) 통독 현황: 현황이 펼쳐져 있을 때만 글꼴 바 숨김, 바 자체는 유지 ---
// 10단계: 통독 현황은 읽기 화면에서 순례 지도 화면으로 옮겼으므로, 읽기 화면의
// details 토글 동기화는 없어졌다. 글꼴 바·숨김 규칙은 그대로 둔다.
// 통합 4단계: 읽기 화면에 .read-books-details가 없어 동작하지 않던 동기화 함수
// (syncBooksTypebar)는 삭제한다. 읽기 화면에 들어갈 때 글꼴 바를 보이는 일은
// navigation.js가 직접 한다.
assert.match(html, /id="readTypeBar"/, '글꼴 바(#readTypeBar)는 지우지 않는다');
assert.match(html, /data-action="nudgeFont"/, '글자 크기 버튼은 그대로 있다');
assert.match(css, /body\.read-books-open \.read-typebar\{display:none\}/, '현황 열림 시 글꼴 바 숨김 규칙');
assert.ok(!preview.includes('function syncBooksTypebar'), '통합 4단계: 동기화 함수는 삭제한다');
assert.ok(!preview.includes("addEventListener('toggle',syncBooksTypebar)"), '읽기 화면에는 통독 현황 details가 없어 토글 동기화가 없어야 한다');
assert.ok(!preview.includes("classList.toggle('read-books-open'"), '통합 4단계: body.read-books-open 토글도 함께 사라진다');
assert.ok(read('js/stats.js').includes('function getBookProgress('), '책별 진도는 순례 지도의 getBookProgress 모델로 본다(통합 1단계: 통독 현황은 삭제)');

console.log('pilgrim-create tests: OK (welcome footer, pilgrim naming, certificate buttons, typebar hide)');
