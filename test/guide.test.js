'use strict';
/**
 * 가이드 콘텐츠·렌더·접근성 테스트 (화면 정리 C: 한 화면 안내)
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'js', 'guide.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = require('./css-all').readCss();

// ---------- 정적 셸 (index.html / CSS) ----------
assert.match(html, /class="skip-link"[^>]*href="#main"/, 'skip link to #main');
assert.match(html, /id="main"/, 'main landmark id');
assert.match(html, /<section id="guide"[^>]*aria-labelledby="guidePageTitle"/, 'guide section labelled');
assert.match(html, /id="guidePageTitle"/, 'guide page title id');
assert.match(html, /id="guideContent"/, 'guide content host');
assert.match(html, /data-v="guide"/, 'nav entry for guide');
assert.match(css, /\.skip-link/, 'skip-link styles exist');
assert.match(css, /:focus-visible/, 'focus-visible styles');
assert.match(css, /prefers-reduced-motion/, 'reduced motion styles');
// 상세 페이지·캡처 자리 표시는 없다.
assert.ok(!src.includes('캡처 준비 중'), '캡처 자리 표시 없음');
assert.ok(!src.includes('openGuideTopic'), '상세 페이지 동작 없음');

// ---------- 가짜 브라우저 환경 ----------
const scrolls = [];
const views = [];
let reducedMotion = false;
const host = { innerHTML: '', scrollIntoView() {}, querySelector() { return null; } };
const window = {
  matchMedia(q) {
    assert.match(String(q), /prefers-reduced-motion/, 'matchMedia queries reduced motion');
    return { matches: reducedMotion };
  },
  setTimeout(fn) { fn(); },
  view(id) { views.push(id); if (id === 'guide' && window.renderGuide) window.renderGuide(); },
  toast(message) { this.lastToast = message; },
};
const document = {
  getElementById(id) {
    if (id === 'guideContent') return host;
    return { scrollIntoView(options) { scrolls.push({ target: id, behavior: options && options.behavior }); }, focus() {} };
  },
  querySelectorAll() { return []; },
};
vm.runInNewContext(src, { window, document, console, String, Array });

const steps = window.logosGuideSteps;
const program40 = window.logosGuideProgram40;
const faqs = window.logosGuideFaqs;
assert.ok(Array.isArray(steps), 'steps exported');
assert.equal(steps.length, 6, '여정 여섯 단계 (v165 순례 일기 추가)');
assert.equal(program40.title, '성경통독 40주간', '40주간 별도 절 제목 (v182)');
assert.ok(program40.body.includes('41주에 걸쳐'), '40주간 실제 진행 41주 안내');
assert.ok(program40.body.includes('첫날부터 엿샛날까지'), '40주간 첫날부터 엿샛날까지 읽기 안내');
assert.ok(program40.body.includes('이렛날에는'), '40주간 이렛날 영상 안내');
assert.ok(program40.body.includes('90% 이상 시청하면 완료됩니다'), '40주간 영상 완료 기준 안내');
assert.ok(program40.detail.includes('어느 요일에 시작해도 좋고'), '40주간 시작 요일 자율 안내');
assert.ok(program40.detail.includes('실제 요일은 프로그램 화면에서 선택해 표시'), '40주간 요일 표시 선택 안내');
assert.ok(program40.detail.includes('주간 마스터 증서'), '40주간 주간 마스터 안내');
assert.ok(program40.detail.includes('기간 “40주간”과는 다른 프로그램'), '순례 만들기 기간과 구분');
assert.equal(program40.destination, 'program40', '40주간 화면 연결');
assert.ok(Array.isArray(faqs), 'faqs exported');
assert.equal(faqs.length, 4, '자주 묻는 것 네 개');
for (const step of steps) {
  assert.ok(step.title && step.title.length >= 2, 'step title');
  assert.ok(step.summary && step.summary.length >= 8, 'step summary');
  assert.ok(step.detail && step.detail.length >= 8, 'step detail');
  assert.ok(step.destination && step.destinationLabel, 'step destination');
}
for (const faq of faqs) {
  assert.ok(faq.title && faq.body && faq.body.length >= 20, 'faq content');
  assert.ok(faq.destination && faq.destinationLabel, 'faq destination');
}
// 핵심 안내 문구 유지: 1개 제한, 날짜 기준, 백업 위치.
assert.ok(src.includes('말씀의 길과 연대순 통독은 각각 계획 1개씩 보관할 수 있고'), '프로그램별 계획 안내');
assert.ok(src.includes('날짜는 기기 날짜 기준'), '오늘의 말씀 날짜 기준 안내');
assert.ok(!src.includes('백업 상태 카드'), '옛 백업 카드 언급 없음');
assert.ok(!/Logos의 화면/.test(src), '앱 명칭은 말씀의 길');

// ---------- 한 화면 마크업 ----------
assert.ok(!host.innerHTML.includes('guide-heading'), '안내 제목 중복 제거 (v169)');
assert.match(host.innerHTML, /시작하기/);
assert.equal((host.innerHTML.match(/class="guide-step"/g) || []).length, 6, '단계 여섯 개 렌더');
assert.equal((host.innerHTML.match(/class="guide-faq"/g) || []).length, 4, 'FAQ 네 개 렌더');
assert.match(host.innerHTML, /data-action="openGuideDestination" data-arg="plan"/, '시작 버튼은 순례 만들기로');
assert.ok(
  host.innerHTML.indexOf('여정 여섯 단계') < host.innerHTML.indexOf('성경통독 40주간') &&
  host.innerHTML.indexOf('성경통독 40주간') < host.innerHTML.indexOf('자주 묻는 것'),
  '40주간 별도 절은 여정 여섯 단계와 자주 묻는 것 사이 (v182)'
);
assert.match(host.innerHTML, /data-action="openGuideDestination" data-arg="program40"/, '40주간 열기 버튼');
for (const step of steps) assert.ok(host.innerHTML.includes(step.title), '단계 제목 표시: ' + step.title);
assert.ok(!host.innerHTML.includes('guide-topic-card'), '옛 토픽 카드 없음');

// ---------- 이동 동작 ----------
window.openGuideDestination('plan');
assert.equal(views[views.length - 1], 'plan', 'plan으로 이동');
window.openGuideDestination('program40');
assert.equal(views[views.length - 1], 'program40', '성경통독 40주간으로 이동');
window.openGuideDestination('settingsBackup');
assert.equal(views[views.length - 1], 'settings', '백업 설정으로 이동');
assert.ok(scrolls.some((s) => s.target === 'settingsBackup'), '백업 영역으로 스크롤');
window.openGuideDestination('없는곳');
assert.ok(window.lastToast, '잘못된 목적지는 안내 토스트');

// ---------- 이스케이프 ----------
steps[0].title = '<script>alert(1)</script>';
window.renderGuide();
assert.ok(!host.innerHTML.includes('<script>alert(1)</script>'), '제목 이스케이프');
assert.ok(host.innerHTML.includes('&lt;script&gt;'), '이스케이프된 제목 표시');

console.log('guide tests: OK (한 화면 안내·여섯 단계·40주간 별도 절·FAQ·이동·이스케이프)');
