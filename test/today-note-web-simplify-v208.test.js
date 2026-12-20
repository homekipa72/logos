'use strict';
/** v208: 오늘 분량 안내 · 기록 종류 통일 · 웹 지도 요약 · 호환 코드 제거. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const notesDomain = require('../js/notes-domain.js');

assert.match(read('sw.js'), /CACHE_VERSION = 'v208-today-note-web-simplify'/, 'CACHE_VERSION v208');

// 1. 오늘 분량 안내: 알약 줄 아래, 기존 판정 재사용
const home = read('js/logos-home.js');
assert.ok(home.includes('function libraryTodayPortionHtml(id)'), '오늘 분량 안내 함수');
assert.ok(home.includes('todayHtml: libraryTodayPortionHtml(p.id)'), '진행 책에 오늘 분량 연결');
assert.ok(home.includes("libraryTodayBox('오늘 분량 완료 ✓'"), '완료 표시');
assert.ok(home.includes('다음 분량은'), '다음 분량 날짜 안내');
assert.ok(home.includes('마지막으로 읽은 곳'), '마지막 읽은 곳 표시');
assert.ok(read('css/logos-home.css').includes('.library-today-portion'), '오늘 분량 스타일');

// 2. 기록 종류 두 가지 통일
assert.deepEqual(Object.keys(notesDomain.TYPE_LABELS).sort(), ['meditation-note', 'verse-meditation']);
assert.equal(notesDomain.TYPE_LABELS['meditation-note'], '묵상 노트');
assert.equal(notesDomain.noteRecordType({ kind: 'note', context: { programId: 'malssumgil' } }), 'meditation-note');
assert.equal(notesDomain.noteRecordType({ kind: 'verse' }), 'verse-meditation');
for (const f of ['index.html', 'js/logos-home.js', 'js/notes.js', 'js/guide.js', 'js/navigation.js']) {
  const src = read(f);
  assert.ok(!src.includes('순례일기') && !src.includes('순례 묵상 노트'), f + ' 옛 라벨 없음');
}
assert.ok(read('js/plans-ui.js').includes('묵상 쓰기'), '작성 버튼 묵상 쓰기');

// 3. 웹 여백 지도 요약
const html = read('index.html');
assert.ok(html.includes('class="read-layout"') && html.includes('id="readMapSummary"'), '읽기 레이아웃·지도 요약 자리');
assert.ok(read('css/read.css').includes('@media(min-width:1024px)'), '1024px 이상에서만 곁들임');
assert.ok(read('js/stats.js').includes('function renderReadMapSummary()'), '지도 요약 렌더');
assert.ok(read('js/navigation.js').includes('renderReadMapSummary()'), '읽기 진입 때 지도 요약 갱신');

// 4. 호환 코드 제거, 유지 규칙 확인
assert.ok(!read('js/notes.js').includes('assignNoteSource'), '출처 지정 예외 제거');
assert.ok(!read('js/badge-progress.js').includes('legacyCommon'), '공통 기록 양쪽 표시 제거');
assert.ok(!read('js/plans-ui.js').includes('legacyPlanTypeTarget'), '옛 계획 전환 제거');
assert.ok(!read('js/certificate-issue.js').includes('certificateCheckChar'), '옛 인증서 번호 제거');
assert.ok(read('js/backup.js').includes('if(data.v!==2) return false;'), '현재 백업 형식만 복원');
assert.ok(read('js/cloud-sync.js').length > 0, '동기화 코드 유지');

console.log('today-note-web-simplify v208 tests: OK');
