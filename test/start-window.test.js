'use strict';
/** v196: 시작 창은 메인 안내로 대체됐다. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const home = fs.readFileSync(path.join(root, 'js/home.js'), 'utf8');
const library = fs.readFileSync(path.join(root, 'js/logos-home.js'), 'utf8');
const guide = fs.readFileSync(path.join(root, 'js/guide.js'), 'utf8');

assert.ok(!html.includes('id="startWindow"'), '시작 창 모달이 없다');
assert.ok(!home.includes('maybeShowStartWindow'), '메인에서 시작 창을 띄우지 않는다');
assert.ok(library.includes('통독 프로그램은 한 번에 하나만 진행합니다'), '메인 안내가 있다');
assert.ok(library.includes('library-select-books'), '처음에는 프로그램 선택 책장을 보여준다');
for (const item of ['1. 순례 만들기', '2. 말씀의 길 걷기']) {
  assert.ok(guide.includes(item), '안내 화면 시작 항목 유지: ' + item);
}
console.log('start-window tests: OK (v196 메인 안내로 대체)');
