'use strict';
/** v202: 증표·인증서 앨범 전체 화면 직접 진입 · 연대순 통독 이름 정리. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const home = read('js/logos-home.js');
const nav = read('js/navigation.js');
const preview = read('js/read-preview.js');
const reader = read('js/reader.js');
const plansUi = read('js/plans-ui.js');
const vault = read('js/certificate-vault.js');
const calendar = read('js/calendar.js');
const cards = read('js/cards.js');
const app = read('js/app.js');
const homeCss = read('css/logos-home.css');
const readCss = read('css/read.css');
const badgeProgress = read('js/badge-progress.js');
const notes = read('js/notes.js');
const p40 = read('js/program-40weeks-ui.js');
const sw = read('sw.js');

assert.match(sw, /CACHE_VERSION = 'v211-unused-safe-cleanup'/, 'CACHE_VERSION v202');
assert.ok(read('VSCODE.md').includes('v211-unused-safe-cleanup'), 'VSCODE 버전');

// 서재의 앨범 책은 진행 프로그램별 화면을 거치지 않고 전체 앨범으로 바로 간다.
const miniBooks = home.slice(home.indexOf('function libraryMiniBooksHtml'), home.indexOf('function librarySelectionCta'));
assert.ok(miniBooks.includes("libraryBookHtml('album', 'mini', { chips: [], action: 'openAllAlbum', arg: 'badges' })"),
  '앨범 책은 전체 앨범으로 바로 이동');
assert.ok(!miniBooks.includes('openProgramAlbum'), '앨범 책은 프로그램별 앨범으로 가지 않음');
assert.ok(home.includes("summary: '모든 프로그램에서 받은 증표와 인증서를 한곳에서 돌아봅니다.'"),
  '앨범 설명은 전체 프로그램 기준');

// 연대순 통독 읽기 화면 제목·계획 카드·사이드 메뉴 이름.
assert.ok(html.includes('id="navReadBtn"'), '사이드 메뉴 읽기 버튼 식별자');
assert.ok(home.includes("navReadBtn.textContent = (currentId === 'chrono' ? '연대순 통독' : '말씀의 길') + ' 걷기'"),
  '사이드 메뉴도 현재 프로그램 이름으로 표시');
assert.ok(nav.includes("const programTitle = programId==='chrono' ? '연대순 통독' : '말씀의 길';"),
  '읽기 화면 프로그램 이름 판정');
assert.ok(nav.includes("programTitle+' 걷기'"), '읽기 화면 제목은 프로그램 이름 + 걷기');
assert.ok(nav.includes("planTitle.textContent=programTitle+' 걷기 계획'"), '계획 카드 제목도 프로그램 이름으로 표시');
assert.ok(preview.includes("programTitle+' 계획</div>"), '접힌 계획 카드 라벨도 프로그램 이름으로 표시');
assert.ok(preview.includes("programTitle+' 계획이 없습니다."), '계획 없음 문구도 프로그램 이름으로 표시');
assert.ok(reader.includes("programTitle+'에서 성경 읽기를 시작하면"), '본문 선택 안내도 프로그램 이름으로 표시');

// 순례 만들기·계획 수정 화면 이름.
for (const id of ['planProgramIntro', 'planNameHeading', 'planNameLabel', 'planStartHeading',
  'planSettingsHeading', 'planPreviewHeading', 'planWalkBtn']) {
  assert.ok(html.includes('id="' + id + '"'), id + ' 식별자');
}
assert.ok(plansUi.includes("const title=(value==='chrono')?'연대순 통독':'말씀의 길';"),
  '계획 화면 프로그램 이름 판정');
assert.ok(plansUi.includes("setText('planNameHeading','1. '+title+' 이름 설정')"), '계획 이름 제목 동적 표시');
assert.ok(plansUi.includes("setText('planStartHeading','3. '+title+' 시작일')"), '계획 시작일 제목 동적 표시');
assert.ok(plansUi.includes("setText('planSettingsHeading','4. '+title+' 설정"), '계획 설정 제목 동적 표시');
assert.ok(plansUi.includes("setText('planWalkBtn',title+' 걷기')"), '계획 화면 걷기 버튼 동적 표시');
assert.ok(plansUi.includes("저장 후 '+programTitle+'에 표시될 카드 미리보기"), '카드 미리보기 문구 동적 표시');
assert.ok(html.includes('완료한 통독 기록'), '완료 기록 제목은 프로그램 공통 이름');
assert.ok(plansUi.includes('완료한 통독 기록이 여기에 보관됩니다.'), '완료 기록 없음 문구도 공통 이름');

// 앨범 카드·상세·인증서 자리 상태 문구.
assert.ok(!vault.includes('말씀의 길 순례 중'), '앨범 상태 문구에 말씀의 길 고정 표기 없음');
assert.ok(vault.includes("pilgrimTitle+' 순례 중'"), '앨범 상태 문구는 현재 프로그램 이름으로 표시');
assert.ok(vault.includes("albumProgramScope==='chrono'?'연대순 통독'"), '연대순 거르기에서는 연대순 통독으로 표시');

// 순례 계획/통독 계획에서는 성경 본문 선택·본문·장 이동을 숨겨 계획만 보인다.
for (const id of ['readBodyCard', 'readBodyNote', 'readBodySource']) {
  assert.ok(html.includes('id="' + id + '"'), id + ' 식별자');
}
assert.ok(nav.includes("['readTypeBar','readBodyCard','readNavFloat','readBodyNote','readBodySource','readMapSummary']"),
  '계획 펼침에서 본문 영역과 웹 지도 요약 숨김(v209)');
assert.ok(nav.includes("selectCard.classList.toggle('hidden', planExpanded || planBarHidden)"),
  '계획 펼침과 이어 읽기에서는 성경 본문 선택 숨김');
assert.ok(nav.includes("label+' 닫기 — 성경 본문으로 돌아가기'"), '계획 닫기 안내 문구');
assert.ok(app.includes("applyReadEntry('continue')"), '계획에서 분량을 고르면 본문으로 이동');

// 캘린더 알림·진도 카드도 계획의 프로그램 이름을 따른다.
assert.ok(calendar.includes("programTitle+': '+label"), '캘린더 알림 프로그램 이름 동적 표시');
assert.ok(cards.includes("'연대순 통독':'말씀의 길'"), '진도 카드 프로그램 이름 동적 표시');

// 홈 진행 책: 이어 읽기는 진행 상태·진행률과 같은 알약으로 한 줄에 둔다.
assert.ok(homeCss.includes('.library-active .library-book-large{min-height:0}'),
  '진행 책 아래 빈 공간 삭제');
assert.ok(homeCss.includes('.library-active .library-book-chips{flex-wrap:nowrap'),
  '진행 중·진행률·이어 읽기 한 줄');
assert.ok(homeCss.includes('.library-active .library-book-chip,.library-active .library-book-go'),
  '이어 읽기도 같은 알약 형태');
assert.ok(homeCss.includes('.library-active .library-book-chips .library-book-go{min-height:36px'),
  '이어 읽기 높이는 전역 버튼 규칙보다 우선해 알약과 맞춘다');

// 읽기 막대는 가장 아래쪽에 두고 스크롤 중 숨긴다.
assert.ok(readCss.includes('bottom:calc(8px + env(safe-area-inset-bottom,0px))'),
  '장 이동 막대는 화면 가장 아래쪽');
assert.ok(readCss.includes('body.read-nav-sunk .read-nav-bottom{opacity:0'),
  '스크롤 중 장 이동 막대 숨김');
assert.ok(reader.includes("document.body.classList.add('read-nav-sunk')"),
  '아래로 스크롤하면 장 이동 막대 숨김');
assert.ok(reader.includes('initReadTypebarSink.navTimer=setTimeout'),
  '스크롤이 멈추면 장 이동 막대 다시 보이기');

// 앨범·묵상 노트 프로그램 메뉴는 밑줄 탭, 순서는 전체부터 40주간까지.
const scopeMenu = badgeProgress.slice(
  badgeProgress.indexOf('function programScopeMenuHtml'),
  badgeProgress.indexOf('function renderAlbumScopeActions'));
assert.ok(scopeMenu.includes('program40-top-menu program-scope-menu'), '프로그램 메뉴 밑줄 탭 형태');
assert.ok(scopeMenu.indexOf("item('all','전체')") < scopeMenu.indexOf("item('malssumgil','말씀의 길')") &&
  scopeMenu.indexOf("item('malssumgil','말씀의 길')") < scopeMenu.indexOf("item('chrono','연대순 통독')") &&
  scopeMenu.indexOf("item('chrono','연대순 통독')") < scopeMenu.indexOf("item('program40','성경통독 40주간')"),
  '프로그램 메뉴 순서');
assert.ok(html.includes('class="program40-top-menu program-scope-menu" id="noteProgramChips"'),
  '묵상 노트 메뉴 밑줄 탭');
assert.ok(notes.includes("querySelectorAll('#noteProgramChips .program40-top-item')"),
  '묵상 노트 선택 표시 갱신');
assert.ok(badgeProgress.includes("albumOutside?'setAlbumFilter':'openAlbumProgramScope'"),
  '앨범 안에서도 프로그램 메뉴 유지');
assert.ok(home.includes("programScopeMenuHtml(id, 'openNoteProgramScope')"),
  '말씀·연대순 기록 안에서도 프로그램 메뉴 유지');
assert.ok(!p40.includes("programScopeMenuHtml('program40', 'openNoteProgramScope')") &&
  !p40.includes("programScopeMenuHtml('program40', 'openAlbumProgramScope')"),
  '40주간 기록·증표·인증서 안 중복 메뉴 삭제(v205·v207)');
assert.ok(app.includes('openNoteProgramScope: function') && app.includes('openAlbumProgramScope: function'),
  '프로그램 메뉴 이동 액션 연결');

assert.ok(read('scripts/run-tests.js').includes('test/album-chrono-labels-v202.test.js'), '테스트 등록');
console.log('album-chrono-labels-v202: ok');
