'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const server = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
const reader = fs.readFileSync(path.join(root, 'js/reader.js'), 'utf8');
const content = fs.readFileSync(path.join(root, 'js/bible-content.js'), 'utf8');

assert.match(content, /function getChapter/);
assert.match(content, /logos-bible/);
assert.match(reader, /BibleContent\.getChapter/);
assert.doesNotMatch(reader, /indexedDB\.open\('logos-bible'/);

const extractIdx = html.indexOf('/js/extract-verses.js');
const contentIdx = html.indexOf('/js/bible-content.js');
const readerIdx = html.indexOf('/js/reader.js');
assert.ok(extractIdx > 0 && contentIdx > extractIdx, 'bible-content.js loads after extract-verses.js');
assert.ok(readerIdx > contentIdx, 'reader.js loads after bible-content.js');

assert.match(sw, /\/js\/bible-content\.js/);
assert.match(server, /\/js\/bible-content\.js/);

console.log('bible-reader-workflow tests: OK (script order, no IDB in reader, sw/server paths)');
