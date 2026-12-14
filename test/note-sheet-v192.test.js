'use strict';
// v192(1-B): 읽는 자리 기록 하단 시트와 임시 저장.
// - 시트 마크업·진입(구절 선택 일기 쓰기, 40주간 일기 쓰기)
// - 임시 저장은 기기 로컬 noteDraft_v1만 쓰고 동기화 키를 만들지 않는다
// - 저장하면 임시 저장이 지워지고 40주간 주차 상세가 다시 그려진다
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const vn = read('js/verse-note.js');
const p40 = read('js/program-40weeks-ui.js');
const app = read('js/app.js');
const css = read('css/note-sheet.css');
const cloudCore = read('js/cloud-core.js');

assert.ok(html.includes('id="noteSheetBackdrop"'), '하단 시트 배경이 있어야 한다');
assert.ok(html.includes('id="sheetReflection"'), '시트 묵상 입력이 있어야 한다');
assert.ok(html.includes('data-action="openSelectedNoteSheet"'), '구절 선택에서 일기 쓰기 진입이 있어야 한다');
assert.ok(html.includes('data-action="saveNoteSheet"'), '시트 저장 버튼이 있어야 한다');
assert.ok(html.includes('/css/note-sheet.css'), '시트 CSS가 연결되어야 한다');
assert.ok(css.includes('max-height:min(88dvh,100%)'), '키보드 대응 최대 높이가 있어야 한다 (v193 보이는 화면 높이로 제한)');
assert.ok(css.includes('overflow:auto'), '시트 안 스크롤이 있어야 한다');

assert.ok(vn.includes("const NOTE_DRAFT_KEY='noteDraft_v1'"), '임시 저장 키는 noteDraft_v1');
assert.ok(vn.includes('function openNoteSheet'), 'openNoteSheet가 있어야 한다');
assert.ok(vn.includes('function saveNoteSheet'), 'saveNoteSheet가 있어야 한다');
assert.ok(vn.includes('function restoreNoteDraft'), '임시 저장 복구가 있어야 한다');
assert.ok(vn.includes('clearNoteDraft();'), '저장 후 임시 저장을 지워야 한다');
assert.ok(!cloudCore.includes('noteDraft_v1'), '임시 저장은 동기화 키에 넣지 않는다');

assert.ok(p40.includes('openNoteSheet({'), '40주간 일기 쓰기는 하단 시트로 연다');
assert.ok(!p40.includes("view('notes');\n  try {\n    const ndate"), '40주간 일기 쓰기가 일기 화면으로 이동하면 안 된다');
assert.ok(app.includes('openSelectedNoteSheet: function()'), 'ACTIONS에 시트 진입이 있어야 한다');
assert.ok(app.includes('noteDraftInput: function(el)'), 'ACTIONS에 임시 저장 입력이 있어야 한다');
console.log('note-sheet-v192 ok');
