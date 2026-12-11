'use strict';
/**
 * v175 폰 한 줄 헤더.
 * - 폰(760px 이하)에서만 이미지 카드를 없애고, 캘리그라피 워드마크 +
 *   영어 한 줄 + 동기화 버튼을 한 줄에 둔다. 글씨가 작아져도 높이를 우선한다.
 * - 헤더는 위·아래 여백 4px + 내용 24px = 약 32px이다 (기존 약 99px).
 * - 웹에서는 사이드바 브랜드 카드를 그대로 둔다.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const html = read('index.html');
const css = require('./css-all').readCss();
const sw = read('sw.js');

/* ---------- HTML: 한 줄 워드마크 ---------- */
assert.ok(html.includes('class="brand-oneline"'), '폰 한 줄 헤더 요소가 있다');
assert.ok(html.includes('<img class="brand-oneline-img" src="/icons/malssumgil-wordmark-thin.webp"'),
  '워드마크는 1px 가늘게 한 캘리그라피 이미지이다');
assert.ok(html.includes('alt="말씀의 길"'), '워드마크 대체 문구가 있다');
assert.ok(html.includes('<span class="brand-oneline-en">THE WAY OF THE WORD</span>'),
  '영어는 한 줄로 들어간다');
assert.ok(html.includes('class="brand-card"'), '웹 사이드바 브랜드 카드는 그대로 있다');
assert.ok(html.includes('<img class="brand-card-img" src="/icons/malssumgil-sidebar.webp"'),
  '웹 사이드바 이미지는 그대로이다');
assert.ok(html.includes('id="accountButton"'), '동기화 버튼은 그대로 있다');
/* 순서: 워드마크 → 영어 → 동기화 버튼이 한 줄(aside-top) 안에 있다 */
const top = html.slice(html.indexOf('<div class="aside-top">'), html.indexOf('</nav>'));
assert.ok(top.indexOf('brand-oneline') < top.indexOf('account-entry'),
  '순서: 워드마크·영어 다음에 동기화 버튼');

/* ---------- CSS: 웹 숨김, 폰 한 줄 ---------- */
assert.ok(css.includes('.brand-oneline{display:none}'), '웹에서는 한 줄 워드마크를 숨긴다');
assert.match(css, /\.brand-card\{display:none\}/, '폰에서는 이미지 카드를 없앤다');
assert.ok(css.includes('.brand-oneline{display:flex;flex:1;min-width:0;align-items:center;gap:6px;overflow:hidden}'),
  '폰에서는 워드마크·영어를 한 줄로 둔다');
assert.ok(css.includes('.brand-oneline-img{display:block;height:24px;width:auto;max-width:110px;flex:0 0 auto}'),
  '워드마크 높이는 24px이다');
assert.ok(css.includes('.brand-oneline-en{font-size:7px;letter-spacing:1px;color:var(--brand-sub);text-transform:uppercase;white-space:nowrap;'),
  '영어는 7px 한 줄이다');
assert.ok(css.includes('aside{\n    padding:4px 12px;'), '폰 헤더 여백은 위·아래 4px이다');
assert.ok(css.includes('.account-button{\n    width:auto;\n    max-width:100%;\n    min-height:24px;'),
  '폰 동기화 버튼 높이는 24px이다');

/* ---------- 자산·캐시 ---------- */
const imgPath = path.join(root, 'icons/malssumgil-wordmark-thin.webp');
assert.ok(fs.existsSync(imgPath), '워드마크 파일이 있다');
assert.ok(fs.statSync(imgPath).size > 0, '워드마크 파일이 비어 있지 않다');
assert.ok(sw.includes("CACHE_VERSION = 'v175-phone-header-oneline'"), '캐시 버전 v175');
assert.ok(sw.includes("'/icons/malssumgil-wordmark-thin.webp'"), '워드마크를 서비스 워커 캐시에 넣는다');

/* ---------- npm test 체인에 연결 ---------- */
assert.ok(read('scripts/run-tests.js').includes('test/phone-header-v175.test.js'),
  '신규 테스트를 npm test 실행기 목록에 연결한다');

console.log('phone-header-v175 tests: OK (폰 한 줄 헤더 약 32px·캘리그라피+영어 한 줄+동기화)');
