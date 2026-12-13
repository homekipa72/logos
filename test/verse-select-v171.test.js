'use strict';
/**
 * v171 구절 선택·폰 글자체 선택.
 * 1. 폰(760px 이하)에서는 글자체 선택을 없앤다. 웹에서는 그대로 둔다.
 *    글자 크기·줄 간격은 폰에서도 조절할 수 있다.
 * 2. 구절 선택 버튼을 장 제목 옆에서 하단 장 이동 막대로 옮긴다.
 * 3. 구절 선택 설명(#selectHint)은 스크롤해도 화면 위쪽에 고정된다.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const html = read('index.html');
const css = require('./css-all').readCss();
const sw = read('sw.js');

const readSection = html.slice(html.indexOf('<section id="read"'),
  html.indexOf('</section>', html.indexOf('<section id="read"')));
const navFloat = readSection.slice(readSection.indexOf('id="readNavFloat"'),
  readSection.indexOf('</div>', readSection.indexOf('id="readNavFloat"')));
const headingRow = readSection.slice(readSection.indexOf('id="chapterHeading"'),
  readSection.indexOf('</div>', readSection.indexOf('id="chapterHeading"')));

/* ---------- 2. 구절 선택 버튼 이동 ---------- */
assert.ok(!headingRow.includes('toggleVerseSelect'), '장 제목 옆에는 구절 선택 버튼이 없다 (v171)');
assert.ok(headingRow.includes('id="chapterHeading"'), '장 제목은 그대로 있다');
assert.ok(navFloat.includes('id="btnVerseSelect"'), '하단 막대에 구절 선택 버튼이 있다');
assert.ok(navFloat.includes('data-action="toggleVerseSelect"'), '하단 막대 구절 선택 버튼이 선택 모드를 연다');
assert.ok(navFloat.includes('>구절 선택</button>'), '하단 막대 구절 선택 문구');
assert.ok(navFloat.indexOf('id="btnNextCh"') < navFloat.indexOf('id="btnVerseSelect"'),
  '순서: 이전 장 · 이 장 완료 · 다음 장 · 구절 선택');
assert.ok(navFloat.includes('id="btnPrevCh"') && navFloat.includes('id="btnMarkCh"') && navFloat.includes('id="btnNextCh"'),
  '장 이동 버튼 세 개는 그대로 있다');
assert.ok(!html.includes('id="btnClosePlanCard"'), '카드 안 닫기 버튼은 계속 없다 (v170)');

/* ---------- 3. 구절 선택 설명 고정 ---------- */
assert.ok(readSection.includes('id="selectHint"'), '구절 선택 설명이 있다');
assert.match(css, /#selectHint\{position:sticky;top:0;z-index:6\}/, '설명은 화면 위쪽에 고정된다');

/* ---------- 1. 폰 글자체 선택 삭제, 웹 유지 ---------- */
assert.ok(html.includes('class="reading-font-label"'), '환경 설정 글꼴 라벨에 식별 class가 있다');
assert.ok(html.includes('id="readingFontSerifBtn"'), '명조 버튼은 DOM에 그대로 있다 (웹에서 쓴다)');
assert.ok(html.includes('id="readingFontSansBtn"'), '고딕 버튼은 DOM에 그대로 있다 (웹에서 쓴다)');
const mobileBlock = css.slice(css.indexOf('@media(max-width:760px){', css.indexOf('#selectHint')));
assert.ok(mobileBlock.includes('#readingFontSerifBtn, #readingFontSansBtn, .read-typebar .typebar-sep{display:none}'),
  '폰에서는 명조·고딕 버튼과 구분선이 안 보인다');
assert.ok(mobileBlock.includes('#settingsReading .reading-font-label{display:none}'),
  '폰에서는 환경 설정 글꼴 선택이 안 보인다');
assert.ok(!css.includes('@media(min-width:761px){ #readingFontSerifBtn'),
  '웹에서는 글자체 선택을 숨기지 않는다');

assert.ok(sw.includes("CACHE_VERSION = 'v184-program40-vault-progress'"), '캐시 버전 v171');

console.log('verse-select-v171 tests: OK (구절 선택 이동·설명 고정·폰 글자체 선택 삭제)');
