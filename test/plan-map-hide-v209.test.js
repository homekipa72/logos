'use strict';
/** v209: 순례 계획·통독 계획을 펼치면 웹 순례 지도 요약을 숨긴다.
 * 본문을 읽을 때 오른쪽 지도 요약(v208)은 그대로 유지한다. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

assert.match(read('sw.js'), /CACHE_VERSION = 'v211-unused-safe-cleanup'/, 'CACHE_VERSION v209');
assert.ok(read('VSCODE.md').includes('v211-unused-safe-cleanup'), 'VSCODE 버전');

// 계획 펼침 숨김 목록에 readMapSummary 포함 (말씀의 길·연대순 통독 공용 읽기 화면)
const nav = read('js/navigation.js');
assert.ok(
  nav.includes("['readTypeBar','readBodyCard','readNavFloat','readBodyNote','readBodySource','readMapSummary']"),
  '계획 펼침 때 지도 요약도 숨김'
);
assert.ok(nav.includes("el.classList.toggle('hidden', planExpanded)"), '펼침 상태에 따라 숨김 전환');

// 본문 읽을 때 지도 요약은 유지
assert.ok(read('index.html').includes('id="readMapSummary"'), '지도 요약 자리 유지');
assert.ok(read('js/stats.js').includes('function renderReadMapSummary()'), '지도 요약 렌더 유지');
assert.ok(nav.includes('renderReadMapSummary()'), '읽기 진입 때 지도 요약 갱신 유지');
assert.ok(read('css/read.css').includes('.read-map-summary{display:block'), '넓은 화면 표시 유지');
