'use strict';

const assert = require('node:assert/strict');
const settings = require('../js/settings-domain.js');

assert.equal(settings.normalizeTheme('dark'), 'dark');
assert.equal(settings.normalizeTheme('system'), 'system');
assert.equal(settings.normalizeTheme('invalid'), 'light');
assert.equal(settings.normalizeTheme(null), 'light');
assert.equal(settings.resolveTheme('system', true), 'dark');
assert.equal(settings.resolveTheme('system', false), 'light');
assert.equal(settings.resolveTheme('dark', false), 'dark');

assert.deepEqual(settings.normalizeReadingSettings({}), {
  fontFamily: "'Noto Serif KR',serif",
  fontSize: '22',
  lineHeight: '2.05'
});
assert.deepEqual(settings.normalizeReadingSettings({
  fontFamily: "'Noto Sans KR',sans-serif",
  fontSize: '22',
  lineHeight: '2.4'
}), {
  fontFamily: "'Noto Sans KR',sans-serif",
  fontSize: '22',
  lineHeight: '2.4'
});
assert.deepEqual(settings.normalizeReadingSettings({
  fontFamily: 'url(javascript:alert(1))',
  fontSize: '999',
  lineHeight: '0'
}), {
  fontFamily: "'Noto Serif KR',serif",
  fontSize: '22',
  lineHeight: '2.05'
});
assert.equal(settings.DEFAULT_READING_SETTINGS.fontSize, '22');
assert.equal(settings.normalizeReadingSettings({ fontSize: '18' }).fontSize, '18', '기존 저장값 유지');
assert.equal(settings.normalizeReadingSettings({ fontSize: '36' }).fontSize, '36');
assert.equal(settings.normalizeReadingSettings({ fontSize: '40' }).fontSize, '40');
assert.equal(settings.FONT_SIZES.length, 11);
assert.equal(settings.LINE_HEIGHTS.length, 4);

console.log('settings domain tests: OK (defaults, allowlists, normalization, system theme)');
