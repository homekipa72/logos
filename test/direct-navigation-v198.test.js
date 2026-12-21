'use strict';
/** v198: 직접 진입·범위 고정·프로그램 메뉴·돌아가기/뒤로가기·스크롤 복원. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const home = read('js/logos-home.js');
const nav = read('js/navigation.js');
const app = read('js/app.js');
const plansUi = read('js/plans-ui.js');
const p40 = read('js/program-40weeks-ui.js');
const css = read('css/logos-home.css');
const sw = read('sw.js');

// 버전
assert.match(sw, /CACHE_VERSION = 'v211-unused-safe-cleanup'/, 'CACHE_VERSION v198');
assert.ok(read('VSCODE.md').includes('v211-unused-safe-cleanup'), 'VSCODE 버전');

// 1·2. 직접 진입: 책 클릭은 programPrimary, 오늘은 매일미사로 바로.
assert.ok(home.includes('data-action="programPrimary"'), '책 클릭은 바로 진행');
assert.ok(!home.includes('data-action="openProgramEntry"'), '책 클릭이 진입 화면으로 가지 않는다');
assert.ok(home.includes("if (id === 'today') { if (typeof view === 'function') view('missa'); return; }"),
  '오늘의 말씀은 매일미사로 바로');
assert.ok(!home.includes('library-entry-cover'), '표지 진입 화면은 없다');
assert.ok(home.includes('goLabel: p.progress.actionLabel'), 'v201: 이어 읽기는 큰 책 안 버튼');
assert.ok(home.includes('library-select-delete'), '중단 중 펼쳐진 책 안에 삭제 버튼');
assert.ok(home.includes('pilgrimProgramManageHtml'), '계획 관리 영역');
assert.ok(home.includes('data-action="pauseProgram"'), '중단 버튼 유지');
assert.ok(home.includes('data-action="deleteProgram"'), '삭제 버튼 유지');

// 3. 범위 고정: 선택 칸 없음, 고정 표시, 숨은 내부 값.
assert.ok(!html.includes('<select id="planType"'), '범위 선택 칸이 없다');
assert.ok(html.includes('id="planTypeFixedLabel">전체통독</b>'), '범위 고정 표시');
assert.ok(html.includes('<input type="hidden" id="planType" value="all">'), '내부 값 숨은 입력');
assert.ok(plansUi.includes("label.textContent=(value==='chrono')?'연대순 통독':'전체통독'"),
  '고정 표시 문구 전환');
assert.ok(home.includes("setPlanTypeSelectValue(id === 'chrono' ? 'chrono' : 'all')"),
  '고른 책으로 범위 고정');
assert.ok(!plansUi.includes('legacyPlanTypeTarget'), 'v208: 옛 종류 전환은 제거됐다');

// 4. 말씀의 길·연대순 메뉴 3종과 자리.
for (const label of ['주차 목록', '순례 계획', '통독 계획', '순례 지도']) {
  assert.ok(home.includes(label), 'v201 프로그램 메뉴: ' + label);
}
assert.ok(!home.includes("item('records', '묵상 노트'"), 'v201: 묵상 노트 메뉴 삭제');
assert.ok(!home.includes("item('badges', '증표·인증서'"), 'v201: 증표·인증서 메뉴 삭제');
assert.ok(home.includes('pilgrimProgramMenuHtml'), '프로그램 메뉴 생성');
assert.ok(home.includes('aria-current="page"'), '현재 위치 표시');
for (const host of ['data-menu-current="read"', 'data-menu-current="stats"', 'data-menu-current="badges"']) {
  assert.ok(html.includes(host), '메뉴 자리: ' + host);
}
assert.ok(!html.includes('id="pilgrimProgramManage"'), '순례 지도 관리 자리 제거(v205)');
assert.ok(home.includes("pilgrimProgramMenuHtml('records', id)"), '묵상 노트 기록 화면 메뉴');

// 5. 모든 비홈 화면 돌아가기 버튼.
for (const id of ['missa', 'programEntry', 'read', 'program40', 'plan', 'notes',
  'badges', 'stats', 'guide', 'settings', 'admin', 'certAdmin']) {
  const start = html.indexOf('<section id="' + id + '"');
  assert.ok(start >= 0, id + ' 화면이 있다');
  const next = html.indexOf('<section id="', start + 10);
  const section = html.slice(start, next > start ? next : undefined);
  assert.ok(section.includes('nav-back-btn'), id + ' 화면에 돌아가기 버튼');
  assert.ok(section.includes('data-action="navBack"'), id + ' 돌아가기 연결');
}
assert.ok(app.includes('navBack: function'), '돌아가기 액션 연결');
assert.ok(nav.includes('function navBack()'), '돌아가기 동작');
assert.ok(!nav.includes('navRouteLabel'), 'v211: 쓰지 않는 목적지 라벨 함수는 없다');
assert.ok(nav.includes("b.textContent='‹ 서재'"), 'v200: 서재 라벨 고정');

// 6·7. 하위 화면 history와 스크롤 복원.
assert.ok(nav.includes('function navPushSub('), '하위 화면 기록 쌓기');
assert.ok(nav.includes('logosIndex'), '기록 순서 저장');
assert.ok(nav.includes('navSaveScroll'), '떠날 때 스크롤 저장');
assert.ok(nav.includes('window.scrollTo(0,entry.scroll||0)'), '돌아올 때 스크롤 복원');
assert.ok(p40.includes('function openProgram40View()'), '40주간 하위 화면 기록');
for (const mode of ['weeks', 'week', 'day', 'video', 'notes', 'certs']) {
  assert.ok(p40.includes("mode: '" + mode + "'"), '40주간 하위 화면: ' + mode);
}
assert.ok(home.includes("kind: 'records'"), '묵상 노트 기록 화면 한 단계');
assert.ok(nav.includes("sub.kind==='records'"), '기록 화면 복원');

// 8. 안내 문구 버튼과 터치 영역.
assert.ok(html.includes('top-guide-btn'), '안내 문구 버튼');
assert.ok(html.includes('aria-label="안내">안내</button>'), '안내 문구 표시');
assert.ok(!html.includes('aria-label="안내">?</button>'), '? 버튼은 없다');
assert.ok(css.includes('.nav-back-btn{min-height:44px'), '돌아가기 터치 영역');
assert.ok(css.includes('word-break:keep-all'), '단어 중간 줄바꿈 방지 유지');
assert.ok(css.includes('@media(prefers-reduced-motion:reduce)'), '움직임 줄이기 유지');

assert.ok(read('scripts/run-tests.js').includes('test/direct-navigation-v198.test.js'),
  '테스트 실행기 등록');

console.log('direct-navigation-v198: ok');
