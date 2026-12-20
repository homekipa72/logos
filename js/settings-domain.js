'use strict';

(function attachLogosSettingsDomain(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.LogosSettingsDomain = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function createSettingsDomain() {
  const DEFAULT_THEME = 'light';
  const DEFAULT_READING_SETTINGS = Object.freeze({
    fontFamily: "'Noto Serif KR',serif",
    fontSize: '22',
    lineHeight: '2.05'
  });
  const THEMES = Object.freeze(['light', 'dark', 'system']);
  const FONT_FAMILIES = Object.freeze([
    "'Noto Serif KR',serif",
    "'Noto Sans KR',sans-serif",
    'serif',
    'sans-serif'
  ]);
  const FONT_SIZES = Object.freeze(['14', '16', '18', '20', '22', '24', '26', '28', '32', '36', '40']);
  const LINE_HEIGHTS = Object.freeze(['1.6', '2.05', '2.4', '2.8']);

  function normalizeTheme(value) {
    return THEMES.includes(value) ? value : DEFAULT_THEME;
  }

  function normalizeReadingSettings(values) {
    const input = values || {};
    const fontFamily = String(input.fontFamily || '');
    const fontSize = String(input.fontSize || '');
    const lineHeight = String(input.lineHeight || '');
    return {
      fontFamily: FONT_FAMILIES.includes(fontFamily) ? fontFamily : DEFAULT_READING_SETTINGS.fontFamily,
      fontSize: FONT_SIZES.includes(fontSize) ? fontSize : DEFAULT_READING_SETTINGS.fontSize,
      lineHeight: LINE_HEIGHTS.includes(lineHeight) ? lineHeight : DEFAULT_READING_SETTINGS.lineHeight
    };
  }

  function resolveTheme(theme, prefersDark) {
    const mode = normalizeTheme(theme);
    return mode === 'system' ? (prefersDark ? 'dark' : 'light') : mode;
  }

  return {
    DEFAULT_THEME,
    DEFAULT_READING_SETTINGS,
    THEMES,
    FONT_FAMILIES,
    FONT_SIZES,
    LINE_HEIGHTS,
    normalizeTheme,
    normalizeReadingSettings,
    resolveTheme
  };
});
