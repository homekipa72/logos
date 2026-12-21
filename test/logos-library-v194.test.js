'use strict';
// v194 Logos Library, v196 B안 진행 책 중심.
// - 진행 중에는 큰 책과 작은 책 세 권, 처음에는 안내와 선택 책장을 보여준다.
// - 책 클릭은 바로 진행하고, 기록 책은 묵상 노트 전체 보기로 간다.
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

assert.match(sw, /CACHE_VERSION = 'v211-unused-safe-cleanup'/, 'CACHE_VERSION은 v211-unused-safe-cleanup');
assert.ok(html.includes('id="logosProgramList"'), '서재 자리');
assert.ok(html.includes('<section id="programEntry"'), '묵상 노트 기록 화면');
const entrySection = html.slice(html.indexOf('<section id="programEntry"'),
  html.indexOf('<section id="read"'));
assert.ok(entrySection.includes('id="programEntryBody"'), '기록 화면 본문 자리');
assert.ok(!entrySection.includes('class="home-hero"'), 'v195: 진입 화면 아래 이전 메인은 없다');
assert.ok(!homeJs.includes('renderHomeVerse()'), 'v195: 진입 화면에서 이전 메인 구절을 그리지 않는다');
assert.ok(homeJs.includes('Logos Library'), '제목은 Logos Library');
assert.ok(!homeJs.includes('엠마오 길에서'), '시그니처 문장은 넣지 않는다');
for (const t of ['말씀의 길', '연대순 통독', '성경통독 40주간', '오늘의 말씀', '묵상 노트', '100주간']) {
  assert.ok(homeJs.includes(t), '책장에 ' + t + ' 책이 있다');
}
assert.ok(homeJs.includes('library-active'), '진행 책 중심 화면');
assert.ok(homeJs.includes("album: { title: '증표·인증서'"), '증표·인증서 작은 책');
assert.ok(homeJs.includes('library-select-books'), '처음·완료·중단·삭제 뒤 선택 책장');
assert.ok(homeJs.includes('data-action="programPrimary"'), 'v198: 책 클릭은 바로 진행');
assert.ok(homeJs.includes('묵상 노트'), '기록 책 이름은 묵상 노트');
assert.ok(html.includes('id="noteProgramChips"'), '프로그램별 기록 칩');
assert.ok(!html.includes('id="noteTypeChips"'), 'v200: 기록 종류 칩은 없다');
assert.ok(appJs.includes('programPrimary: function'), '직접 진행 액션 연결');
assert.ok(!appJs.includes('openLibraryCase: function'), 'v211: 버튼 없는 진열장 액션 연결은 없다');
assert.ok(!homeJs.includes('style='), '인라인 style 없음(CSP)');
assert.ok(homeCss.includes('@media (min-width:720px)'), '태블릿 반응형');
assert.ok(homeCss.includes('@media (min-width:1024px)'), '데스크톱 반응형');
assert.doesNotMatch(homeCss, /(?<![-\w])color:\s*var\(--gold\)/,
  '글자색에는 --gold 대신 --gold-text');
assert.ok(read('scripts/run-tests.js').includes('test/logos-library-v194.test.js'),
  '신규 테스트를 실행기 목록에 연결한다');

console.log('logos-library-v194: ok');
