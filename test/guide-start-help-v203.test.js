'use strict';
/** v203: Logos Library 안내 — 처음 시작하기 따라 하기 + 궁금할 때 찾기. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const guide = read('js/guide.js');
const home = read('js/logos-home.js');
const app = read('js/app.js');
const css = read('css/guide.css') + read('css/logos-home.css');
const sw = read('sw.js');

assert.match(sw, /CACHE_VERSION = 'v208-today-note-web-simplify'/, 'CACHE_VERSION v203');
assert.ok(read('VSCODE.md').includes('v208-today-note-web-simplify'), 'VSCODE 버전');
assert.ok(html.includes('id="guidePageTitle">Logos Library 안내</h1>'), '안내 제목');
assert.ok(html.includes('src="/icons/logos-signature.webp"'), 'Logos 시그니처');
assert.ok(home.includes('처음 오셨나요? 따라 하며 시작하기'), '서재 처음 안내 입구');
assert.ok(home.includes('data-action="openGuideStart"'), '처음 안내 입구 동작');
for (const action of ['setGuideMode', 'setGuideStep', 'setGuideHelpCategory', 'openGuideStart']) {
  assert.ok(app.includes(action + ':'), '동작 등록: ' + action);
}
for (const text of ['처음 시작하기', '궁금할 때 찾기', '기간과 하루 분량을 정하세요', '기간으로 정하기', '하루 분량으로 정하기', '종료일로 정하기', '자세히 설정 열기', '주일 제외', '기간·분량을 바꾸고 싶어요']) {
  assert.ok(guide.includes(text), '안내 문구: ' + text);
}
assert.ok(!guide.includes('오늘의 말씀 보기」 버튼'), '없는 홈 버튼 안내 없음');
assert.ok(css.includes('.guide-mode-tabs{'), '안내 방식 탭 CSS');
assert.ok(css.includes('.library-first-guide'), '처음 안내 입구 CSS');

function loadGuide(states) {
  const host = { innerHTML: '' };
  const views = [];
  const window = {
    matchMedia: () => ({ matches: false }),
    setTimeout: (fn) => fn(),
    view: (id) => views.push(id),
    readingProgramStates: () => states,
    toast: () => {},
  };
  const document = { getElementById: (id) => id === 'guideContent' ? host : { scrollIntoView() {} } };
  vm.runInNewContext(guide, { window, document, console, String, Array, Number });
  return { host, views, window };
}

let loaded = loadGuide([]);
assert.ok(loaded.host.innerHTML.includes('로그인 없이 시작할 수 있습니다'), '처음 온 사람은 따라 하기 첫 단계');
loaded.window.setGuideStep(2);
assert.ok(loaded.host.innerHTML.includes('100일 · 40주간 · 1년 · 2년'), '기간 선택 안내');
loaded.window.setGuideMode('help');
loaded.window.setGuideHelpCategory('pace');
assert.equal((loaded.host.innerHTML.match(/class="guide-faq"/g) || []).length, 3, '기간·분량 답만 표시');

loaded = loadGuide([{ id: 'chrono', progress: { state: 'in_progress' } }]);
assert.ok(loaded.host.innerHTML.includes('궁금한 주제를 고르면'), '진행 중인 사람은 궁금할 때 찾기부터');
loaded.window.setGuideMode('start');
assert.ok(loaded.host.innerHTML.includes('오늘 분량을 읽으세요'), '진행 중 따라 하기는 오늘 분량 단계부터');

loaded = loadGuide([{ id: 'malssumgil', progress: { state: 'paused' } }]);
assert.ok(loaded.host.innerHTML.includes('나에게 맞는 책을 고르세요'), '중단 중 따라 하기는 책 고르기부터');

console.log('guide-start-help-v203: ok');
