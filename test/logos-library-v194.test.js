'use strict';
// v194 — Logos Library 서재 첫 화면 (C안 진열장). v195 진입 화면 정리 포함.
// - 첫 화면은 제목·벽 진열장·책장만 두고 이어 읽기는 진입 화면에 있다.
// - 책 클릭은 프로그램 진입 화면, 일기장은 공유 서재(전체 칩)로 간다.
// - 반응형 규칙(태블릿·데스크톱)과 캐시 버전 핀을 확인한다.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const homeJs = read('js/logos-home.js');
const homeCss = read('css/logos-home.css');
const appJs = read('js/app.js');
const sw = read('sw.js');

assert.match(sw, /CACHE_VERSION = 'v195-program-entry-clean'/, 'CACHE_VERSION은 v195-program-entry-clean');
assert.ok(html.includes('id="logosProgramList"'), '서재 자리');
assert.ok(html.includes('<section id="programEntry"'), '프로그램 진입 화면');
const entrySection = html.slice(html.indexOf('<section id="programEntry"'),
  html.indexOf('<section id="read"'));
assert.ok(entrySection.includes('id="programEntryBody"'), '진입 화면 본문 자리');
assert.ok(!entrySection.includes('class="home-hero"'), 'v195: 진입 화면 아래 이전 메인은 없다');
assert.ok(!homeJs.includes('renderHomeVerse()'), 'v195: 진입 화면에서 이전 메인 구절을 그리지 않는다');
assert.ok(homeJs.includes('Logos Library'), '제목은 Logos Library');
assert.ok(!homeJs.includes('엠마오 길에서'), '시그니처 문장은 넣지 않는다');
for (const t of ['말씀의 길', '연대순 통독', '성경통독 40주간', '오늘의 말씀', '묵상 일기장', '100주간']) {
  assert.ok(homeJs.includes(t), '책장에 ' + t + ' 책이 있다');
}
assert.ok(homeJs.includes('library-case'), '벽 진열장(C안)');
assert.ok(homeJs.includes('인증서함') && homeJs.includes('증표함'), '진열장 이름');
assert.ok(homeJs.includes('openProgramEntry'), '책 클릭은 진입 화면으로');
assert.ok(homeJs.includes("setNoteFilter('all')"), '일기장은 공유 서재 전체 보기로');
assert.ok(html.includes('data-f="all" data-action="setNoteFilter" data-arg="all">전체</button>'),
  '기록 확인 전체 칩');
assert.ok(appJs.includes('openProgramEntry: function'), '진입 액션 연결');
assert.ok(appJs.includes('openLibraryCase: function'), '진열장 액션 연결');
assert.ok(!homeJs.includes('style='), '인라인 style 없음(CSP)');
assert.ok(homeCss.includes('@media (min-width:720px)'), '태블릿 반응형');
assert.ok(homeCss.includes('@media (min-width:1024px)'), '데스크톱 반응형');
assert.doesNotMatch(homeCss, /(?<![-\w])color:\s*var\(--gold\)/,
  '글자색에는 --gold 대신 --gold-text');
assert.ok(read('scripts/run-tests.js').includes('test/logos-library-v194.test.js'),
  '신규 테스트를 실행기 목록에 연결한다');

console.log('logos-library-v194: ok');
