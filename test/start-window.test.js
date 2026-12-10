'use strict';
/**
 * 시작하기 창(v168, A안): 계획 없을 때만 메인에 뜨고, X는 이번 접속만,
 * 「오늘 하루 보지 않기」는 기기 날짜 기준으로 오늘 하루 숨긴다.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'js', 'home.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const guideSrc = fs.readFileSync(path.join(root, 'js', 'guide.js'), 'utf8');
const css = require('./css-all').readCss();

// ---------- 정적 마크업 ----------
const modalMatch = html.match(/<div class="modal hidden" id="startWindow"[^>]*>[\s\S]*?<\/ol>[\s\S]*?<\/div>\s*<\/div>/);
assert.ok(modalMatch, '시작하기 창 모달이 있다');
const modalHtml = modalMatch[0];
assert.ok(!/data-backdrop-close/.test(modalHtml), '배경을 눌러도 닫히지 않는다 (backdrop-close 없음)');
assert.match(modalHtml, /role="dialog" aria-modal="true" aria-labelledby="startWindowTitle"/, '대화상자 접근성 속성');
assert.match(modalHtml, /data-action="closeStartWindow" aria-label="시작하기 창 닫기">×</, 'X 닫기 버튼');
assert.match(modalHtml, /data-action="hideStartWindowToday">오늘 하루 보지 않기</, '오늘 하루 보지 않기 버튼');
assert.match(modalHtml, /data-action="startWindowGoPlan">순례 만들기부터 시작하기 →</, '순례 만들기 버튼');
for (const item of ['1. 순례 만들기', '2. 말씀의 길 걷기', '3. 순례 일기']) {
  assert.ok(modalHtml.includes(item), '창에 시작하기 항목: ' + item);
  assert.ok(guideSrc.includes(item), '안내 화면 시작하기 항목 유지: ' + item);
}
assert.match(css, /\.start-window-box\{/, '시작하기 창 CSS');
assert.match(css, /#startWindow\{align-items:flex-end/, '모바일 하단 카드 CSS');

// ---------- 가짜 브라우저 환경 ----------
function makeEl(id) {
  const classes = new Set(id === 'startWindow' ? ['modal', 'hidden'] : []);
  return {
    id,
    attrs: {},
    classList: {
      contains: (c) => classes.has(c),
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
    },
    setAttribute(k, v) { this.attrs[k] = v; },
    focus() { this.focused = true; },
    querySelectorAll() { return this.buttons || []; },
  };
}
function todayKey() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}
function makeEnv({ state = 'noPlan', hiddenDate = null, homeHidden = false } = {}) {
  const els = {
    startWindow: makeEl('startWindow'),
    startWindowCloseBtn: makeEl('startWindowCloseBtn'),
    home: makeEl('home'),
  };
  if (homeHidden) els.home.classList.add('hidden');
  els.startWindow.buttons = [els.startWindowCloseBtn];
  const storage = {};
  if (hiddenDate) storage.startWindowHiddenDate_v1 = hiddenDate;
  const listeners = {};
  const views = [];
  const document = {
    activeElement: { focus() { this.refocused = true; } },
    addEventListener(type, fn) { listeners[type] = fn; },
    removeEventListener(type, fn) { if (listeners[type] === fn) delete listeners[type]; },
  };
  const window = { openGuideDestination: (key) => views.push(key) };
  const ctx = {
    console,
    document,
    window,
    $: (id) => els[id] || null,
    store: {
      getItem: (k) => (k in storage ? storage[k] : null),
      setItem: (k, v) => { storage[k] = String(v); },
    },
    homeHeroState: () => ({ state }),
    view: (id) => views.push(id),
  };
  vm.createContext(ctx);
  vm.runInContext(src, ctx);
  return { ctx, els, storage, listeners, views, document };
}

// 날짜 키는 기기 로컬 날짜, 자리수 맞춤
{
  const { ctx } = makeEnv();
  assert.equal(ctx.startWindowTodayKey(new Date(2026, 0, 5)), '2026-01-05');
  assert.equal(ctx.startWindowTodayKey(new Date(2026, 11, 31)), '2026-12-31');
  // 표시 조건 행렬
  assert.equal(ctx.shouldShowStartWindow('noPlan', null, '2026-12-10', false), true);
  assert.equal(ctx.shouldShowStartWindow('continue', null, '2026-12-10', false), false, '계획 있으면 안 뜸');
  assert.equal(ctx.shouldShowStartWindow('backlog', null, '2026-12-10', false), false);
  assert.equal(ctx.shouldShowStartWindow('done', null, '2026-12-10', false), false);
  assert.equal(ctx.shouldShowStartWindow('noPlan', '2026-12-10', '2026-12-10', false), false, '오늘 숨김');
  assert.equal(ctx.shouldShowStartWindow('noPlan', '2026-12-09', '2026-12-10', false), true, '어제 숨김은 오늘 다시 뜸');
  assert.equal(ctx.shouldShowStartWindow('noPlan', null, '2026-12-10', true), false, '이번 접속에서 닫음');
}

// 계획 없음: 뜨고, X(Esc)로 닫으면 이번 접속에서는 다시 안 뜬다
{
  const env = makeEnv();
  env.ctx.maybeShowStartWindow();
  assert.equal(env.els.startWindow.classList.contains('hidden'), false, '계획 없으면 창이 뜬다');
  assert.equal(env.els.startWindow.attrs['aria-hidden'], 'false');
  assert.equal(env.els.startWindowCloseBtn.focused, true, '열리면 닫기 버튼으로 포커스');
  assert.equal(typeof env.listeners.keydown, 'function', 'Esc 핸들러 등록');
  env.listeners.keydown({ key: 'Escape', preventDefault() {} });
  assert.equal(env.els.startWindow.classList.contains('hidden'), true, 'Esc로 닫힘');
  assert.equal(env.document.activeElement.refocused, true, '닫으면 원래 자리로 포커스 복귀');
  env.ctx.maybeShowStartWindow();
  assert.equal(env.els.startWindow.classList.contains('hidden'), true, 'X 닫기는 이번 접속에서 다시 안 뜸');
  assert.equal(env.storage.startWindowHiddenDate_v1, undefined, 'X는 날짜를 저장하지 않는다');
}

// 계획 있음 / 오늘 숨김 / 홈이 아닌 화면: 안 뜬다
for (const opts of [{ state: 'continue' }, { hiddenDate: todayKey() }, { homeHidden: true }]) {
  const env = makeEnv(opts);
  env.ctx.maybeShowStartWindow();
  assert.equal(env.els.startWindow.classList.contains('hidden'), true, '안 뜨는 조건: ' + JSON.stringify(opts));
}
// 어제 숨겼으면 오늘 다시 뜬다
{
  const env = makeEnv({ hiddenDate: '2000-01-01' });
  env.ctx.maybeShowStartWindow();
  assert.equal(env.els.startWindow.classList.contains('hidden'), false, '지난 날짜 숨김은 다시 뜸');
}

// 오늘 하루 보지 않기: 오늘 날짜 저장 + 닫힘
{
  const env = makeEnv();
  env.ctx.maybeShowStartWindow();
  env.ctx.hideStartWindowToday();
  assert.equal(env.storage.startWindowHiddenDate_v1, todayKey(), '기기 날짜 저장');
  assert.equal(env.els.startWindow.classList.contains('hidden'), true, '닫힘');
}

// 순례 만들기 버튼: 닫고 순례 만들기로 이동
{
  const env = makeEnv();
  env.ctx.maybeShowStartWindow();
  env.ctx.startWindowGoPlan();
  assert.equal(env.els.startWindow.classList.contains('hidden'), true, '이동 전 닫힘');
  assert.deepEqual(env.views, ['plan'], '순례 만들기로 이동');
}

console.log('start-window tests: OK (계획 없을 때만·X 이번 접속·오늘 하루 숨김·Esc·포커스)');
