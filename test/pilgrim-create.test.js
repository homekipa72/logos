'use strict';
// 환영 모달 하단 버튼 + 순례 만들기 이름 변경 + 통독 현황 글꼴 바 숨김
// + 인증서 버튼 코드 상태(아이템 3 회귀 가드)를 소스 수준에서 확인한다.
// E2E 동작은 test/ui-smoke.spec.js에서 CI가 확인한다.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const css = read('css/app.css');
const plansUi = read('js/plans-ui.js');
const preview = read('js/read-preview.js');
const onboarding = read('js/onboarding.js');
const vault = read('js/certificate-vault.js');

// --- 1) 환영 모달: 하단 좌 "오늘 하루 그만보기" / 우 "닫기", X 유지, 기존 키·액션 재사용 ---
assert.match(html, /data-action="dismissOnboardToday">오늘 하루 그만보기<\/button>/, 'footer: 오늘 하루 그만보기 버튼');
assert.match(html, /data-action="closeOnboardModal">닫기<\/button>/, 'footer: 닫기 버튼');
assert.match(html, /class="modal-close" data-action="closeOnboardModal" aria-label="닫기">×<\/button>/, 'X 닫기 버튼 유지');
assert.ok(!html.includes('오늘은 다시 보지 않기'), '옛 문구 "오늘은 다시 보지 않기"는 모달에 남지 않아야 한다');
assert.match(html, /class="row row-between onboard-footer"/, '하단 버튼은 좌우 배치 행이다');
assert.match(css, /#onboardModal \.onboard-footer button\{width:auto;flex:1\}/, '하단 버튼은 모달 전체 너비 규칙에서 제외된다');
assert.match(onboarding, /const ONBOARD_HIDE_KEY='onboardHideUntil_v1'/, '자정 숨김은 기존 키 onboardHideUntil_v1을 재사용한다');
assert.ok(!onboarding.includes('onboardHideUntil_v2'), '새 숨김 키를 만들지 않는다');
assert.match(onboarding, /function dismissOnboardToday\(\)/, '오늘 하루 그만보기는 기존 dismissOnboardToday 동작이다');

// --- 2) 순례 만들기: 홈 생성 진입점은 히어로 하단 버튼 하나로 고정 (1단계, 2단계b에서 단일 버튼으로) ---
// ② 카드는 없어졌고, 홈의 순례 만들기 버튼은 히어로 하단의 것 하나뿐이다.
// 2단계b: 큰 금색 "오늘의 말씀 보기" 버튼이 없어지고 하단 버튼 하나(#homeHeroPlanBtn)가
// 계획 없으면 "순례 만들기", 있으면 "순례의 길 걷기"로 바뀐다.
assert.match(html, /<button type="button" class="home-word-main" id="homeHeroPlanBtn" data-action="homeHeroPlan">순례 만들기<\/button>/, '홈 히어로 하단 버튼 하나(기본 문구 순례 만들기)');
assert.equal((html.match(/>순례 만들기<\/button>/g) || []).length, 1, 'index.html의 순례 만들기 버튼은 하나뿐이어야 한다');
assert.ok(!html.includes('homePlanShortcut'), '② 카드(homePlanShortcut)는 1단계에서 제거된다');
assert.match(html, /<h1 class="h1 home-hero-title" tabindex="-1">말씀의 길<\/h1>/, '홈 H1 프로그램명은 말씀의 길 그대로');
assert.match(html, /<span class="nav-label">말씀의 길<\/span>/, '하단 네비 프로그램명은 말씀의 길 그대로');
assert.match(html, /<h1 class="h1" tabindex="-1">나만의 말씀의 길<\/h1>/, '계획 화면 H1은 나만의 말씀의 길 그대로');
assert.match(plansUi, /아래 「순례 만들기」로 범위와 기간을 정해 주세요/, '빈 상태 안내 문구(오늘의 순례 — 6단계에서 홈 계획 목록이 없어져도 안내는 남는다)');
assert.ok(!/>순례 만들기<\/button>/.test(plansUi), 'plans-ui.js에는 중복 순례 만들기 버튼이 없어야 한다');
assert.match(preview, /홈에서 「순례 만들기」로 저장해 주세요/, '읽기 미리보기 안내 문구');
assert.ok(!html.includes('말씀의 길 만들기'), 'index.html에 옛 생성 문구는 남지 않아야 한다');
assert.ok(!plansUi.includes('말씀의 길 만들기'), 'plans-ui.js에 옛 생성 문구는 남지 않아야 한다');

// --- 3) 인증서 버튼 코드 상태 (회귀 가드: 코드는 이미 올바름) ---
assert.match(vault, /class="badge-cert-chip read-cert-ready" data-action="issueCertificateFromRead"[^>]*>인증서 발급<\/button>/, '통독 화면 발급 버튼은 노란색 테두리 알약 (8단계)');
assert.match(vault, /class="badge-cert-chip read-cert-done" data-action="openLatestCertificate"[^>]*>인증서 보기<\/button>/, '통독 화면 보기 버튼은 노란색 테두리 알약 (8단계)');
assert.match(html, /id="badgeViewCertBtn" data-action="openLatestCertificate">인증서 보기<\/button>/, '모달 인증서 보기 버튼');
const sw = read('sw.js');
// CACHE_VERSION은 단계마다 한 번씩 올린다 (2단계에서 v116). v115 이후 단계 버전이면 된다.
assert.match(sw, /CACHE_VERSION = 'v(1[12]\d|[2-9]\d\d)-malssumgil-step\d/, '서비스 워커 캐시 버전이 올라가 배포 시 옛 캐시가 정리된다');

// --- 4) 통독 현황: 현황이 펼쳐져 있을 때만 글꼴 바 숨김, 바 자체는 유지 ---
assert.match(html, /id="readTypeBar"/, '글꼴 바(#readTypeBar)는 지우지 않는다');
assert.match(html, /data-action="nudgeFont"/, '글자 크기 버튼은 그대로 있다');
assert.match(css, /body\.read-books-open \.read-typebar\{display:none\}/, '현황 열림 시 글꼴 바 숨김 규칙');
assert.match(preview, /function syncBooksTypebar\(\)/, '현황 열림 상태를 body 클래스로 동기화한다');
assert.match(preview, /addEventListener\('toggle',syncBooksTypebar\)/, 'details 토글마다 동기화한다');
assert.match(preview, /classList\.toggle\('read-books-open'/, 'body.read-books-open 토글');

console.log('pilgrim-create tests: OK (welcome footer, pilgrim naming, certificate buttons, typebar hide)');
