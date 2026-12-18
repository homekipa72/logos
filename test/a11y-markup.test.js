'use strict';
/**
 * 접근성·반응형 마크업 회귀 테스트 (브라우저 없이 소스를 검사합니다).
 * 라벨, 화면별 h1, main 초점 대상, 중복 메타, 유령 ID, 그리드 minmax를 지킵니다.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const css = require('./css-all').readCss();
const jsDir = path.join(root, 'js');
const jsFiles = fs.readdirSync(jsDir).filter((n) => n.endsWith('.js'));
const jsSrc = Object.fromEntries(jsFiles.map((n) => [n, read('js/' + n)]));

// --- 1) 모든 폼 컨트롤에 접근 가능한 이름 (index.html + JS가 만드는 HTML) ---
function unnamedControls(label, text) {
  const forIds = new Set([...text.matchAll(/<label[^>]*\sfor="([^"]+)"/g)].map((m) => m[1]));
  const bad = [];
  for (const m of text.matchAll(/<(input|select|textarea)\b([^>]*)>/g)) {
    const attrs = m[2];
    if (m[1] === 'input' && /type="(hidden|button|submit)"/.test(attrs)) continue;
    const id = (attrs.match(/\sid="([^"]+)"/) || [])[1];
    if (/aria-label(ledby)?=/.test(attrs) || (id && forIds.has(id))) continue;
    const before = text.slice(0, m.index);
    if (before.lastIndexOf('<label') > before.lastIndexOf('</label>')) continue; // 라벨이 감싸고 있음
    bad.push(`${label}: <${m[1]} ${attrs.trim().slice(0, 60)}>`);
  }
  return bad;
}
let unnamed = unnamedControls('index.html', html);
for (const [n, src] of Object.entries(jsSrc)) unnamed = unnamed.concat(unnamedControls('js/' + n, src));
assert.deepEqual(unnamed, [], '이름 없는 폼 컨트롤:\n' + unnamed.join('\n'));
assert.match(html, /<label for="sheetReflection">/, '말씀과 묵상 라벨이 textarea와 연결된다');
assert.match(html, /<label for="sheetResolution">/, '실천 다짐 라벨이 textarea와 연결된다');

// --- 2) 화면마다 h1 하나, main은 초점 대상 ---
assert.match(html, /<main id="main" tabindex="-1">/, '#main은 tabindex="-1" (건너뛰기 링크 대상)');
assert.doesNotMatch(html, /<div class="h1/, '화면 제목을 div.h1로 만들지 않는다');
for (const id of ['missa', 'home', 'plan', 'read', 'notes', 'badges', 'stats', 'guide', 'settings', 'admin']) {
  const start = html.indexOf(`<section id="${id}"`);
  assert.ok(start >= 0, `section #${id}`);
  const next = html.indexOf('<section id="', start + 10);
  const sec = html.slice(start, next < 0 ? html.length : next);
  const h1s = sec.match(/<h1\b[^>]*>/g) || [];
  assert.equal(h1s.length, 1, `#${id}에는 h1이 정확히 하나여야 합니다 (현재 ${h1s.length})`);
  assert.match(h1s[0], /tabindex="-1"/, `#${id} h1은 프로그램으로 초점을 받을 수 있어야 합니다`);
}
assert.match(css, /main:focus,h1\.h1:focus\{outline:none\}/, '프로그램 초점 대상의 윤곽선 처리');

// --- 3) view()가 전환 후 제목·초점을 처리 ---
const app = jsSrc['navigation.js'];
const viewBody = app.slice(app.indexOf('function view('), app.indexOf('function view(') + 3000);
assert.match(viewBody, /announceView\(id\)/, 'view()가 announceView를 호출한다');
assert.match(app, /function announceView\(id\)[\s\S]*?document\.title[\s\S]*?\.focus\(/, 'announceView는 document.title을 바꾸고 초점을 옮긴다');

// --- 4) 중복 메타 ---
const metaNames = [...html.matchAll(/<meta\s+name="([^"]+)"/g)].map((m) => m[1]);
const dupMeta = metaNames.filter((n, i) => metaNames.indexOf(n) !== i);
assert.deepEqual(dupMeta, [], '중복된 <meta name>: ' + dupMeta.join(', '));

// --- 5) 유령 ID: JS가 찾는 ID는 HTML 또는 JS가 만든 마크업에 있어야 한다 ---
const allJs = Object.values(jsSrc).join('\n');
const defined = new Set([
  ...[...html.matchAll(/\bid=\\?["']([\w-]+)/g)].map((m) => m[1]),
  ...[...allJs.matchAll(/\bid=\\?["']([\w-]+)/g)].map((m) => m[1]),
  ...[...allJs.matchAll(/\.id\s*=\s*['"]([\w-]+)['"]/g)].map((m) => m[1])
]);
const ghosts = new Set();
for (const m of allJs.matchAll(/(?:\$|getElementById)\(\s*['"]([\w-]+)['"]\s*\)/g)) if (!defined.has(m[1])) ghosts.add(m[1]);
assert.deepEqual([...ghosts], [], '존재하지 않는 요소 ID를 참조하는 코드: ' + [...ghosts].join(', '));

// --- 6) 복사 옵션(절 번호)이 UI와 코드에 모두 있다 ---
assert.match(html, /<input type="checkbox" id="copyNums" checked>/, '선택 바에 절 번호 체크박스');
assert.match(jsSrc['notes.js'], /\$\('copyNums'\)/, '복사 코드가 #copyNums를 읽는다');
assert.match(read('README.md'), /절 번호/, 'README에 절 번호 옵션 설명');

// --- 7) 그리드 트랙은 minmax(0,1fr) — 긴 내용이 열을 밀어 넘치지 않게 ---
const bare = [];
for (const m of css.matchAll(/grid-template-columns:\s*([^;}]+)/g)) {
  const v = m[1].replace(/minmax\([^)]*\)/g, '');
  if (/(?<![\w.])1fr/.test(v)) bare.push(m[0].trim());
}
assert.deepEqual(bare, [], 'minmax(0,1fr) 없이 1fr을 쓰는 그리드:\n' + bare.join('\n'));
assert.match(css, /\.chart-box canvas[^{]*\{max-width:100%\}/, '차트 canvas max-width');
assert.match(css, /select,input,textarea\{max-width:100%\}/, '폼 컨트롤 max-width');
assert.doesNotMatch(css, /\.missa-toolbar select\{[^}]*min-width:190px/, '매일미사 select 고정 최소폭 금지');

console.log('a11y-markup tests: OK (labels, h1 per screen, main focus, meta, ghost ids, copyNums, minmax grids)');
