'use strict';
// v211 미사용 기능 1차 안전 정리:
// - 버튼 없는 액션 등록과 호출되지 않는 함수, 옛 화면 CSS만 지운다.
// - 구절 보관함 데이터·숨은 기능·프로그램 카탈로그·100주간 준비 코드는
//   사용자 결정 항목이라 그대로 둔다.
// - index.html이 읽는 스크립트는 오프라인 목록과 로컬 서버 목록에도 있어야 한다.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const app = read('js/app.js');
const sw = read('sw.js');
const server = read('server.js');
const css = fs.readdirSync(path.join(root, 'css'))
  .filter((f) => f.endsWith('.css'))
  .map((f) => read(path.join('css', f)))
  .join('\n');
const js = fs.readdirSync(path.join(root, 'js'))
  .filter((f) => f.endsWith('.js'))
  .map((f) => read(path.join('js', f)))
  .join('\n');

const removedActions = [
  'backFromMissa', 'deleteSavedPlan', 'deleteShelfRecord', 'exitReading',
  'expandPlanCard', 'homeHeroPlan', 'homeHeroSub', 'onPlanTypeChange',
  'openLibraryCase', 'openPlanReading', 'openProgram', 'openProgramAlbum',
  'openProgramEntry', 'openProgramRecords', 'openReading',
  'openSelectedVerseCard', 'renderCertificateVault', 'restartProgram',
  'saveSelectedShelf', 'setBadgeTab', 'setCertificateFilter', 'setNoteFilter',
  'updateBadgeCertificateIdentity', 'viewAndCloseBadge',
  'viewBadgeFromCertificate', 'viewCertificateVault', 'viewPilgrimMapForPlan',
];
for (const action of removedActions) {
  assert.ok(!new RegExp('^    ' + action + ':', 'm').test(app),
    '버튼 없는 액션 등록이 없어야 한다: ' + action);
  assert.ok(!html.includes('data-action="' + action + '"'),
    '삭제한 액션을 부르는 버튼이 없어야 한다: ' + action);
}

const removedFunctions = [
  'adjustFlexiblePlan', 'badgesForTab', 'buildPlanSeqSync',
  'certificateCategoryCode', 'certificateScopeCode', 'chaptersInSavedPlans',
  'goHomeHeroPlan', 'goHomeHeroSub', 'hideChapterCompleteBar', 'lastReadLabel',
  'navRouteLabel', 'onDaysChange', 'openProgram40', 'rebuildPlanSeqAsync',
  'renderBackupReminder', 'saveCertificateRecord', 'saveNoteDraftFromForm',
];
for (const name of removedFunctions) {
  assert.ok(!new RegExp('\\b' + name + '\\b').test(js),
    '호출되지 않는 함수가 없어야 한다: ' + name);
}
assert.ok(!js.includes("type === 'buildPlan'"), '쓰지 않는 워커 buildPlan 경로가 없어야 한다');

assert.ok(!html.includes('sChapters') && !js.includes('sChapters'),
  '보이지 않는 누적 장 수 요소와 기록 코드가 없어야 한다');
assert.ok(!css.includes('.bottom-nav'), '삭제된 하단 메뉴 CSS가 없어야 한다');
assert.ok(!css.includes('calc(64px + env(safe-area-inset-bottom'),
  '삭제된 하단 메뉴 높이만큼의 아래 여백이 없어야 한다');
assert.ok(css.includes('padding-bottom:env(safe-area-inset-bottom,0px)'),
  '폰 안전 영역 여백은 남아야 한다');
assert.ok(!css.includes('.start-window-') && !css.includes('.home-hero'),
  '옛 시작 창·홈 히어로 CSS가 없어야 한다');

// 동적으로 만들어지는 클래스와 접근성 유틸리티는 지우지 않는다.
for (const cls of [
  '.cert-status-invalid', '.cert-status-reissued', '.library-book-large',
  '.library-book-mini', '.library-book-select', '.sr-only',
]) {
  assert.ok(css.includes(cls), '동적·접근성 클래스는 남아야 한다: ' + cls);
}

// 결정 항목은 1차 정리에서 지우지 않는다.
for (const kept of [
  'function saveSelectedShelf', 'function deleteShelfRecord', 'verseShelf_v1',
  'function completeToday', 'function completePlanToday', 'function toggleTheme',
  'function cycleLineHeight', 'PROGRAM_CATALOG', 'function programCatalogList',
  'function buildProgramCards', 'program100',
]) {
  assert.ok(js.includes(kept), '결정 항목은 남아야 한다: ' + kept);
}

// 연결 목록 완성: 화면이 읽는 모든 스크립트가 오프라인·로컬 서버 목록에 있다.
const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
assert.ok(scripts.includes('/js/cert-admin.js'), '인증번호 관리 스크립트를 읽는다');
for (const script of scripts) {
  assert.ok(sw.includes("'" + script + "'"), 'sw.js SHELL에 있어야 한다: ' + script);
  assert.ok(server.includes("['" + script + "'"),
    'server.js 허용 목록에 있어야 한다: ' + script);
}
assert.ok(read('js/cloud-auth.js').includes('/js/vendor/supabase.umd.js'),
  'Supabase는 로그인할 때 동적으로 읽는다');
assert.ok(server.includes("['/js/vendor/supabase.umd.js'"),
  '로컬 서버가 Supabase 파일을 서빙해야 한다');

assert.match(sw, /CACHE_VERSION = 'v211-unused-safe-cleanup'/, '캐시 버전 v211');
assert.ok(read('scripts/run-tests.js').includes('test/unused-safe-cleanup-v211.test.js'),
  '신규 테스트를 npm test 실행기 목록에 연결한다');

console.log('unused-safe-cleanup-v211 tests: OK (dead actions/functions/CSS removed, decision items kept, script lists complete)');
