/* settings-ui.js — 환경 설정 UI와 사용자 설정 적용 */
'use strict';
const settingsDomain = window.LogosSettingsDomain;

function systemPrefersDark() {
  try { return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches); }
  catch (e) { return false; }
}

function applyTheme(pref) {
  const requested = pref == null ? (store.themePref || settingsDomain.DEFAULT_THEME) : pref;
  const mode = settingsDomain.normalizeTheme(requested);
  if (pref != null) store.themePref = mode;
  const resolved = settingsDomain.resolveTheme(mode, systemPrefersDark());

  if (mode === 'system') document.documentElement.removeAttribute('data-theme');
  document.documentElement.setAttribute('data-theme', resolved);

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', resolved === 'dark' ? '#0f141b' : '#172b43');
  const select = $('themePrefSelect');
  if (select) select.value = mode;
}

function toggleTheme() {
  const current = settingsDomain.normalizeTheme(store.themePref || settingsDomain.DEFAULT_THEME);
  const order = settingsDomain.THEMES;
  applyTheme(order[(order.indexOf(current) + 1) % order.length]);
  try {
    const labels = { light: '라이트 모드', dark: '다크 모드', system: '시스템 테마' };
    toast(labels[store.themePref || settingsDomain.DEFAULT_THEME] || '테마 변경');
  } catch (e) {}
}

function setThemePref(mode) {
  applyTheme(settingsDomain.normalizeTheme(mode));
}

function applyTextStyle() {
  const values = settingsDomain.normalizeReadingSettings({
    fontFamily: ($('fontFamily') && $('fontFamily').value) || store.fontFamily,
    fontSize: ($('fontSize') && $('fontSize').value) || store.fontSize,
    lineHeight: ($('lineHeight') && $('lineHeight').value) || store.lineHeight
  });
  const familySelect = $('fontFamily');
  const sizeSelect = $('fontSize');
  const lineSelect = $('lineHeight');
  if (familySelect) familySelect.value = values.fontFamily;
  if (sizeSelect) sizeSelect.value = values.fontSize;
  if (lineSelect) lineSelect.value = values.lineHeight;

  const text = $('bibleText');
  if (text) {
    text.style.fontFamily = values.fontFamily;
    text.style.fontSize = values.fontSize + 'px';
    text.style.lineHeight = values.lineHeight;
  }
  if (familySelect) store.fontFamily = values.fontFamily;
  if (sizeSelect) store.fontSize = values.fontSize;
  if (lineSelect) store.lineHeight = values.lineHeight;

  const toolbar = $('readTypeBar');
  if (toolbar) toolbar.setAttribute('data-font', values.fontSize + 'px');
}

function initSettingsControls() {
  const values = settingsDomain.normalizeReadingSettings({
    fontFamily: store.fontFamily || settingsDomain.DEFAULT_READING_SETTINGS.fontFamily,
    fontSize: store.fontSize || settingsDomain.DEFAULT_READING_SETTINGS.fontSize,
    lineHeight: store.lineHeight || settingsDomain.DEFAULT_READING_SETTINGS.lineHeight
  });
  const familySelect = $('fontFamily');
  const sizeSelect = $('fontSize');
  const lineSelect = $('lineHeight');
  if (familySelect) familySelect.value = values.fontFamily;
  if (sizeSelect) sizeSelect.value = values.fontSize;
  if (lineSelect) lineSelect.value = values.lineHeight;
  const hideNotes = $('hideNotes');
  if (hideNotes) hideNotes.checked = store.hideNotes === '1';
  if (typeof syncSettingsIdentity === 'function') syncSettingsIdentity();
  applyTextStyle();
}

function nudgeFont(direction) {
  const select = $('fontSize');
  if (!select) return;
  const options = settingsDomain.FONT_SIZES.map(Number);
  let index = options.indexOf(Number(select.value));
  if (index < 0) index = options.indexOf(18);
  index = Math.max(0, Math.min(options.length - 1, index + Number(direction || 0)));
  select.value = String(options[index]);
  applyTextStyle();
  if (typeof toast === 'function') toast('글자 ' + options[index] + 'px');
}

function cycleLineHeight() {
  const select = $('lineHeight');
  if (!select) return;
  const options = settingsDomain.LINE_HEIGHTS;
  let index = options.indexOf(select.value);
  index = (index + 1) % options.length;
  select.value = options[index];
  applyTextStyle();
  if (typeof toast === 'function') toast('줄 간격: ' + (select.selectedOptions[0] && select.selectedOptions[0].textContent || options[index]));
}

function toggleNotes() {
  const checkbox = $('hideNotes');
  store.hideNotes = checkbox && checkbox.checked ? '1' : '0';
  renderChapter();
}
