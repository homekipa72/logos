'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const html = read('index.html');
const storage = read('js/storage.js');
const settingsUi = read('js/settings-ui.js');
const reader = read('js/reader.js');
const app = read('js/app.js');
const serviceWorker = read('sw.js');
const server = read('server.js');
const packageJson = JSON.parse(read('package.json'));

const scripts = [...html.matchAll(/<script src="([^"]+)" defer><\/script>/g)].map(match => match[1]);
const positions = [
  '/js/storage.js',
  '/js/settings-domain.js',
  '/js/settings-ui.js',
  '/js/reader.js',
  '/js/calendar.js',
  '/js/app.js'
].map(source => scripts.indexOf(source));
assert.ok(positions.every(index => index >= 0), 'all settings dependencies are loaded');
assert.deepEqual(positions, [...positions].sort((a, b) => a - b), 'settings scripts load after storage and before callers');

for (const id of ['settings', 'themePrefSelect', 'fontSize', 'fontFamily', 'lineHeight', 'hideNotes']) {
  assert.ok(html.includes(`id="${id}"`), `settings UI keeps #${id}`);
}
for (const key of ['themePref', 'fontFamily', 'fontSize', 'lineHeight', 'hideNotes']) {
  assert.ok(settingsUi.includes(`store.${key}`), `settings UI preserves store.${key}`);
}
assert.ok(storage.includes('const store='), 'storage module continues to own the store wrapper');
assert.ok(!storage.includes('function applyTheme'), 'storage no longer owns theme UI behavior');
assert.ok(settingsUi.includes('function applyTheme'), 'settings UI owns theme behavior');
assert.ok(settingsUi.includes('function applyTextStyle'), 'settings UI owns reading style behavior');
assert.ok(settingsUi.includes('function toggleNotes'), 'settings UI owns the footnote preference control');
assert.ok(reader.includes('fmtVerse(t)'), 'reader continues to render Catholic Bible verse footnote markers');
assert.ok(reader.includes('applyTextStyle()'), 'reader delegates typography to the settings UI module');
assert.ok(!reader.includes('function applyTextStyle'), 'reader no longer owns settings application');
assert.ok(app.includes('initSettingsControls();'), 'app initializes settings through the settings module');
assert.ok(!app.includes("$('hideNotes').checked=store.hideNotes"), 'footnote preference initialization is not duplicated');

for (const file of ['/js/settings-domain.js', '/js/settings-ui.js', '/js/notes-domain.js']) {
  assert.ok(serviceWorker.includes(`'${file}'`), `${file} is included in the offline shell`);
  assert.ok(server.includes(`'${file}', ['${file.slice(1)}'`), `${file} is served by the local development server`);
}
assert.match(serviceWorker, /const CACHE_VERSION = 'v\d+[\w-]*'/);
assert.ok(serviceWorker.includes("'/js/bible-content.js'"), 'bible-content.js remains in offline shell');
assert.ok(read('scripts/run-tests.js').includes('test/settings-domain.test.js'), 'npm test 실행기 목록에 설정 도메인 테스트를 연결한다');
assert.ok(read('scripts/run-tests.js').includes('test/settings-workflow.test.js'), 'npm test 실행기 목록에 설정 워크플로 테스트를 연결한다');

console.log('settings workflow tests: OK (contracts, ownership, load order, offline cache, npm test wiring)');
