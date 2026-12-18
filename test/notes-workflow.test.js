'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const notesDomain = require('../js/notes-domain.js');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const app = ['plans-domain.js','plans-storage.js','plans-ui.js','reader.js','navigation.js','dialogs.js','verse-selection.js','verse-shelf.js','verse-note.js','home.js','read-preview.js','pwa-install.js','app.js','notes.js'].map(f=>fs.readFileSync(path.join(root,'js/'+f),'utf8')).join('\n');
const appSource = app;

// The notes screen has the requested three-part order.
// 6단계: 구절 보관함(책갈피·밑줄·메모) 화면을 정리한다. 구절 묵상은 남는다.
const notesSection = html.slice(html.indexOf('<section id="notes"'), html.indexOf('</section>', html.indexOf('<section id="notes"')));
const order = ['순례 묵상 노트', '보관 기록', 'noteList'];
let previous = -1;
for (const label of order) {
  const index = notesSection.indexOf(label);
  assert.ok(index > previous, `${label} appears in the requested order`);
  previous = index;
}
assert.ok(!notesSection.includes('구절 보관함'), '구절 보관함 섹션은 노트 화면에 남지 않는다');

// Verse selection is the only reading toolbar; its actions are exact.
// 6단계: 카드·책갈피·밑줄·메모 버튼을 뺀다. 전체·복사·구절 묵상·닫기만 남긴다.
const barMatch = html.match(/<div id="selectBar"[^>]*>([\s\S]*?)<\/div>/);
assert.ok(barMatch, 'verse selection toolbar exists');
const actions = [...barMatch[1].matchAll(/<button[^>]*>([^<]+)<\/button>/g)].map(m => m[1].trim());
assert.deepEqual(actions, ['전체', '공유', '구절 묵상', '선택 완료', '닫기']); // v200: 모든 프로그램에서 순례 일기 버튼 삭제
assert.ok(!html.includes('id="copyBar"'), 'separate copy toolbar removed');
assert.ok(!html.includes('id="copyHint"'), 'separate copy mode hint removed');
assert.ok(!notesSection.includes('묵상 기록하기') && !notesSection.includes('data-action="saveNote"'), 'v200: 순례 묵상 노트에는 작성 공간이 없다');
assert.ok(html.includes('id="sheetVersePreview"'), '선택 구절은 하단 시트에서 확인한다');
assert.ok(!html.includes('id="verseMeditationList"'), '구절 묵상 별도 카드는 기록 확인 탭으로 합쳤다 (v163)');
// 6단계: 보관함 화면은 없애지만, 이미 저장된 보관 기록 데이터는 건드리지 않는다.
// verse-shelf.js 저장 함수와 verseShelf_v1 키 읽기는 그대로 둔다.
assert.ok(!html.includes('id="verseShelfList"'), '구절 보관함 목록은 화면에 남지 않는다');
assert.ok(!html.includes('id="verseShelfSection"'), '구절 보관함 섹션은 화면에 남지 않는다');
assert.ok(!html.includes('data-action="saveSelectedShelf"'), '보관함 저장 버튼은 선택 바에 남지 않는다');
assert.ok(!html.includes('data-action="openSelectedVerseCard"'), '카드 버튼은 선택 바에 남지 않는다');
assert.ok(app.includes('function addVerseShelf'), '보관함 저장 함수(addVerseShelf)는 그대로 둔다');
assert.ok(app.includes('function persistVerseShelf'), '보관함 저장(persistVerseShelf)은 그대로 둔다');
assert.ok(app.includes("jget('verseShelf_v1'"), '보관 기록 데이터(verseShelf_v1)는 그대로 읽는다');
assert.ok(html.indexOf('/js/notes-domain.js') < html.indexOf('/js/notes.js'), 'notes domain loads before notes UI');

// Existing one-line entries remain classified by the real domain module.
assert.equal(notesDomain.isVerseMeditation({ kind: 'verse' }), true);
assert.equal(notesDomain.isVerseMeditation({ kind: 'line' }), true);
assert.equal(notesDomain.isVerseMeditation({ kind: 'note', reflection: '묵상' }), false);
assert.ok(appSource.includes('notesDomain.filterAndSortNotes'), 'notes UI delegates list filtering and sorting');
assert.ok(!appSource.includes('recentVerseMeditations'), '구절 묵상은 기록 확인 탭에서 본다 (v163)');

// Saved-note renderer includes scripture reference, scripture text, meditation and resolution.
const viewFn = appSource.match(/function noteViewHtml\(n,showActions\)\s*\{[\s\S]*?\n\}/);
assert.ok(viewFn, 'saved note renderer exists');
const context = {
  safe: value => String(value || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'),
  notesDomain,
  noteContextLabel: n => (n.context && n.context.programId === 'program40')
    ? '성경통독 40주간 제' + n.context.week + '주' : ''
};
const noteViewHtml = vm.runInNewContext(`(${viewFn[0]})`, context);
const rendered = noteViewHtml({
  id: 'test', kind: 'note', verse: '창세기 1,1', verseText: '한처음에 하느님께서 하늘과 땅을 창조하셨다.',
  reflection: '하느님의 창조를 묵상합니다.', resolution: '오늘 감사하며 살겠습니다.',
  gratitude: '하루를 주신 하느님께 감사합니다.'
});
for (const text of ['창세기 1,1', '성경 본문', '한처음에 하느님께서', '하느님의 창조를 묵상합니다.', '말씀 살기', '오늘 감사하며 살겠습니다.', '오늘의 감사', '하루를 주신 하느님께 감사합니다.']) {
  assert.ok(rendered.includes(text), `saved note shows ${text}`);
}

// v190(1-A): 프로그램 출처 메타정보는 기존 기록을 건드리지 않고 새 기록에만 더한다.
assert.ok(appSource.includes('n.context=o.context'), 'addNote stores program context when given');
assert.ok(appSource.includes('pendingNoteContext'), 'diary save consumes pending program context');
assert.ok(html.includes('id="noteSheetHint"'), 'writing sheet shows which program the record belongs to');
const withContext = noteViewHtml({
  id: 'test2', kind: 'note', verse: '마르코 4,14', reflection: '씨 뿌리는 사람',
  context: { programId: 'program40', week: 6, day: 6, range: '마르코 4,14-20' }
});
assert.ok(withContext.includes('성경통독 40주간 제6주'), 'saved note shows program origin');
assert.ok(rendered.includes('기존 기록'), 'existing notes without context stay in legacy records');

console.log('notes workflow tests: OK (section order, unified verse selection, shelf UI removed but data kept, saved note fields)');
