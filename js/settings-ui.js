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
  // 말씀의 길 2단계: 오늘의 말씀 보기 본문도 읽기 화면(C)과 같은 글꼴 설정을 쓴다.
  try {
    document.querySelectorAll('#missaReadings .textpage').forEach(function(el){
      el.style.fontFamily = values.fontFamily;
      el.style.fontSize = values.fontSize + 'px';
      el.style.lineHeight = values.lineHeight;
    });
  } catch (e) {}
  syncReadingFontButtons(values.fontFamily);
  /* v172: 큰 글씨 설정 — 읽기 글자 크기를 메뉴·설명·버튼에도 단계별로 반영한다.
   * body에 data-text-size와 --text-delta를 두면 theme.css의 덮어쓰기 규칙이
   * .small·메뉴·버튼 글자를 같은 단계만큼 키운다. UI 기준 18px에서는
   * --text-delta가 0px이고 보통 기본 22px에서는 +4px이다. 작게(14px) 고르면
   * -2px까지만 줄이고, 크게(40px) 고르면 +6px까지만 키워 메뉴가 깨지지 않게 한다. */
  try {
    const uiDelta = Math.max(-2, Math.min(6, Number(values.fontSize) - 18));
    if (document.body) {
      document.body.dataset.textSize = values.fontSize;
      document.body.style.setProperty('--text-delta', uiDelta + 'px');
    }
  } catch (e) {}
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
  if (index < 0) index = options.indexOf(Number(settingsDomain.DEFAULT_READING_SETTINGS.fontSize));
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

/* 말씀의 길 2단계 읽기(C): 글꼴 바에서 명조·고딕을 바로 바꾼다 (설정 화면으로 가지 않는다).
 * 값은 기존 설정 키(fontFamily)와 같은 자리에 저장하므로 다음 장과 오늘의 말씀 보기에도 이어진다. */
function isSerifReadingFont(family) {
  const value = String(family || '');
  return /serif/i.test(value) && !/sans-serif/i.test(value);
}

function syncReadingFontButtons(family) {
  const current = family || store.fontFamily || settingsDomain.DEFAULT_READING_SETTINGS.fontFamily;
  const serif = isSerifReadingFont(current);
  const serifBtn = $('readingFontSerifBtn');
  const sansBtn = $('readingFontSansBtn');
  if (serifBtn) serifBtn.classList.toggle('on', serif);
  if (sansBtn) sansBtn.classList.toggle('on', !serif);
}

function setReadingFont(kind) {
  const select = $('fontFamily');
  if (select) select.value = kind === 'sans' ? "'Noto Sans KR',sans-serif" : "'Noto Serif KR',serif";
  applyTextStyle();
  if (typeof toast === 'function') toast(kind === 'sans' ? '글꼴 고딕체' : '글꼴 명조체');
}

function resetFontSize() {
  const select = $('fontSize');
  if (!select) return;
  select.value = settingsDomain.DEFAULT_READING_SETTINGS.fontSize;
  applyTextStyle();
  if (typeof toast === 'function') toast('글자 보통 크기 22px');
}

function toggleNotes() {
  const checkbox = $('hideNotes');
  store.hideNotes = checkbox && checkbox.checked ? '1' : '0';
  renderChapter();
}
