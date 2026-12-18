'use strict';
// v193: 순례 일기와 40주간 묵상 분리.
// - 묵상 일기장 프로그램·종류 칩으로 출처와 종류를 구별
// - 40주간 이름은 일기가 아니라 묵상(묵상 쓰기·묵상 ✓)
// - 오늘의 말씀 선택·읽기 경유 구절 선택도 40주간 묵상으로 저장
// - 시트 키보드 대응(visualViewport 높이 맞춤·저장 버튼 고정)
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const vn = read('js/verse-note.js');
const p40 = read('js/program-40weeks-ui.js');
const notes = read('js/notes.js');
const css = read('css/note-sheet.css');

assert.ok(html.includes('data-f="program40" data-action="setNoteProgramFilter" data-arg="program40">성경통독 40주간</button>'), '40주간 출처 칩');
assert.ok(html.includes('data-f="pilgrim-diary" data-action="setNoteTypeFilter" data-arg="pilgrim-diary">순례 일기</button>'), '순례 일기 종류 칩');
assert.ok(html.includes('data-f="verse-meditation" data-action="setNoteTypeFilter" data-arg="verse-meditation">구절 묵상</button>'), '구절 묵상 종류 칩');
assert.ok(html.includes('data-action="openSelectedNoteSheet">순례 일기</button>'),
  '읽기 화면 선택 바 버튼은 순례 일기로 구분한다');

assert.ok(p40.includes('>묵상 쓰기</button>'), '40주간 버튼은 묵상 쓰기다');
assert.ok(p40.includes('묵상 ✓'), '주차 상세 표시는 묵상 ✓다');
assert.ok(!p40.includes('일기 쓰기') && !p40.includes('일기 ✓'),
  '40주간 화면에 일기 이름이 남으면 안 된다');
assert.ok(p40.includes('function program40NoteContext'), '출처 생성은 한 곳에서 한다');
assert.ok(p40.includes('pendingNoteContext = program40NoteContext(week, day, entry);'),
  '오늘의 말씀 선택 경로도 40주간 출처를 남긴다');
assert.ok(p40.includes('setNoteReadingContext(context)'),
  '40주간 읽기 진입이 출처를 기억한다');

assert.ok(vn.includes('function setNoteReadingContext'), '읽기 출처 기억 함수가 있어야 한다');
assert.ok(vn.includes('function noteContextInRange'), '고른 구절이 그날 범위 안일 때만 프로그램 출처로 저장한다');
assert.ok(vn.includes('PROGRAM_LABELS[noteSheetContext.programId]'), '시트 제목이 출처에 따라 나뉜다');
assert.ok(vn.includes('function fitNoteSheetToViewport'), '키보드 높이 맞춤 함수가 있어야 한다');
assert.ok(vn.includes('window.visualViewport'), '보이는 화면 높이를 기준으로 맞춘다');
assert.ok(css.includes('.note-sheet-actions{position:sticky'),
  '저장 버튼은 시트 아래에 고정한다');
assert.ok(notes.includes('PROGRAM_LABELS[pid]') && notes.includes('TYPE_LABELS[type]'), '기록 카드가 출처와 종류를 함께 표시한다');

assert.ok(p40.includes("item('notes', '묵상노트'"), '상단 메뉴에 묵상노트 항목이 있다');
assert.ok(p40.includes('function program40NotesHtml'), '묵상노트 섹션 화면이 있다');
assert.ok(p40.includes("program40View.mode === 'notes'"), '묵상노트 모드를 그린다');
assert.ok(p40.includes('묵상 일기장 전체 보기'), '전체 기록은 묵상 일기장으로 잇는다');
assert.ok(p40.includes('data-action="startEditNote"') && p40.includes('data-action="deleteNote"'), '40주간 안에서 수정·삭제한다');
const app = read('js/app.js');
assert.ok(app.includes("kind==='notes') openProgram40Notes()"), '묵상노트 메뉴 동작이 연결된다');
assert.ok(app.includes('openNoteRecords: function'), '기록 확인 이동 동작이 있다');

console.log('note separation v193 tests: OK (chips, naming, entry paths, keyboard fit, notes section)');
