'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'guide.js'), 'utf8');
const focused = [];
const heading = { focus() { focused.push('heading'); } };
const host = { innerHTML: '', scrollIntoView() {}, querySelector(sel) { return sel === '.guide-heading' ? heading : null; } };
const scrolls = [];
let reducedMotion = false;
const views = [];
const window = {
  matchMedia() { return { matches: reducedMotion }; },
  setTimeout(fn) { fn(); },
  view(id) { views.push(id); if (id === 'guide' && window.renderGuide) window.renderGuide(); },
  toast(message) { this.lastToast = message; }
};
const document = {
  getElementById(id) {
    if (id === 'guideContent') return host;
    return { scrollIntoView(options) { scrolls.push(options && options.behavior); }, focus() { focused.push(id); } };
  },
  querySelectorAll() { return []; }
};
vm.runInNewContext(src, { window, document, console, String, Array });

const topics = window.logosGuideTopics;
assert.equal(topics.length, 8, 'exactly eight guide topics');
assert.equal(new Set(topics.map((topic) => topic.id)).size, 8, 'topic ids are unique');
for (const topic of topics) {
  assert.ok(topic.title && topic.summary && topic.purpose, `${topic.id} has required copy`);
  assert.ok(topic.steps.length >= 3 && topic.steps.length <= 5, `${topic.id} has 3–5 steps`);
  assert.ok(topic.destination, `${topic.id} has a destination`);
}
assert.match(host.innerHTML, /로고스 사용 안내/);
assert.equal((host.innerHTML.match(/class="guide-topic-card"/g) || []).length, 8, 'home renders eight topic cards');

window.openGuideTopic('reading-plan');
assert.equal(views.at(-1), 'guide');
assert.match(host.innerHTML, /통독 계획 만들기/);
assert.match(host.innerHTML, /오늘의 분량 미리보기를 살펴봅니다/);
window.openGuideTopic('invalid-id');
assert.equal(views.at(-1), 'guide', 'unknown topic does not replace current state');
window.openGuideHome();
assert.match(host.innerHTML, /기능별 사용방법/);

const expected = {
  plan:'plan', read:'read', missa:'missa', notes:'notes', badges:'badges', stats:'stats',
  settingsBackup:'settings', settingsReading:'settings'
};
for (const [key, value] of Object.entries(expected)) {
  window.openGuideDestination(key);
  assert.equal(views.at(-1), value, `${key} routes to ${value}`);
}
window.openGuideDestination('unknown');
assert.match(window.lastToast, /연결할 화면/);

// 화면 전환 후 제목으로 포커스를 옮겨 키보드·스크린리더 사용자가 위치를 잃지 않게 한다
focused.length = 0;
window.openGuideTopic('badges');
assert.deepEqual(focused, ['heading'], 'detail heading receives focus after opening a topic');
focused.length = 0;
window.openGuideHome();
assert.deepEqual(focused, ['heading'], 'home heading receives focus after returning');
assert.match(host.innerHTML, /class="guide-heading" tabindex="-1"/);
window.openGuideTopic('badges');
assert.match(host.innerHTML, /class="guide-heading" tabindex="-1">통독 인증/);

// 모션 설정 존중: 줄이기 설정이면 부드러운 스크롤을 쓰지 않는다
scrolls.length = 0; focused.length = 0;
window.scrollGuideTopics();
assert.equal(scrolls.at(-1), 'smooth');
assert.ok(focused.includes('guideTopicsHeading'), 'topics heading focused after scroll');
reducedMotion = true;
window.scrollGuideTopics();
assert.equal(scrolls.at(-1), 'auto', 'reduced motion disables smooth scrolling');
window.openGuideDestination('settingsBackup');
assert.equal(scrolls.at(-1), 'auto', 'anchor scroll also honors reduced motion');

// 환영 안내 다시 보기는 앱의 대화상자 열기 함수로 위임한다
let opened = 0;
window.openOnboardModal = () => { opened += 1; };
window.reopenGuideWelcome();
assert.equal(opened, 1, 'reopen delegates to openOnboardModal exactly once');

// 마크업 계약: 본문 전체를 aria-live로 두지 않고, 메뉴 이름은 사용방법으로 통일한다
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
assert.match(html, /<div id="guideContent"><\/div>/, 'guideContent is not an aria-live region');
assert.doesNotMatch(html, /id="guideContent"[^>]*aria-live/);
const guideNav = html.match(/<button[^>]*data-v="guide"[^>]*>[\s\S]*?<\/button>/g) || [];
assert.equal(guideNav.length, 2, 'side and bottom navigation both have the guide entry');
for (const button of guideNav) assert.match(button, /사용방법/, 'menu entry is named 사용방법');
assert.match(html, /id="onboardModal"[^>]*role="dialog"[^>]*aria-modal="true"[^>]*aria-labelledby="onboardTitle"/);

console.log('guide unit tests: OK (8 topics, copy, rendering, destinations, focus, reduced motion, markup)');
