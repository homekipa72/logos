'use strict';
/** v205: 40주간 증표·인증서 중복 메뉴 삭제 · 서재 입구 앨범 글자 삭제. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const home = read('js/logos-home.js');
const p40 = read('js/program-40weeks-ui.js');
const badge = read('js/badge-progress.js');
const html = read('index.html');

assert.match(read('sw.js'), /CACHE_VERSION = 'v208-today-note-web-simplify'/, 'CACHE_VERSION v205');
assert.ok(read('VSCODE.md').includes('v208-today-note-web-simplify'), 'VSCODE 버전');

// 1. 40주간 안 증표·인증서에서만 범위 탭 삭제, 노트·다른 화면은 유지
const certs = p40.slice(p40.indexOf('function program40CertsHtml()'), p40.indexOf('/* ---------- 읽기·묵상 연결'));
assert.ok(!certs.includes('programScopeMenuHtml'), '40주간 증표·인증서에 범위 탭 없음');
assert.ok(certs.includes("program40TopMenuHtml('certs')"), '위쪽 메뉴 유지');
assert.ok(certs.includes('program40-puzzle'), '퍼즐 유지');
assert.ok(!p40.includes("programScopeMenuHtml('program40', 'openNoteProgramScope')"), 'v207: 40주간 노트 범위 탭 삭제');
assert.ok(home.includes("programScopeMenuHtml(id, 'openNoteProgramScope')"), '말씀·연대순 기록 범위 탭 유지');
assert.ok(badge.includes("albumOutside?'setAlbumFilter':'openAlbumProgramScope'"), '밖 앨범·프로그램 안 앨범 범위 탭 유지');
assert.ok(badge.includes('다른 기록 보기'), '다른 화면 이동 표시 유지');

// 2. 메인 아래 책·서재 한 줄 입구만 앨범 글자 삭제
assert.ok(home.includes("album: { title: '증표·인증서'"), '메인 아래 책 제목');
assert.ok(home.includes('data-arg="badges">증표·인증서</button></nav>'), '서재 한 줄 입구');
assert.ok(!home.includes('증표·인증서 앨범'), '서재 입구에 앨범 글자 없음');
assert.ok(html.includes('id="albumTitle">증표·인증서 앨범</h1>'), '앨범 화면 제목 유지');
assert.ok(read('js/guide.js').includes('증표·인증서 앨범 보기'), '안내 표기 유지');

// 3. 중단·삭제 위치(v206에서 계획 화면으로 이동, 40주간만 주차 목록)
const plans = read('js/plans-ui.js');
assert.ok(!plans.includes('pilgrimProgramManageHtml(id)'), 'v206: 말씀·연대순 주차 목록에서 중단·삭제 제거');
assert.ok(!html.includes('id="pilgrimProgramManage"'), '순례 지도 중단·삭제 자리 제거');
assert.ok(!html.includes('id="btnDeletePlan"'), '계획 화면 삭제 버튼 제거');
assert.ok(html.includes('id="btnEditPlan"'), '계획 수정 버튼 유지');
assert.ok(home.includes("data-action=\"pauseProgram\"") && home.includes('>프로그램 중단</button>'), '중단 라벨 유지');
assert.ok(home.includes('>진행 기록 삭제</button>'), '삭제 라벨 유지');
assert.ok(home.includes("library-select-delete"), '서재 중단 책 삭제 유지(예외)');
const p40Weeks = p40.slice(p40.indexOf('function program40WeeksHtml()'), p40.indexOf('function program40WeekHtml'));
assert.ok(p40Weeks.includes('data-action="pauseProgram" data-arg="program40"'), '40주간 주차 목록 중단');
assert.ok(p40Weeks.includes('data-action="deleteProgram" data-arg="program40"'), '40주간 주차 목록 삭제');
assert.equal((p40.match(/data-action="pauseProgram"/g) || []).length, 1, '40주간 중단 버튼 한 곳');
assert.equal((p40.match(/data-action="deleteProgram"/g) || []).length, 1, '40주간 삭제 버튼 한 곳');
assert.ok(home.includes('중단할까요?'), '중단 확인 창 유지');
assert.ok(home.includes('현재 진행 기록을 삭제할까요?'), '삭제 확인 창 유지');

assert.ok(read('scripts/run-tests.js').includes('test/album-label-menu-trim-v205.test.js'), '테스트 등록');
console.log('album-label-menu-trim-v205: ok');
