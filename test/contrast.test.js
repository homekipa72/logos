'use strict';
/**
 * 디자인 토큰 색 대비 회귀 테스트 (WCAG 2 AA, 본문 텍스트 4.5:1).
 * css/*.css(4차 분리, test/css-all.js로 원래 순서대로 합친 것)의 :root(라이트)와 html[data-theme="dark"] 토큰을 읽어, 실제로 함께 쓰이는 글자색·배경색 조합을 검사합니다.
 * 브라우저·axe 없이 npm test에서 돌아가므로, 토큰을 바꿨을 때 대비가 깨지면 바로 잡힙니다.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const css = require('./css-all').readCss();

function block(selector) {
  const start = css.indexOf(selector);
  assert.ok(start >= 0, 'CSS block not found: ' + selector);
  const open = css.indexOf('{', start);
  const close = css.indexOf('}', open);
  return css.slice(open + 1, close);
}
function tokens(body) {
  const out = {};
  for (const m of body.matchAll(/--([\w-]+)\s*:\s*(#[0-9a-fA-F]{3,6})\b/g)) out[m[1]] = m[2].toLowerCase();
  return out;
}
const light = tokens(block(':root{'));
// 다크 테마는 라이트 토큰 위에 덮어쓴다(덮어쓰지 않은 토큰은 라이트 값을 그대로 쓴다)
const dark = { ...light };
const darkStart = css.indexOf('html[data-theme="dark"]{\n  --navy');
assert.ok(darkStart >= 0, 'dark token block not found');
Object.assign(dark, tokens(css.slice(css.indexOf('{', darkStart) + 1, css.indexOf('}', darkStart))));

function lum(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(a, b) {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

const failures = [];
function check(theme, label, fg, bg, min = 4.5) {
  const r = ratio(fg, bg);
  if (r < min) failures.push(`${theme}: ${label} ${fg} on ${bg} = ${r.toFixed(2)} (< ${min})`);
}

const surfaces = ['bg', 'surface', 'card', 'soft', 'soft-2', 'alt-btn', 'notice-bg', 'sel-bg', 'today-bg', 'read-bg'];
for (const [theme, t] of [['light', light], ['dark', dark]]) {
  for (const fg of ['ink', 'navy', 'muted', 'gold-text']) {
    assert.ok(t[fg], `${theme}: --${fg} token missing`);
    for (const bg of surfaces) check(theme, `--${fg} on --${bg}`, t[fg], t[bg]);
  }
  for (const bg of ['bg', 'surface', 'card', 'notice-bg']) check(theme, `--danger on --${bg}`, t.danger, t[bg]);
  check(theme, '--ok-text on --ok-bg', t['ok-text'], t['ok-bg']);
  check(theme, '--on-gold on --gold (선택된 버튼)', t['on-gold'], t.gold);
}
// 사이드바(진한 배경) 위 라벨: 라이트는 --navy, 다크는 #0f141b
for (const [theme, t, asideBg] of [['light', light, light.navy], ['dark', dark, '#0f141b']]) {
  for (const fg of ['aside-text', 'brand', 'brand-sub']) check(theme, `사이드바 --${fg}`, t[fg], asideBg);
}
// 하단 내비 라벨(고정 색)
check('light', '하단 내비 라벨 #9aa3ad on --navy', '#9aa3ad', light.navy);
check('dark', '하단 내비 라벨 #9aa3ad on #0f141b', '#9aa3ad', '#0f141b');
// 다크 버튼 토큰
check('dark', '--btn-primary', dark['btn-primary-fg'], dark['btn-primary-bg']);
check('dark', '--btn-alt', dark['btn-alt-fg'], dark['btn-alt-bg']);
check('dark', '--btn-on', dark['btn-on-fg'], dark['btn-on-bg']);

// 12시대 글자색(.period-N): 라이트는 흰 카드·페이지 배경, 다크는 카드·페이지 배경 위
for (let i = 1; i <= 12; i++) {
  const lm = css.match(new RegExp('^\\.period-' + i + '\\{color:(#[0-9a-fA-F]{6})\\}', 'm'));
  const dm = css.match(new RegExp('html\\[data-theme="dark"\\] \\.period-' + i + '\\{color:(#[0-9a-fA-F]{6})\\}'));
  assert.ok(lm, `.period-${i} light color missing`);
  assert.ok(dm, `.period-${i} dark override missing`);
  check('light', `.period-${i}`, lm[1], '#ffffff');
  check('light', `.period-${i} on page`, lm[1], light.bg);
  check('dark', `.period-${i}`, dm[1], dark.card);
  check('dark', `.period-${i} on page`, dm[1], dark.bg);
}

// 예전 저대비 하드코딩 색이 돌아오지 않도록
assert.doesNotMatch(css, /\.fn\{[^}]*color:#9aa0a6/, '각주 번호에 저대비 회색을 쓰지 않는다');
assert.doesNotMatch(css, /\.alt\.on\{[^}]*color:#fff/, '금색 배경 위에 흰 글자를 쓰지 않는다');
assert.doesNotMatch(css, /\.typebar-btn\.on\{[^}]*color:#fff/, '글꼴 바 선택 버튼에 금색 배경 위 흰 글자를 쓰지 않는다 (A11Y-04)');
assert.doesNotMatch(css, /\.badge-card\.locked\{[^}]*opacity:/, '잠긴 증표 카드 전체를 흐리게 하지 않는다 (A11Y-04: 글자 대비가 깨진다)');
assert.doesNotMatch(css, /(?<![-\w])color:\s*var\(--gold\)/, '글자색에는 --gold 대신 --gold-text를 쓴다');

assert.deepEqual(failures, [], '\n' + failures.join('\n'));
console.log('contrast tests: OK (light/dark tokens, sidebar, bottom nav, 12 period colors)');
