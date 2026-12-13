'use strict';
/**
 * v172 베타 후 다듬기(post-beta-polish) 11개 항목.
 * 1 색상 토큰, 2 모서리 반경, 3 글자 크기 스케일, 4 큰 글씨 적용 범위,
 * 5 증표 아이콘 SVG, 6 다크 시그니처, 7 순례 만들기 폼 접힘,
 * 8 순례 만들기 메뉴 진입점, 9 버튼 type, 10 회원 탈퇴 앱 대화상자,
 * 11 홈 히어로 보조 버튼 위계.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const html = read('index.html');
const css = require('./css-all').readCss();
const sw = read('sw.js');
const settingsUi = read('js/settings-ui.js');
const badgeDefsSrc = read('js/badge-definitions.js');
const dialogs = read('js/dialogs.js');
const cloudAuth = read('js/cloud-auth.js');
const nav = read('js/navigation.js');
const theme = read('css/theme.css');

assert.ok(sw.includes("CACHE_VERSION = 'v184-program40-vault-progress'"), '캐시 버전 v172');

/* ---------- 1. 색상 토큰 (CSS만, JS 증표·카드 색상은 그대로) ---------- */
for (const [token, hex] of [
  ['--gold-bright', '#C9A227'], ['--gold-soft', '#e6d3a7'],
  ['--gold-light', '#E6CF8F'], ['--gold-pale', '#C9B98A'],
  ['--navy-deep', '#16233C'], ['--navy-muted', '#9AA8C0'],
  ['--paper-cream', '#FDFBF5'],
]) {
  assert.ok(css.includes(token + ':' + hex), `토큰 ${token}은 ${hex}이다`);
}
assert.ok(css.includes('.home-hero-title{color:var(--gold-bright)'), '히어로 제목은 금색 토큰');
assert.ok(css.includes('#missa{background:var(--navy-deep);color:var(--paper-cream)'), '오늘의 말씀은 남색·종이빛 토큰');
assert.ok(css.includes('.home-today-portion{') && css.includes('color:var(--paper-cream)'), '오늘의 순례 글자는 종이빛 토큰');
assert.ok(!css.includes('color:#C9A227'), '금색 하드코딩(color:#C9A227)은 남지 않는다');
assert.ok(!css.includes('background:#16233C'), '남색 하드코딩(background:#16233C)은 남지 않는다');
assert.ok(!css.includes('color:#FDFBF5'), '종이빛 하드코딩(color:#FDFBF5)은 남지 않는다');

/* ---------- 2. 모서리 반경 스케일 ---------- */
assert.ok(!/border-radius:(7|8|10)px/.test(css), '반경 7·8·10px은 스케일에서 빠진다');
assert.ok(css.includes('.card{background:var(--card);border:1px solid var(--line);border-radius:14px'), '카드 14px');
assert.ok(css.includes('.paper{background:var(--paper);border:1px solid var(--line);border-radius:12px'), '작은 카드 12px');
assert.ok(css.includes('input,select,textarea{font:inherit;border:1px solid var(--line);border-radius:9px'), '입력 9px');
assert.ok(css.includes('.home-hero{background:linear-gradient'), '히어로 규칙은 그대로 있다');
assert.ok(/\.home-hero\{[^}]*border-radius:16px/.test(css), '히어로 16px');
assert.ok(css.includes('.chip{padding:6px 12px;font-size:13px;border-radius:999px}') || /\.chip\{[^}]*border-radius:999px/.test(css), '칩·알약 999px');

/* ---------- 3. 글자 크기 스케일 ---------- */
assert.ok(!/font-size:(8|9|10|15|17)px/.test(css), '글자 크기 8·9·10·15·17px은 스케일에서 빠진다');
assert.ok(css.includes('.small{font-size:13px;'), '.small 13px 유지');
assert.ok(css.includes('main h3{font-size:18px}'), '제목(h3)은 18px로 명시한다');
assert.ok(css.includes('.read-plan-meta,'), '진도 요약 규칙이 있다');
assert.ok(!css.includes('font-size:1.17em'), '진도 요약 1.17em(18.72px)은 H3 18px과 어긋나므로 남기지 않는다');
assert.ok(css.includes('.missa-reading h3{color:var(--navy);margin:0 0 10px;font-size:18px}'), '미사 읽기 제목 18px');
assert.ok(css.includes('.bottom-nav .nav-label{font-size:11px}'), '하단 라벨 11px');

/* ---------- 4. 큰 글씨 설정 적용 범위 ---------- */
assert.ok(settingsUi.includes("document.body.dataset.textSize = values.fontSize"), '읽기 글자 크기를 body 단계로 둔다');
assert.ok(settingsUi.includes("document.body.style.setProperty('--text-delta'"), 'UI 글자 단계(--text-delta)를 둔다');
assert.ok(settingsUi.includes('Math.max(-2, Math.min(6, Number(values.fontSize) - 18))'), 'UI 단계는 -2~+6px로 제한한다');
assert.ok(theme.includes('body[data-text-size] .small{font-size:calc(13px + var(--text-delta,0px))}'), '기본 18px에서는 설명 글자가 그대로이다');
assert.ok(theme.includes('body[data-text-size] .nav button{font-size:calc(16px + var(--text-delta,0px))}'), '메뉴 글자도 단계를 따른다');
assert.ok(theme.includes('body[data-text-size] main button:not(.alt):not(.chip){font-size:calc(14px + var(--text-delta,0px))}'), '버튼 글자도 단계를 따른다');

/* ---------- 5. 증표 아이콘 SVG ---------- */
for (const emoji of ['🕯', '🕊', '🕰', '📜', '🏛', '🎶', '🔥', '🏔', '✉', '⭐', '📖', '✝']) {
  assert.ok(!badgeDefsSrc.includes(emoji), '증표 정의에 이모지가 남지 않는다: ' + emoji);
}
assert.ok(badgeDefsSrc.includes('BADGE_SVG'), '단색 SVG 정의가 있다');
assert.ok(badgeDefsSrc.includes('badgeIconHtml'), '렌더링은 SVG를 그리는 badgeIconHtml이다');
const ctx = vm.createContext({
  console, store: {}, jget: (_k, f) => f,
  isPlainObj: (v) => !!v && typeof v === 'object' && !Array.isArray(v),
  document: { getElementById: () => null, querySelectorAll: () => [], addEventListener: () => {} },
  window: {},
});
vm.runInContext(fs.readFileSync(path.join(root, 'js/data.js'), 'utf8'), ctx);
vm.runInContext(badgeDefsSrc, ctx);
const defIcons = JSON.parse(vm.runInContext('JSON.stringify(BADGE_DEFS.map(d=>d.icon))', ctx));
assert.deepEqual(defIcons, ['all', 'ot', 'nt', 'chrono', 'pentateuch', 'history', 'wisdom', 'prophets', 'gospels', 'acts', 'epistles', 'revelation', 'plans', 'weekly-master', 'program40'],
  '범위 증표 icon은 SVG 키이다');
assert.ok(vm.runInContext('BOOK_BADGE_DEFS.every(d=>d.icon==="book")', ctx), '권별 증표 icon은 SVG 키 book이다');
assert.ok(vm.runInContext('BADGE_DEFS.every(d=>typeof BADGE_SVG[d.icon]==="string" && BADGE_SVG[d.icon].startsWith("<svg"))', ctx),
  '모든 범위 증표 키에 SVG가 있다');
assert.ok(vm.runInContext('badgeIconHtml(BADGE_DEFS[0], true).includes("<svg")', ctx), '증표 아이콘은 SVG로 그려진다');

/* ---------- 6. 다크 테마 시그니처 ---------- */
assert.ok(theme.includes('html[data-theme="dark"] .guide-signature{filter:brightness(.8) saturate(.85)}'),
  '다크에서 안내 시그니처만 어둡게 표시한다');
assert.ok(!theme.includes('.home-hero-signature{filter:'), '메인 히어로 시그니처는 다크에서도 그대로이다');

/* ---------- 7. 순례 만들기 폼 접힘 ---------- */
const planSection = html.slice(html.indexOf('<section id="plan"'), html.indexOf('</section>', html.indexOf('<section id="plan"')));
assert.ok(planSection.includes('<details id="planAdvancedDetails"'), '자세히 설정 접힘이 있다');
assert.ok(planSection.includes('<summary class="cursor-strong">자세히 설정</summary>'), '접힘 제목은 자세히 설정이다');
const detailsStart = planSection.indexOf('<details id="planAdvancedDetails"');
const detailsEnd = planSection.indexOf('</details>', detailsStart);
for (const id of ['autoMode', 'planPaceMode', 'planReadOrder']) {
  const at = planSection.indexOf('id="' + id + '"');
  assert.ok(at > detailsStart && at < detailsEnd, id + '는 접힘 안에 있다');
}
assert.ok(planSection.indexOf('id="planType"') < detailsStart, '통독 범위 선택은 접힘 밖에 있다');
assert.ok(planSection.indexOf('id="planSaveBtn"') > detailsEnd, '계획 저장은 접힘 밖에 있다');

/* ---------- 8. 순례 만들기 메뉴 진입점 ---------- */
const navSection = html.slice(html.indexOf('<nav class="nav"'), html.indexOf('</nav>'));
assert.ok(navSection.includes('<button type="button" data-v="plan" id="planNavBtn">순례 만들기</button>'),
  '사이드 메뉴에 순례 만들기 항목이 있다');
assert.ok(nav.includes('function enterPlanFromMenu'), '메뉴 진입 함수가 있다');
assert.ok(nav.includes("typeof getActivePlan==='function'") && nav.includes('editSavedPlan('),
  '계획이 있으면 수정 화면(editSavedPlan)으로 간다');
assert.ok(nav.includes("view('plan')"), '계획이 없으면 만들기 화면으로 간다');
const bottomNavStart = html.indexOf('<nav class="bottom-nav"');
const bottomNav = html.slice(bottomNavStart, html.indexOf('<div class="modal hidden" id="cardModal"', bottomNavStart));
const bottomNavButtons = [...bottomNav.matchAll(/<button[^>]*>/g)].map((m) => m[0]);
assert.equal(bottomNavButtons.filter((b) => !b.includes('class="hidden"') && !b.includes(' hidden')).length, 6, '하단 메뉴는 보이는 항목 6개를 유지한다');
assert.ok(!bottomNav.includes('data-v="plan"'), '하단 메뉴에 순례 만들기는 추가하지 않는다');

/* ---------- 9. 버튼 type ---------- */
for (const action of ['exportData', 'openAccount', 'syncNow', 'copySyncCode', 'applySyncCode']) {
  assert.ok(html.includes('<button type="button"') && new RegExp('<button type="button"[^>]*data-action="' + action + '"').test(html),
    '설정 버튼에 type="button"이 있다: ' + action);
}

/* ---------- 10. 회원 탈퇴 앱 대화상자 ---------- */
assert.ok(!cloudAuth.includes('window.confirm'), '탈퇴 확인에 window.confirm을 쓰지 않는다');
assert.ok(!cloudAuth.includes('window.prompt('), '탈퇴 확인에 window.prompt를 쓰지 않는다');
assert.ok(cloudAuth.includes('await appConfirm(') && cloudAuth.includes('await appPrompt('),
  '탈퇴는 appConfirm + appPrompt로 확인한다');
assert.ok(cloudAuth.includes("finalConfirm !== '탈퇴'"), '탈퇴 입력 확인은 그대로이다');
assert.ok(cloudAuth.includes("fetch('/api/account-delete'"), '실제 탈퇴 로직(서버 삭제 호출)은 그대로이다');
assert.ok(dialogs.includes('function appPrompt'), 'appPrompt 함수가 있다');
assert.ok(dialogs.includes("resolve(v===true ? (inputEl?inputEl.value:'') : null)"),
  'appPrompt는 확인 시 입력값, 취소·Esc 시 null을 돌려준다');
assert.ok(html.includes('id="appDialogInputWrap"') && html.includes('id="appDialogInput"'),
  '앱 대화상자 안에 입력란이 있다');

/* ---------- 11. 홈 히어로 보조 버튼 위계 ---------- */
assert.ok(css.includes('main .home-hero button.alt.home-guide-btn{min-height:40px;padding:8px 12px;font-size:13px}'),
  '순례 일기·안내 버튼은 40px·13px로 대표 버튼보다 한 단계 작다');
assert.ok(/\.home-word-main\{[^}]*min-height:52px[^}]*font-size:18px/.test(css), '대표 버튼은 52px·18px로 그대로이다');
assert.ok(css.includes('.home-guide-btn{width:100%;min-height:44px'), '기존 보조 버튼 규칙은 남아 있다');

assert.ok(read('scripts/run-tests.js').includes('test/post-beta-v172.test.js'), '신규 테스트를 npm test 실행기 목록에 연결한다');

console.log('post-beta-v172 tests: OK (토큰·반경·글자 스케일·큰 글씨·SVG 증표·다크 시그니처·폼 접힘·메뉴 진입점·버튼 type·탈퇴 대화상자·히어로 위계)');
