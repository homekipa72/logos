'use strict';
/** v201: 서재 2x2 책·책 안 이어 읽기·메뉴 정리·Logos 시그니처. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const home = read('js/logos-home.js');
const nav = read('js/navigation.js');
const app = read('js/app.js');
const css = read('css/logos-home.css');
const sw = read('sw.js');
const server = read('server.js');

assert.match(sw, /CACHE_VERSION = 'v208-today-note-web-simplify'/, 'CACHE_VERSION v201');
assert.ok(read('VSCODE.md').includes('v208-today-note-web-simplify'), 'VSCODE 버전');

// 큰 책: 알약 유지 + 이어 읽기 책 안, 아래 상태·버튼 줄 없음.
assert.ok(home.includes('goLabel: p.progress.actionLabel'), '이어 읽기는 큰 책 안');
assert.ok(home.includes('library-go-btn library-book-go'), '이어 읽기 버튼');
assert.ok(!home.includes('library-active-label'), '오늘 분량 완료 문구 삭제');
assert.ok(!home.includes('library-secondary-btn'), '순례 지도·주차 목록 아래 버튼 삭제');
assert.ok(!home.includes('logos-program-bar'), '진행 막대 삭제');

// 아래 책: 알약 없이 2x2, 네 번째는 안내.
assert.ok(home.includes("libraryBookHtml('today', 'mini', { chips: [] })"), '오늘의 말씀 알약 없음');
assert.ok(home.includes("title: '묵상 노트', chips: []"), '묵상 노트 알약 없음');
assert.ok(home.includes("libraryBookHtml('album', 'mini', { chips: []"), '앨범 알약 없음');
assert.ok(home.includes("guide: { title: '안내', num: '08'"), '안내 책');
assert.ok(home.includes("action: 'view', arg: 'guide'"), '안내 책은 guide 화면으로');
assert.ok(css.includes('.library-mini-books{grid-template-columns:repeat(2,minmax(0,1fr))}'), '아래 책 2x2');

// 상단: 안내 버튼은 진행 중에만 숨기고, 동기화·설정 통일, 웹 숨김 유지.
assert.ok(home.includes("guideBtn.classList.toggle('hidden', active.length > 0)"), '진행 중에만 상단 안내 숨김');
assert.ok(html.includes('aria-label="설정">설정</button>'), '설정은 글자 버튼');
assert.ok(!html.includes('aria-label="설정">⚙</button>'), '설정 톱니 삭제');
assert.ok(css.includes('.account-tools-row .account-button,.top-tool-btn{background:#f3ead8'), '동기화·설정 크림색 통일');
assert.ok(css.includes('@media(min-width:761px)') && css.includes('.top-tools{display:none}'), '웹 상단 도구 숨김 유지');

// 말씀의 길·연대순 메뉴: 주차 목록/순례 계획·통독 계획/순례 지도만.
const menu = home.slice(home.indexOf('function pilgrimProgramMenuHtml'), home.indexOf('function pilgrimProgramManageHtml'));
assert.ok(menu.indexOf("item('weeks'") < menu.indexOf('planItem +'), '메뉴 순서 1-2');
assert.ok(menu.indexOf('planItem +') < menu.indexOf("item('stats'"), '메뉴 순서 2-3');
assert.ok(!menu.includes('묵상 노트') && !menu.includes('증표·인증서'), '묵상 노트·증표 메뉴 삭제');
assert.ok(!html.includes('id="btnChangeBook"') && !html.includes('id="readDiaryBtn"'), '읽기 화면 버튼 줄 삭제');
assert.ok(nav.includes('function togglePlanCard('), '계획 메뉴 토글');
assert.ok(nav.includes("view('read', undefined, 'direct')"), '주차·지도에서 읽기 화면으로 이동해 펼침');
assert.ok(app.includes('togglePlanCard: function'), '계획 메뉴 액션 연결');
const startPlan = home.slice(home.indexOf('function startPlanProgram'), home.indexOf('async function restartProgram'));
assert.ok(startPlan.includes('pilgrimMenuProgramId = id'), '계획 없을 때도 직접 탐색 상단 메뉴 유지');

// Logos 캘리그라피 시그니처.
assert.ok(html.includes('src="/icons/logos-signature.webp"'), '시그니처 이미지');
assert.ok(html.includes('alt="Logos"'), '시그니처 alt');
assert.ok(!html.includes('THE WAY OF THE WORD'), '영어 문구 삭제');
assert.ok(html.includes('brand-card-img'), '웹 사이드 배너 유지');
assert.ok(fs.existsSync(path.join(root, 'icons/logos-signature.webp')), '시그니처 파일');
assert.ok(sw.includes("'/icons/logos-signature.webp'"), '서비스 워커 캐시');
assert.ok(server.includes("'.webp': 'image/webp'"), '로컬 서버 webp 허용');

assert.ok(read('scripts/run-tests.js').includes('test/library-menu-signature-v201.test.js'), '테스트 등록');
console.log('library-menu-signature-v201: ok');
