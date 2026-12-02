'use strict';
/**
 * 가이드 콘텐츠·렌더·접근성 심화 테스트
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'js', 'guide.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'css', 'app.css'), 'utf8');

// ---------- 정적 셸 (index.html / CSS) ----------
assert.match(html, /class="skip-link"[^>]*href="#main"/, 'skip link to #main');
assert.match(html, /id="main"/, 'main landmark id');
assert.match(html, /<section id="guide"[^>]*aria-labelledby="guidePageTitle"/, 'guide section labelled');
assert.match(html, /id="guidePageTitle"/, 'guide page title id');
assert.match(html, /id="guideContent"/, 'guide content host');
assert.match(html, /data-v="guide"/, 'nav entry for guide');
assert.match(html, /data-action="finishOnboard"\s+data-arg="guide"/, 'onboarding can open guide');

assert.match(css, /\.skip-link/, 'skip-link styles exist');
assert.match(css, /:focus-visible/, 'focus-visible styles');
assert.match(css, /prefers-reduced-motion/, 'reduced motion styles');

// ---------- 가짜 브라우저 환경 ----------
const focused = [];
const ariaLabels = [];
const scrolls = [];
const views = [];
let reducedMotion = false;
let activeGuideNav = true;

const heading = {
  focus() { focused.push('heading'); },
  setAttribute() {},
};
const topicsHeading = {
  focus() { focused.push('guideTopicsHeading'); },
  id: 'guideTopicsHeading',
};
const guideTopicsEl = {
  scrollIntoView(options) { scrolls.push({ target: 'guideTopics', behavior: options && options.behavior }); },
};
const host = {
  innerHTML: '',
  scrollIntoView() {},
  querySelector(sel) {
    if (sel === '.guide-heading') return heading;
    return null;
  },
};

const guideNavButtons = [
  {
    classList: { contains(c) { return c === 'active' ? activeGuideNav : false; } },
    setAttribute(name, value) { if (name === 'aria-label') ariaLabels.push(value); },
    removeAttribute(name) { if (name === 'aria-label') ariaLabels.push(null); },
  },
];

const window = {
  matchMedia(q) {
    assert.match(String(q), /prefers-reduced-motion/, 'matchMedia queries reduced motion');
    return { matches: reducedMotion };
  },
  setTimeout(fn) { fn(); },
  view(id) {
    views.push(id);
    if (id === 'guide' && window.renderGuide) window.renderGuide();
  },
  toast(message) { this.lastToast = message; },
};

const document = {
  getElementById(id) {
    if (id === 'guideContent') return host;
    if (id === 'guideTopics') return guideTopicsEl;
    if (id === 'guideTopicsHeading') return topicsHeading;
    return {
      scrollIntoView(options) { scrolls.push({ target: id, behavior: options && options.behavior }); },
      focus() { focused.push(id); },
    };
  },
  querySelectorAll(sel) {
    if (sel === '[data-v="guide"]') return guideNavButtons;
    return [];
  },
};

vm.runInNewContext(src, { window, document, console, String, Array });

const topics = window.logosGuideTopics;
assert.ok(Array.isArray(topics), 'topics exported');
assert.equal(topics.length, 8, 'exactly eight guide topics');
assert.equal(new Set(topics.map((t) => t.id)).size, 8, 'topic ids unique');

// 콘텐츠 품질
const idPattern = /^[a-z0-9-]+$/;
for (const topic of topics) {
  assert.ok(idPattern.test(topic.id), `${topic.id} id is slug-safe`);
  assert.ok(topic.title && topic.title.length >= 2, `${topic.id} title`);
  assert.ok(topic.summary && topic.summary.length >= 8, `${topic.id} summary`);
  assert.ok(topic.purpose && topic.purpose.length >= 8, `${topic.id} purpose`);
  assert.ok(topic.steps.length >= 3 && topic.steps.length <= 5, `${topic.id} has 3–5 steps`);
  for (const step of topic.steps) {
    assert.equal(typeof step, 'string');
    assert.ok(step.length > 0, `${topic.id} empty step`);
  }
  assert.ok(topic.destination, `${topic.id} destination`);
  assert.ok(topic.destinationLabel, `${topic.id} destinationLabel`);
}

// ---------- 홈 마크업 접근성 ----------
assert.match(host.innerHTML, /Logos 사용 안내/);
assert.equal((host.innerHTML.match(/class="guide-topic-card"/g) || []).length, 8);

assert.match(host.innerHTML, /id="guideTopics"/, 'topic list landmark id');
assert.match(host.innerHTML, /id="guideTopicsHeading"/, 'topic list heading id');
assert.match(host.innerHTML, /class="guide-heading"[^>]*tabindex="-1"/, 'home heading is focusable programmatically');
assert.match(host.innerHTML, /<h2 class="guide-heading"[^>]*tabindex="-1"/, 'home uses h2 guide-heading');
assert.match(host.innerHTML, /<h2[^>]*id="guideTopicsHeading"[^>]*tabindex="-1"/, 'topics heading is h2 and focusable');
assert.match(host.innerHTML, /role="img"[^>]*aria-label="[^"]+"/, 'decorative hero has accessible name');
assert.match(host.innerHTML, /data-action="scrollGuideTopics"/, 'scroll to topics action');
assert.match(host.innerHTML, /data-action="reopenGuideWelcome"/, 'reopen welcome action');

// 카드: 버튼, type, data-action, 제목이 이름 역할
const cardButtons = host.innerHTML.match(/<button\b[^>]*class="guide-topic-card"[^>]*>/g) || [];
assert.equal(cardButtons.length, 8, 'eight topic cards as buttons');
for (const btn of cardButtons) {
  assert.match(btn, /type="button"/, 'card button type');
  assert.match(btn, /data-action="openGuideTopic"/, 'card opens topic');
  assert.match(btn, /data-arg="[a-z0-9-]+"/, 'card has topic id');
}

// ---------- 상세 마크업 접근성 ----------
window.openGuideTopic('reading-plan');
assert.equal(views.at(-1), 'guide');
assert.match(host.innerHTML, /말씀의 길/);
assert.match(host.innerHTML, /class="guide-heading"[^>]*tabindex="-1"/, 'detail heading focusable');
assert.match(host.innerHTML, /<article\b/, 'detail wrapped in article');
assert.match(host.innerHTML, /<h2 class="guide-heading"/, 'detail has h2 title');
assert.match(host.innerHTML, /role="img"[^>]*aria-label="[^"]+"/, 'detail placeholder has accessible name');
assert.match(host.innerHTML, /class="guide-detail-steps"/, 'detail steps list class');
assert.match(host.innerHTML, /<ol\b/, 'steps use ordered list');
assert.match(host.innerHTML, /aria-label="다른 가이드"/, 'pager nav labelled');
assert.match(host.innerHTML, /data-action="openGuideHome"/, 'back to guide home');
assert.match(host.innerHTML, /data-action="openGuideDestination"/, 'destination CTA');

// 장식 화살표는 보조공학에서 숨김
assert.match(host.innerHTML, /aria-hidden="true">→</, 'decorative arrow hidden');

// 활성 내비 aria-label에 주제명
assert.ok(
  ariaLabels.some((v) => typeof v === 'string' && v.includes('사용방법') && v.includes(topics.find((t) => t.id === 'reading-plan').title)),
  'nav aria-label includes topic title'
);

// 첫/마지막 토픽 페이지네이션 경계
window.openGuideTopic(topics[0].id);
assert.match(host.innerHTML, /첫 번째 안내/, 'first topic pager boundary');
assert.doesNotMatch(host.innerHTML, /data-action="openGuideTopic"[^>]*>←/, 'no prev on first');

window.openGuideTopic(topics[topics.length - 1].id);
assert.match(host.innerHTML, /마지막 안내/, 'last topic pager boundary');

// 중간 토픽: 이전·다음 모두
const mid = topics[Math.floor(topics.length / 2)];
window.openGuideTopic(mid.id);
assert.match(host.innerHTML, /data-action="openGuideTopic"/, 'mid topic has pager actions');
const pagerPrev = host.innerHTML.includes('←');
const pagerNext = host.innerHTML.includes('→');
assert.ok(pagerPrev && pagerNext, 'middle topic has prev and next affordances');

// ---------- 포커스 관리 ----------
focused.length = 0;
window.openGuideTopic('reading-plan');
assert.ok(focused.includes('heading'), 'opening topic focuses heading');

focused.length = 0;
window.openGuideHome();
assert.ok(focused.includes('heading'), 'home focuses heading');
assert.ok(ariaLabels.includes(null), 'home clears nav aria-label');

// ---------- 스크롤·reduced motion ----------
scrolls.length = 0;
reducedMotion = false;
window.scrollGuideTopics();
assert.ok(scrolls.some((s) => s.target === 'guideTopics' && s.behavior === 'smooth'), 'default smooth scroll');
assert.ok(focused.includes('guideTopicsHeading'), 'scrollGuideTopics focuses list heading');

scrolls.length = 0;
reducedMotion = true;
window.openGuideDestination('settingsBackup');
assert.ok(
  scrolls.some((s) => s.target === 'settingsBackup' && s.behavior === 'auto'),
  'reduced motion uses auto scroll for anchors'
);

// ---------- 라우팅 ----------
const expected = {
  plan: 'plan', read: 'read', missa: 'missa', notes: 'notes', badges: 'badges', stats: 'stats',
  settingsBackup: 'settings', settingsReading: 'settings',
};
for (const [key, value] of Object.entries(expected)) {
  window.openGuideDestination(key);
  assert.equal(views.at(-1), value, `${key} → ${value}`);
}
window.openGuideDestination('unknown');
assert.match(window.lastToast, /연결할 화면/);

window.openGuideTopic('invalid-id');
assert.match(host.innerHTML, /Logos 사용 안내|기능별 사용방법|통독/, 'invalid topic keeps current content');

// ---------- XSS: escapeHtml ----------
// 토픽 타이틀에 스크립트가 들어가도 이스케이프되는지 확인하기 위해
// 런타임 topics를 직접 오염시킨 뒤 상세 렌더
const dirty = topics[0];
const savedTitle = dirty.title;
dirty.title = '<img src=x onerror=alert(1)>';
window.openGuideTopic(dirty.id);
assert.doesNotMatch(host.innerHTML, /<img src=x/, 'title escaped in detail');
assert.match(host.innerHTML, /&lt;img src=x/, 'escaped entities present');
dirty.title = savedTitle;

// 홈 카드에서도 이스케이프
dirty.title = '<script>evil()</script>';
window.openGuideHome();
assert.doesNotMatch(host.innerHTML, /<script>evil\(\)<\/script>/, 'title escaped on home cards');
assert.match(host.innerHTML, /&lt;script&gt;/, 'script tag escaped on home');
dirty.title = savedTitle;

// ---------- 소스 계약: 인라인 핸들러 금지 ----------
assert.doesNotMatch(src, /\son\w+\s*=\s*["']/, 'guide.js has no inline event attributes in strings');
assert.match(src, /tabindex="-1"/, 'programmatic focus target');
assert.match(src, /aria-label="다른 가이드"/, 'pager label in source');
assert.match(src, /aria-hidden="true"/, 'decorative aria-hidden in source');
assert.match(src, /prefers-reduced-motion/, 'reduced motion respected');

console.log('guide unit tests: OK (content, a11y markup, focus, motion, routing, XSS escape)');
