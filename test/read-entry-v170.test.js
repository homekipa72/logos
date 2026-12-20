'use strict';
/**
 * v170 읽기 진입·계획 토글·상단 헤더 스크롤 숨김.
 * 1-1. 순례 계획 토글, 카드 안 닫기 삭제.
 * 1-2. 메뉴에서 걷기로 들어가면 오늘의 순례 분량부터 본문 우선으로 읽는다.
 *      계획이 없어도 view('read')는 직접 장 탐색이다.
 * 2.   폰 읽기 화면에서 아래로 스크롤하면 상단 헤더가 숨기고, 위로 올리면 보인다.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const html = read('index.html');
const nav = read('js/navigation.js');
const reader = read('js/reader.js');
const css = require('./css-all').readCss();
const sw = read('sw.js');

function extractFn(src, name) {
  const start = src.indexOf('function ' + name + '(');
  assert.ok(start >= 0, name + ' 함수를 찾을 수 있어야 한다');
  const next = src.indexOf('\nfunction ', start + 1);
  return src.slice(start, next === -1 ? undefined : next);
}
function loadFns(ctx, src, names) {
  vm.createContext(ctx);
  for (const name of names) vm.runInContext(extractFn(src, name), ctx);
  return ctx;
}
function mkEl() {
  const classes = new Set();
  return {
    textContent: '',
    classes,
    classList: {
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
      toggle: (c, f) => { if (f) classes.add(c); else classes.delete(c); },
      contains: (c) => classes.has(c),
    },
    setAttribute() {},
  };
}

/* ---------- 정적 구조 ---------- */
assert.ok(!html.includes('id="btnClosePlanCard"'), '카드 안 닫기 버튼 없음 (v170)');
assert.ok(!html.includes('id="btnChangeBook"'), 'v201: 읽기 화면 계획 버튼 줄 삭제');
assert.ok(read('js/logos-home.js').includes('plan-toggle-btn'), 'v201: 계획 메뉴는 상단 메뉴에 있다');
assert.ok(!nav.includes('btnClosePlanCard'), '닫기 버튼 리스너 없음 (v170)');
assert.ok(nav.includes('isPlanCardExpanded'), '펼침 상태 판정 함수');
assert.ok(nav.includes('updatePlanToggleLabel'), '토글 문구 갱신 함수');
assert.ok(nav.includes('b.textContent=label;'), 'v206: 라벨 고정');
assert.ok(nav.includes('function togglePlanCard('), 'v201: 메뉴 계획 토글');

/* ---------- 1-2. 메뉴 진입은 홈 대표 버튼과 같은 곳부터 ---------- */
assert.ok(nav.includes('enterReadFromMenu'), '메뉴 걷기 진입은 전용 함수로 간다');
assert.ok(nav.includes("st.state==='continue'") && nav.includes('openTodayPortion()'),
  '읽을 분량 남음 → 오늘의 순례 분량 첫 장');
assert.ok(nav.includes("st.state==='backlog'") && nav.includes('readBacklog('),
  '오늘 완료+밀림 → 밀린 분량 첫 장');
assert.ok(nav.includes("st.state==='done'") && nav.includes('resumeLastRead()'),
  '오늘 모두 끝남 → 마지막 읽은 곳');
assert.ok(nav.includes('hasSavedPlan()'), '계획 유무로 진입을 가른다');
assert.ok(nav.includes("readEntryMode(planId, entry, hasSavedPlan())"),
  'view(read)는 계획이 있으면 본문 우선이다');
assert.ok(nav.includes("!resolvedPlanId && !entry && readEntryMode('', entry, hasSavedPlan())==='continue'"),
  '명시한 진입은 활성 계획으로 바꾸지 않는다 (지도에서 계획 밖 책 열기)');

/* ---------- 2. 스크롤 헤더 숨김 ---------- */
assert.ok(reader.includes('hideReadHeader()') && reader.includes('showReadHeader()'),
  '스크롤 방향으로 헤더를 숨기고 보인다');
assert.ok(reader.includes("classList.add('aside-sunk')"), '아래로 내리면 aside-sunk');
assert.ok(reader.includes("classList.remove('aside-sunk')"), '위로 올리면 aside-sunk 해제');
assert.ok(css.includes('body.read-mode.aside-sunk aside{transform:translateY(-110%)}'),
  '모바일 읽기 화면에서만 헤더가 위로 밀려 숨는다');
assert.ok(css.includes('@media (prefers-reduced-motion:reduce)'),
  '움직임 줄이기 설정이 있다');

/* ---------- 토글 동작 (vm) ---------- */
{
  const bar = mkEl(), compact = mkEl(), expanded = mkEl(), btn = mkEl();
  expanded.classes.add('hidden'); // 초기: 접힌 요약만 보인다
  const ctx = {
    $: (id) => ({ readPlanBar: bar, readPlanCompact: compact, readPlanExpanded: expanded }[id] || null),
    document: { querySelectorAll: () => [btn] },
    currentViewId: 'read',
  };
  loadFns(ctx, nav, ['isPlanCardExpanded', 'updatePlanToggleLabel', 'expandPlanCard', 'collapsePlanCard', 'applyReadEntry']);
  ctx.updatePlanToggleLabel();
  assert.equal(btn.textContent, '순례 계획', '처음에도 순례 계획');
  assert.equal(ctx.isPlanCardExpanded(), false, '처음에는 접힌 상태');

  ctx.expandPlanCard();
  assert.equal(btn.textContent, '순례 계획', '펼쳐도 순례 계획 고정');
  assert.equal(btn.classes.has('on'), true, '펼치면 선택 표시');
  assert.equal(ctx.isPlanCardExpanded(), true, '펼친 상태');
  assert.equal(compact.classes.has('hidden'), false, 'v206: 펼쳐도 요약이 상세와 한 화면에 보인다');
  assert.equal(expanded.classes.has('hidden'), false, '펼치면 상세가 보인다');

  ctx.collapsePlanCard();
  assert.equal(btn.textContent, '순례 계획', '닫아도 순례 계획 고정');
  assert.equal(btn.classes.has('on'), false, '닫으면 선택 표시 해제');
  assert.equal(ctx.isPlanCardExpanded(), false, '닫으면 접힌 상태');
  assert.equal(compact.classes.has('hidden'), false, '닫으면 요약이 보인다');

  // 이어 읽기 진입: 계획 카드가 숨겨도 라벨은 고정이다.
  ctx.expandPlanCard();
  ctx.applyReadEntry('continue');
  assert.equal(bar.classes.has('hidden'), true, '이어 읽기에서는 계획 카드가 숨는다');
  assert.equal(btn.textContent, '순례 계획', '계획 카드가 숨겨도 순례 계획');
  ctx.applyReadEntry('direct');
  assert.equal(bar.classes.has('hidden'), false, '직접 진입에서는 계획 카드가 보인다');
}

assert.ok(sw.includes("CACHE_VERSION = 'v208-today-note-web-simplify'"), '캐시 버전 v171');

console.log('read-entry-v170 tests: OK (토글·본문 우선 진입·스크롤 헤더 숨김)');
