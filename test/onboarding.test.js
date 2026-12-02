'use strict';
// 환영 안내(명세 §4.3·§7·§9) 단위 테스트: 최초 1회 표시, 동작별 이동, ESC·Tab·포커스 복귀, 저장소 차단.
// app.js의 온보딩 구간과 실제 storage.js 래퍼를 가짜 DOM 위에서 실행합니다.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const appSrc = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');
const storageSrc = fs.readFileSync(path.join(root, 'js/storage.js'), 'utf8');
const start = appSrc.indexOf("const ONBOARD_HIDE_KEY");
const end = appSrc.indexOf('/** data-pct');
assert.ok(start > 0 && end > start, 'onboarding block located in app.js');
const block = appSrc.slice(start, end);

function createEnv({ storageBroken = false, preset = {} } = {}) {
  const data = { ...preset };
  const localStorage = storageBroken
    ? { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }, removeItem() { throw new Error('blocked'); } }
    : { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = String(v); }, removeItem: (k) => { delete data[k]; } };

  const listeners = [];
  const document = {
    activeElement: null, body: {},
    documentElement: { setAttribute() {}, classList: { add() {}, remove() {}, toggle() {} }, style: {} },
    addEventListener(type, fn) { if (type === 'keydown') listeners.push(fn); },
    removeEventListener(type, fn) { const i = listeners.indexOf(fn); if (i >= 0) listeners.splice(i, 1); },
    contains: (el) => !!el && !el.detached,
    getElementById: (id) => (id === 'onboardModal' ? modal : null)
  };
  document.activeElement = document.body;
  const makeButton = (name) => ({ name, detached: false, focus() { document.activeElement = this; }, getClientRects: () => [1] });
  const buttons = [makeButton('start'), makeButton('guide'), makeButton('later')];
  const classes = new Set(['hidden']);
  const modal = {
    classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c), contains: (c) => classes.has(c) },
    querySelectorAll: () => buttons,
    contains: (el) => buttons.includes(el)
  };
  const views = [];
  const ctx = vm.createContext({
    window: { localStorage, matchMedia: () => ({ matches: false }) }, document,
    setTimeout: () => 1, clearTimeout() {}, Date, Number, Array, Math, Proxy, Object, String, JSON,
    $: (id) => document.getElementById(id), view: (id) => views.push(id)
  });
  vm.runInContext(storageSrc, ctx, { filename: 'storage.js' });
  vm.runInContext(block, ctx, { filename: 'app.js#onboarding' });
  const press = (key, extra = {}) => {
    const event = { key, shiftKey: false, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, ...extra };
    listeners.slice().forEach((fn) => fn(event));
    return event;
  };
  return {
    ctx, data, views, buttons, press, document, listeners,
    visible: () => !classes.has('hidden'),
    run: (code) => vm.runInContext(code, ctx),
    stored: () => vm.runInContext("store.getItem('logos.guide.welcomeDismissed.v1')", ctx)
  };
}

// 1) 저장값이 없는 첫 방문: 한 번 표시되고 첫 버튼으로 포커스가 이동한다
{
  const env = createEnv();
  env.run('maybeShowOnboard()');
  assert.equal(env.visible(), true, 'welcome shown on first run');
  assert.equal(env.document.activeElement, env.buttons[0], 'focus moves into dialog');
  assert.equal(env.listeners.length, 1, 'keydown handler installed');
}

// 2) 저장된 확인값이 true면 자동 표시하지 않는다
{
  const env = createEnv({ preset: { 'logos.guide.welcomeDismissed.v1': 'true' } });
  env.run('maybeShowOnboard()');
  assert.equal(env.visible(), false, 'no auto-show after dismissal');
}

// 3) 다음에 보기: 저장·닫힘, 이동 없음, 포커스는 원래 요소로 복귀
{
  const env = createEnv();
  const trigger = { focus() { env.document.activeElement = this; }, detached: false };
  env.document.activeElement = trigger;
  env.run('maybeShowOnboard()');
  env.run("finishOnboard('home')");
  assert.equal(env.visible(), false);
  assert.equal(env.stored(), 'true');
  assert.deepEqual(env.views, [], 'later does not navigate');
  assert.equal(env.document.activeElement, trigger, 'focus returns to the opener');
  assert.equal(env.listeners.length, 0, 'keydown handler removed');
}

// 4) Logos 시작하기 / 사용방법 전체 보기: 저장 후 정확히 한 번 해당 화면으로 이동
for (const target of ['plan', 'guide']) {
  const env = createEnv();
  const trigger = { focus() { env.document.activeElement = this; }, detached: false };
  env.document.activeElement = trigger;
  env.run('maybeShowOnboard()');
  env.run(`finishOnboard('${target}')`);
  assert.deepEqual(env.views, [target], `${target} navigates once`);
  assert.equal(env.stored(), 'true');
  assert.notEqual(env.document.activeElement, trigger, 'focus is not pulled back when navigating away');
}

// 5) ESC: 확인 상태를 저장하고 닫으며 이동하지 않는다
{
  const env = createEnv();
  env.run('maybeShowOnboard()');
  const event = env.press('Escape');
  assert.equal(event.defaultPrevented, true);
  assert.equal(env.visible(), false);
  assert.equal(env.stored(), 'true', 'ESC dismissal is persisted');
  assert.deepEqual(env.views, []);
}

// 6) Tab / Shift+Tab: 대화상자 안에서 순환
{
  const env = createEnv();
  env.run('maybeShowOnboard()');
  env.buttons[2].focus();
  const forward = env.press('Tab');
  assert.equal(forward.defaultPrevented, true);
  assert.equal(env.document.activeElement, env.buttons[0], 'Tab wraps last → first');
  const backward = env.press('Tab', { shiftKey: true });
  assert.equal(backward.defaultPrevented, true);
  assert.equal(env.document.activeElement, env.buttons[2], 'Shift+Tab wraps first → last');
  env.buttons[1].focus();
  assert.equal(env.press('Tab').defaultPrevented, false, 'Tab inside the dialog is left alone');
  env.document.activeElement = env.document.body; // 포커스가 밖으로 나간 경우 되돌린다
  env.press('Tab');
  assert.equal(env.document.activeElement, env.buttons[0], 'focus outside the dialog is pulled back in');
}

// 7) 수동 다시 보기: 저장값을 지우지 않고 대화상자를 연다
{
  const env = createEnv({ preset: { 'logos.guide.welcomeDismissed.v1': 'true' } });
  env.run('openOnboardModal()');
  assert.equal(env.visible(), true, 'manual reopen works');
  assert.equal(env.stored(), 'true', 'reopen keeps the stored flag');
  env.run("finishOnboard('home')");
  env.run('maybeShowOnboard()');
  assert.equal(env.visible(), false);
}

// 8) 저장소 차단·예외: 오류 없이 표시되고 이번 세션에서는 다시 자동 표시되지 않는다
{
  const env = createEnv({ storageBroken: true });
  env.run('maybeShowOnboard()');
  assert.equal(env.visible(), true, 'welcome still shows when storage is blocked');
  env.run("finishOnboard('home')");
  assert.equal(env.visible(), false);
  env.run('maybeShowOnboard()');
  assert.equal(env.visible(), false, 'no auto-repeat within the session');
}

console.log('onboarding tests: OK (first run, dismissed, later/start/guide, ESC, Tab trap, focus return, reopen, blocked storage)');
