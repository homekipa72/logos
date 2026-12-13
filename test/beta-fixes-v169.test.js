'use strict';
/**
 * 베타 전 수정(v169): 사이드바 브랜드 교체 + 점검 9개 항목.
 * 뒤로가기 일반화, 계획 저장 후 이동, 이름 통일, 중복 class 부재를 고정한다.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const html = read('index.html');
const css = require('./css-all').readCss();
const nav = read('js/navigation.js');
const plansUi = read('js/plans-ui.js');
const guide = read('js/guide.js');
const dialogs = read('js/dialogs.js');
const vault = read('js/certificate-vault.js');
const preview = read('js/read-preview.js');
const sw = read('sw.js');

// 사이드바 브랜드: 이미지 카드, Logos 글자 없음, precache 포함
assert.ok(html.includes('class="brand-card"'), '사이드바 브랜드 카드');
assert.ok(html.includes('src="/icons/malssumgil-sidebar.webp" width="564" height="259"'), '브랜드 이미지와 크기');
assert.ok(!html.includes('brand-text') && !html.includes('brand-mark'), '옛 브랜드 마크업 제거');
assert.ok(fs.existsSync(path.join(root, 'icons/malssumgil-sidebar.webp')), '브랜드 이미지 파일 존재');
assert.ok(sw.includes("'/icons/malssumgil-sidebar.webp'"), 'sw precache에 브랜드 이미지');
assert.match(css, /\.brand-card\{background:#fdfbf5;border-radius:14px/, '크림 둥근 카드');
assert.match(css, /\.brand-card-img\{display:block;width:100%;height:auto\}/, '이미지 가운데 정렬(카드 안 가득)');

// 1. 계획 저장 후 걷기로 이동
assert.ok(plansUi.includes("confirmLabel:'오늘 분량 읽기'"), '저장 후 다음 행동 버튼');
assert.ok(plansUi.includes("view('read',plan.id,'continue')"), '확인 시 걷기 화면으로 이동');

// 2. 뒤로가기 일반화
assert.ok(nav.includes('history.pushState({logosView:id}'), '화면 전환마다 history 기록');
assert.ok(nav.includes("history.replaceState({logosView:'home'}"), '첫 기록은 메인');
assert.ok(nav.includes('restoringView'), 'popstate 복원 시 다시 쌓지 않음');
assert.ok(!nav.includes("logosView:'missa'"), 'missa 전용 기록 제거');

// 3. 하단 메뉴 라벨 축약 + 11px
for (const label of ['홈', '걷기', '인증', '순례 지도', '안내', '설정']) {
  assert.ok(html.includes('<span class="nav-label">' + label + '</span>'), '하단 라벨: ' + label);
}
assert.ok(!css.includes('.bottom-nav .nav-label{font-size:9px}'), '하단 라벨 9px 제거');
assert.ok(!css.includes('.bottom-nav .nav-label{font-size:8px}'), '하단 라벨 8px 제거');
assert.ok(css.includes('.bottom-nav .nav-label{font-size:11px}'), '하단 라벨 11px');

// 4. .small 13px
assert.ok(css.includes('.small{font-size:13px;'), '.small 13px');

// 5. 안내 제목 중복 제거 + guide-start 스타일
assert.ok(!guide.includes('guide-heading'), '안내 h2 중복 제거');
assert.ok(css.includes('.guide-start{') || css.includes('.guide-start li{'), 'guide-start 스타일 공유');

// 6. 터치 높이
assert.ok(css.includes('main button.btn-compact-sm{min-height:36px'), 'compact-sm 36px');
assert.match(css, /button\.chip,\s*\.chip\{\s*min-height:36px/, '칩 36px');
assert.ok(css.includes('.start-window-close{position:absolute;top:8px;right:8px;width:40px;height:40px'), '시작하기 창 × 40px');

// 7. 대화상자·증표 창 Esc·초점
assert.ok(dialogs.includes("e.key==='Escape'") && dialogs.includes('returnFocus'), 'appDialog Esc·초점 복원');
assert.ok(vault.includes('badgeModalKeydown') && vault.includes("e.key==='Escape'"), '증표 창 Esc·Tab');

// 8. 이름 통일
assert.ok(html.includes('<h1 class="h1" tabindex="-1">증표·인증서</h1>'), '화면 제목 증표·인증서');
assert.ok(!html.includes('>말씀의 길 인증</h1>'), '옛 화면 제목 제거');
assert.ok(guide.includes("title:'증표·인증서'"), '안내 단계 이름 통일');
assert.ok(!preview.includes('READING PLAN'), '영문 라벨 제거');
assert.ok(preview.includes('말씀의 길 계획'), '계획 카드 한국어 라벨');

// 9. 중복 class 속성 없음
const dup = html.split('\n').filter((line) => /class="[^"]*"[^>]*class=/.test(line));
assert.deepEqual(dup, [], '중복 class 속성 없음');

assert.ok(sw.includes("CACHE_VERSION = 'v184-program40-vault-progress'"), '캐시 버전 v171');

console.log('beta-fixes-v169 tests: OK (브랜드·뒤로가기·이름·터치·대화상자)');
