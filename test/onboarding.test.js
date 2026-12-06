'use strict';
// 환영 안내 단위 테스트: 접속 시 표시, 오늘 하루 닫기(자정까지), 동작별 이동,
// ESC·Tab·포커스 복귀, 저장소 차단. js/onboarding.js와 storage.js를 가짜 DOM에서 실행합니다.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const block = fs.readFileSync(path.join(root, 'js/onboarding.js'), 'utf8');
const storageSrc = fs.readFileSync(path.join(root, 'js/storage.js'), 'utf8');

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
  const buttons = [makeButton('today'), makeButton('start'), makeButton('guide'), makeButton('dismiss')];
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
  vm.runInContext(block, ctx, { filename: 'onboarding.js' });
  const press = (key, extra = {}) => {
    const event = { key, shiftKey: false, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, ...extra };
    listeners.slice().forEach((fn) => fn(event));
    return event;
  };
  return {
    ctx, data, views, buttons, press, document, listeners,
    visible: () => !classes.has('hidden'),
    run: (code) => vm.runInContext(code, ctx),
    hideUntil: () => vm.runInContext("Number(store.getItem('onboardHideUntil_v1')||0)", ctx)
  };
}

// 1) 저장값이 없으면 접속 시 표시되고 첫 버튼(오늘의 말씀)으로 포커스가 이동한다
{
  const env = createEnv();
  env.run('maybeShowOnboard()');
  assert.equal(env.visible(), true, 'welcome shown on every visit by default');
  assert.equal(env.document.activeElement, env.buttons[0], 'focus moves to the first action');
  assert.equal(env.listeners.length, 1, 'keydown handler installed');
}

// 2) 구버전의 영구 닫기 값이 남아 있어도 다시 표시하고 해당 키를 지운다
{
  const env = createEnv({ preset: { 'logos.guide.welcomeDismissed.v1': 'true' } });
  env.run('maybeShowOnboard()');
  assert.equal(env.visible(), true, 'legacy permanent dismissal no longer suppresses the welcome');
  assert.equal(env.data['logos.guide.welcomeDismissed.v1'], undefined, 'legacy key removed');
}

// 3) 오늘은 다시 보지 않기: 자정까지 숨김, 이동 없음, 포커스 복귀, 같은 날 재표시 없음
{
  const env = createEnv();
  const trigger = { focus() { env.document.activeElement = this; }, detached: false };
  env.document.activeElement = trigger;
  env.run('maybeShowOnboard()');
  const before = Date.now();
  env.run('dismissOnboardToday()');
  const until = env.hideUntil();
  const next = new Date(until);
  assert.equal(env.visible(), false);
  assert.deepEqual(env.views, [], 'dismiss does not navigate');
  assert.equal(env.document.activeElement, trigger, 'focus returns to the opener');
  assert.ok(until > before, 'hide-until is in the future');
  assert.equal(next.getHours(), 0, 'hide-until is local midnight');
  assert.equal(next.getMinutes(), 0);
  assert.equal(next.getSeconds(), 0);
  assert.equal(next.getDate(), new Date(before).getDate() + 1, 'hide-until is the next day');
  env.run('maybeShowOnboard()');
  assert.equal(env.visible(), false, 'no re-show before midnight');
}

// 4) 오늘의 말씀 / 말씀의 길 시작하기 / 사용방법 전체 보기: 이동만 하고 닫기 시각을 저장하지 않는다
for (const target of ['missa', 'plan', 'guide']) {
  const env = createEnv();
  env.run('maybeShowOnboard()');
  env.run(`finishOnboard('${target}')`);
  assert.deepEqual(env.views, [target], `${target} navigates once`);
  assert.equal(env.visible(), false, `${target} closes the dialog`);
  assert.equal(env.hideUntil(), 0, `${target} does not suppress later visits`);
}

// 5) ESC: 저장 없이 닫고 이동하지 않는다
{
  const env = createEnv();
  env.run('maybeShowOnboard()');
  const event = env.press('Escape');
  assert.equal(event.defaultPrevented, true);
  assert.equal(env.visible(), false);
  assert.equal(env.hideUntil(), 0, 'ESC does not hide the welcome for the day');
  assert.deepEqual(env.views, []);
}

// 6) Tab / Shift+Tab: 대화상자 안에서 순환
{
  const env = createEnv();
  env.run('maybeShowOnboard()');
  env.buttons[3].focus();
  const forward = env.press('Tab');
  assert.equal(forward.defaultPrevented, true);
  assert.equal(env.document.activeElement, env.buttons[0], 'Tab wraps last → first');
  const backward = env.press('Tab', { shiftKey: true });
  assert.equal(backward.defaultPrevented, true);
  assert.equal(env.document.activeElement, env.buttons[3], 'Shift+Tab wraps first → last');
  env.buttons[1].focus();
  assert.equal(env.press('Tab').defaultPrevented, false, 'Tab inside the dialog is left alone');
  env.document.activeElement = env.document.body;
  env.press('Tab');
  assert.equal(env.document.activeElement, env.buttons[0], 'focus outside the dialog is pulled back in');
}

// 7) 수동 다시 보기: 저장값과 무관하게 대화상자를 연다
{
  const env = createEnv({ preset: { 'onboardHideUntil_v1': String(Date.now() + 3600000) } });
  env.run('openOnboardModal()');
  assert.equal(env.visible(), true, 'manual reopen works even while hidden for the day');
}

// 8) 저장소 차단·예외: 오류 없이 표시되고 이번 세션의 닫기는 유지된다
{
  const env = createEnv({ storageBroken: true });
  env.run('maybeShowOnboard()');
  assert.equal(env.visible(), true, 'welcome still shows when storage is blocked');
  env.run('dismissOnboardToday()');
  assert.equal(env.visible(), false);
  env.run('maybeShowOnboard()');
  assert.equal(env.visible(), false, 'session memory keeps the daily dismissal');
}

// 9) 하단 '닫기'(closeOnboardModal): 닫기만 하고 자정 숨김을 저장하지 않는다.
//    X 닫기와 같은 동작이며, '오늘 하루 그만보기'와 달리 onboardHideUntil_v1을 건드리지 않는다.
{
  const env = createEnv();
  env.run('maybeShowOnboard()');
  assert.equal(env.visible(), true, 'footer close: modal is visible first');
  env.run('closeOnboardModal(true)');
  assert.equal(env.visible(), false, 'footer close hides the modal');
  assert.equal(env.hideUntil(), 0, 'footer close does not store a hide-until value');
  env.run('maybeShowOnboard()');
  assert.equal(env.visible(), true, 'footer close does not suppress the next visit');
  // 같은 세션에서 '오늘 하루 그만보기'는 자정까지 숨김을 저장한다 (기존 키 재사용).
  env.run('dismissOnboardToday()');
  assert.ok(env.hideUntil() > Date.now(), 'dismiss stores midnight in the same existing key');
}

console.log('onboarding tests: OK (every visit, legacy reset, daily dismissal, destinations, ESC, Tab trap, focus return, reopen, blocked storage, footer close)');
