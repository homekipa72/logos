'use strict';
/** v207: 40주간 묵상 노트 중복 메뉴 삭제 · 글자 크기 36/40 · 보통 22px. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const settings = require('../js/settings-domain.js');

assert.match(read('sw.js'), /CACHE_VERSION = 'v208-today-note-web-simplify'/, 'CACHE_VERSION v207');
assert.ok(read('VSCODE.md').includes('v208-today-note-web-simplify'), 'VSCODE 버전');
assert.ok(read('VSCODE.md').includes('맥 적용·검증·커밋·푸시·배포 전'), 'VSCODE 상태');

// 1. 40주간 안 묵상 노트에서만 다른 기록 보기 메뉴 삭제
const p40 = read('js/program-40weeks-ui.js');
const notes = p40.slice(p40.indexOf('function program40NotesHtml()'), p40.indexOf('function program40CertsHtml()'));
assert.ok(notes.includes("program40TopMenuHtml('notes')"), '40주간 위쪽 메뉴 유지');
assert.ok(!notes.includes('programScopeMenuHtml'), '40주간 노트에 다른 기록 보기 메뉴 없음');
assert.ok(!p40.includes("programScopeMenuHtml('program40', 'openNoteProgramScope')"), '40주간 노트 범위 메뉴 호출 없음');
assert.ok(read('js/logos-home.js').includes("programScopeMenuHtml(id, 'openNoteProgramScope')"),
  '말씀의 길·연대순 통독 프로그램 안 기록 메뉴 유지');
assert.ok(read('index.html').includes('id="noteProgramChips"'), '서재 묵상 노트 보관 메뉴 유지');
assert.ok(read('js/badge-progress.js').includes("albumOutside?'setAlbumFilter':'openAlbumProgramScope'"),
  '앨범 메뉴 유지');
assert.ok(read('js/badge-progress.js').includes('다른 기록 보기'), '다른 화면 이동 표시 유지');

// 2. 글자 크기 단계와 보통 기본값
assert.deepEqual([...settings.FONT_SIZES],
  ['14', '16', '18', '20', '22', '24', '26', '28', '32', '36', '40']);
assert.equal(settings.DEFAULT_READING_SETTINGS.fontSize, '22', '보통 기본 22px');
assert.equal(settings.normalizeReadingSettings({}).fontSize, '22');
assert.equal(settings.normalizeReadingSettings({ fontSize: '18' }).fontSize, '18', '기존 저장값 유지');
assert.equal(settings.normalizeReadingSettings({ fontSize: '36' }).fontSize, '36');
assert.equal(settings.normalizeReadingSettings({ fontSize: '40' }).fontSize, '40');
assert.equal(settings.normalizeReadingSettings({ fontSize: '999' }).fontSize, '22');

const html = read('index.html');
const sizeSelect = html.slice(html.indexOf('<select id="fontSize"'), html.indexOf('</select>', html.indexOf('<select id="fontSize"')));
for (const size of settings.FONT_SIZES) {
  assert.ok(sizeSelect.includes(`<option value="${size}"`), `환경 설정 ${size}px 옵션`);
}
assert.ok(sizeSelect.includes('<option value="22" selected>22</option>'), '환경 설정 selected 22');
assert.ok(!sizeSelect.includes('<option value="18" selected>'), '18 selected 아님');

const ui = read('js/settings-ui.js');
assert.ok(ui.includes('select.value = settingsDomain.DEFAULT_READING_SETTINGS.fontSize'),
  '보통 클릭 시 기본값 적용');
assert.ok(ui.includes("toast('글자 보통 크기 22px')"), '보통 토스트 22px');
assert.ok(ui.includes('options.indexOf(Number(settingsDomain.DEFAULT_READING_SETTINGS.fontSize))'),
  'nudgeFont fallback은 기본값 기준');
assert.ok(ui.includes('Math.max(-2, Math.min(6, Number(values.fontSize) - 18))'),
  'UI --text-delta 매핑 유지');
assert.ok(read('js/guide.js').includes('보통은 22px이며 최대 40px까지'), '안내 문구');

assert.ok(read('scripts/run-tests.js').includes('test/note-menu-font-size-v207.test.js'), '테스트 등록');
console.log('note-menu-font-size-v207: ok');
