'use strict';
/** v200: 순례 묵상 노트 보관 화면·앨범 필터·서재 고정 이동. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const notesDomain = require('../js/notes-domain.js');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const home = read('js/logos-home.js');
const notes = read('js/notes.js');
const nav = read('js/navigation.js');
const badge = read('js/badge-progress.js');
const vault = read('js/certificate-vault.js');
const p40 = read('js/program-40weeks-ui.js');
const plans = read('js/plans-ui.js');
const app = read('js/app.js');
const sw = read('sw.js');

assert.match(sw, /CACHE_VERSION = 'v200-pilgrim-note-library'/, 'CACHE_VERSION v200');
assert.ok(read('VSCODE.md').includes('v200-pilgrim-note-library'), 'VSCODE 버전');

// 메인 기록 책은 모든 프로그램에서 같은 이름으로 전체 보관 화면을 연다.
assert.ok(home.includes("title: '순례 묵상 노트', chips: ['전체 기록 보관']"), '기록 책 이름 통일');
assert.ok(home.includes("action: 'openNoteRecords', arg: 'all'"), '기록 책은 밖의 보관 화면으로');
assert.ok(!home.includes("title: '순례일기'") && !home.includes("title: '묵상노트'"),
  '프로그램별 기록 책 이름은 남지 않는다');

// 보관 화면: 네 가지 메뉴만, 작성 공간 없음, 프로그램 메뉴 없음.
const notesSection = html.slice(html.indexOf('<section id="notes"'),
  html.indexOf('</section>', html.indexOf('<section id="notes"')));
const chips = [...notesSection.matchAll(/data-action="setNoteProgramFilter" data-arg="([^"]+)">([^<]+)</g)]
  .map((m) => [m[1], m[2]]);
assert.deepEqual(chips, [
  ['all', '전체'], ['malssumgil', '말씀의 길'],
  ['chrono', '연대순 통독'], ['program40', '성경통독 40주간']
], '순례 묵상 노트 메뉴는 네 가지뿐이다');
assert.ok(!notesSection.includes('data-action="saveNote"'), '보관 화면에 작성 버튼이 없다');
assert.ok(!notesSection.includes('notes-meditation-card'), '보관 화면에 작성 카드가 없다');
assert.ok(!notesSection.includes('pilgrim-program-menu-host'), '보관 화면에 프로그램 메뉴가 없다');
assert.ok(notesSection.includes('id="noteSearch"') && notesSection.includes('id="noteSort"'),
  '검색·정렬은 유지한다');
assert.ok(notes.includes("['malssumgil','chrono','program40'].includes(program)"),
  '옛 출처 필터 값은 전체로 되돌린다');

// 전체에는 오늘의 말씀·일반·기존 기록이 남고 프로그램 탭에는 섞이지 않는다.
const records = [
  { id: 'mal', date: '2026-01-01', created: '2026-01-01', context: { programId: 'malssumgil', recordType: 'pilgrim-diary' } },
  { id: 'today', date: '2026-01-02', created: '2026-01-02', context: { programId: 'today', recordType: 'verse-meditation' } },
  { id: 'general', date: '2026-01-03', created: '2026-01-03', context: { programId: 'general', recordType: 'meditation-note' } },
  { id: 'legacy', date: '2026-01-04', created: '2026-01-04' }
];
assert.equal(notesDomain.filterAndSortNotes(records, { program: 'all' }).length, 4,
  '전체에는 모든 출처가 남는다');
assert.deepEqual(
  notesDomain.filterAndSortNotes(records, { program: 'malssumgil' }).map((n) => n.id),
  ['mal'], '프로그램 탭에는 해당 프로그램 기록만 보인다');

// 작성 체크가 있으면 날짜 행 작성 버튼을 숨긴다.
assert.ok(p40.includes('d.kind === 1 || written ?'), '40주간 작성 완료 날짜는 버튼 숨김');
assert.ok(plans.includes("(written?'<span class=\"small program40-diary-mark\">순례일기 ✓</span>'"),
  '말씀·연대순 작성 완료 날짜는 체크만 표시');
assert.ok(notes.includes("navCurrentSub.kind==='week'") && notes.includes("program40View.mode==='week'"),
  '기록 삭제 뒤 주차 화면을 다시 그려 작성 버튼을 되돌린다');

// 구절 선택에는 순례 일기 버튼이 없고 구절 묵상만 남는다.
assert.ok(!html.includes('id="selectDiaryBtn"'), '순례 일기 선택 버튼 삭제');
assert.ok(html.includes('data-action="openSelectedVerseNote">구절 묵상</button>'), '구절 묵상 유지');
assert.ok(!app.includes('openSelectedNoteSheet'), '순례 일기 선택 액션 삭제');

// 보이는 이동 버튼은 서재 하나로 고정하고 기기 뒤로가기 기록은 유지한다.
assert.ok(nav.includes("b.textContent='‹ 서재'"), '서재 라벨 고정');
assert.ok(nav.includes("if(currentViewId!=='home') view('home');"), '서재 버튼은 서재로 이동');
assert.ok(nav.includes("window.addEventListener('popstate'"), '기기 뒤로가기 복원 유지');
assert.ok(nav.includes('navSaveScroll') && nav.includes('entry.scroll'),
  '스크롤 복원 유지');
assert.ok(home.includes("albumOutside") && home.includes("host.innerHTML = '';"),
  '밖의 앨범에서는 프로그램 메뉴를 비운다');
assert.ok(home.includes("program40TopMenuHtml('weeks')"), '40주간 본문에도 프로그램 메뉴가 있다');

// 밖의 앨범 필터와 프로그램별 가시성.
assert.ok(badge.includes("chip('all','전체')") && badge.includes("chip('program40','성경통독 40주간')"),
  '앨범 필터 네 가지');
assert.ok(app.includes('setAlbumFilter: function'), '앨범 필터 액션 연결');
assert.ok(vault.includes("renderAlbumScopeActions('badges')") &&
  vault.includes("renderAlbumScopeActions('certificates')"),
  '증표함·인증서함 모두 같은 필터를 쓴다');

const visibilitySource = badge.slice(
  badge.indexOf('function originVisibleInScope'),
  badge.indexOf('function albumCountsForProgram'));
const visibility = vm.runInNewContext(
  'let badgeAwards={};' + visibilitySource +
  ';({originVisibleInScope,badgeAwardVisible,certificateVisibleInScope})');
assert.equal(visibility.certificateVisibleInScope({ legacyCommon: true }, 'malssumgil'), true,
  '기존 공통 인증서는 말씀의 길에 보인다');
assert.equal(visibility.certificateVisibleInScope({ legacyCommon: true }, 'chrono'), true,
  '기존 공통 인증서는 연대순 통독에도 보인다');
assert.equal(visibility.certificateVisibleInScope({ legacyCommon: true }, 'program40'), false,
  '기존 공통 인증서는 40주간 탭에 섞이지 않는다');
assert.equal(visibility.certificateVisibleInScope({ program40: true }, 'program40'), true,
  '40주간 인증서는 40주간 탭에 보인다');
assert.equal(visibility.certificateVisibleInScope({ program40: true }, 'malssumgil'), false,
  '40주간 인증서는 말씀의 길 탭에 섞이지 않는다');
assert.equal(visibility.badgeAwardVisible({ program40Weekly: true, program40: true }, 'program40'), true,
  '40주간 증표 묶음은 40주간 탭에 보인다');

assert.ok(read('scripts/run-tests.js').includes('test/pilgrim-note-library-v200.test.js'),
  '테스트 실행기 등록');
console.log('pilgrim-note-library-v200: ok');
