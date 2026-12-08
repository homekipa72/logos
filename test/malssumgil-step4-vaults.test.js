'use strict';
// 말씀의 길 UI 변경 4단계(증표함·인증서함 지도 문법 · v120).
// 설계도 5쪽 하단: 증표함과 인증서함은 기록과 발급 기능을 그대로 두고,
// 화면의 색과 선 문법만 순례 지도를 따른다. 설계도 2쪽 공통 문법: 기본 색은
// 남색·금색·종이빛 세 가지, 시대 색은 점과 범위 라벨의 작은 지점에만,
// 경계는 얇은 선과 여백으로, 그림자·아이콘은 최소로, 진행은 굵은 바가 아니라
// 얇은 금선으로.
// 고친 것: (1) 양피지 그러데이션·그림자를 평평한 종이빛 + 얇은 선으로
// (2) 증표 카드 테두리의 증표별 색(data-border-color)을 없애고, 잠금 해제
// 카드는 얇은 금색 테두리만 (3) 범위 탭에 시대 색 점(era-dot) 추가
// (4) 인장 글로우·금빛 그러데이션·두꺼운 진행 바를 얇은 금선으로.
// 기능·문구·레이블·저장 키·인증서 이미지는 그대로 둔다.
// E2E 동작은 test/ui-smoke.spec.js에서 CI가 확인한다.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const css = require('./css-all').readCss();
const vaultJs = read('js/certificate-vault.js');
const appJs = read('js/app.js');
const sw = read('sw.js');
const pkg = read('package.json');

function cssRule(selector) {
  const start = css.indexOf(selector + '{');
  assert.ok(start >= 0, selector + ' 규칙이 있어야 한다');
  const end = css.indexOf('}', start);
  return css.slice(start, end + 1);
}

// --- 1) 범위 탭에 시대 색 점이 있다 (지도 범위 라벨과 같은 문법) ---
// 점 색은 설계도 2쪽 시대 색 표와 같고, 은백은 지도 라벨과 같은 선 색(#8f8a7d)이다.
const ERA_DOTS = {
  pentateuch: '#dc2626', history: '#16a34a', wisdom: '#7c3aed', prophets: '#0ea5e9',
  gospels: '#C9A227', acts: '#8f8a7d', epistles: '#8f8a7d', revelation: '#8f8a7d',
};
const ERA_LABELS = {
  pentateuch: '모세오경', history: '역사서', wisdom: '지혜서', prophets: '예언서',
  gospels: '복음서', acts: '사도행전', epistles: '서간', revelation: '묵시록',
};
{
  const dots = html.match(/<i class="era-dot era-[a-z]+" aria-hidden="true"><\/i>/g) || [];
  assert.equal(dots.length, 16, '시대 색 점은 두 보관함의 범위 탭에 8개씩, 모두 16개');
  for (const [id, label] of Object.entries(ERA_LABELS)) {
    const re = new RegExp('<i class="era-dot era-' + id + '" aria-hidden="true"></i>' + label + '</button>', 'g');
    assert.equal((html.match(re) || []).length, 2, '범위 탭 "' + label + '"에 점이 양쪽 보관함에 있다');
    assert.ok(css.includes('.era-dot.era-' + id + '{background:' + ERA_DOTS[id] + '}'), '점 색은 설계도 시대 색과 같다: ' + label);
  }
  assert.ok(html.includes('data-badge-view="all" data-action="resetBadgeFilters">전체</button>'), '증표함 전체 칩은 점 없이 그대로 (10단계: 보기와 시대를 함께 전체로 되돌린다)');
  assert.ok(html.includes('data-cert-era="all" data-action="setCertEra" data-arg="all">전체</button>'), '인증서함 전체 탭도 점 없이 그대로');
  // 탭 순서와 문구는 그대로다 (10단계: 증표함은 범위·권별을 양끝에 둔 한 줄).
  {
    const rowStart = html.indexOf('id="badgeFilterTabs"');
    const row = html.slice(rowStart, html.indexOf('</div>', rowStart));
    const tabOrder = ['전체', '범위', '모세오경', '역사서', '지혜서', '예언서', '복음서', '사도행전', '서간', '묵시록', '권별'];
    let at = -1;
    for (const label of tabOrder) {
      const i = row.indexOf('>' + label + '</button>', at + 1);
      assert.ok(i > at, '증표함 필터 순서가 그대로여야 한다: ' + label);
      at = i;
    }
  }
  {
    const tabOrder = ['전체', '모세오경', '역사서', '지혜서', '예언서', '복음서', '사도행전', '서간', '묵시록'];
    const section = html.slice(html.indexOf('data-cert-era="all"') - 200, html.indexOf('data-cert-era="revelation"') + 200);
    let at = -1;
    for (const label of tabOrder) {
      const i = section.indexOf('>' + label + '</button>', at + 1);
      assert.ok(i > at, '인증서함 범위 탭 순서가 그대로여야 한다: ' + label);
      at = i;
    }
  }
}

// --- 2) 양피지 카드는 평평한 종이빛 + 얇은 선이다 ---
{
  const rule = cssRule('.parchment-card');
  assert.ok(!rule.includes('gradient'), '양피지 카드에 그러데이션이 없어야 한다');
  assert.ok(rule.includes('background:var(--surface)'), '양피지 카드는 평평한 종이빛 바탕이다');
  assert.ok(rule.includes('border:1px solid var(--line)'), '양피지 카드는 얇은 선으로 나눈다');
  assert.ok(rule.includes('box-shadow:none'), '양피지 카드에 그림자가 없어야 한다');
}

// --- 3) 증표 카드: 잠금 해제 카드는 얇은 금색 테두리만, 큰 색 면이 없다 ---
{
  const rule = cssRule('.badge-card.unlocked');
  assert.ok(!rule.includes('gradient'), '잠금 해제 카드에 금빛 그러데이션이 없어야 한다');
  assert.ok(!rule.includes('box-shadow:0'), '잠금 해제 카드에 글로우 그림자가 없어야 한다');
  assert.ok(rule.includes('border-color:var(--gold)'), '잠금 해제 카드는 얇은 금색 테두리만');
  assert.ok(rule.includes('background:var(--card)'), '잠금 해제 카드는 평평한 카드 바탕이다');
  const near = cssRule('.badge-near');
  assert.ok(!near.includes('dashed'), '거의 다 온 안내에 점선 테두리가 없어야 한다');
  assert.ok(!near.includes('gold) 10%'), '거의 다 온 안내에 금빛 틴트 배경이 없어야 한다');
  assert.ok(!vaultJs.includes('data-border-color'), '증표 카드에 증표별 테두리 색(data-border-color)이 없어야 한다');
  assert.ok(!appJs.includes('[data-border-color]'), 'data-border-color 적용 코드가 남지 않아야 한다');
}

// --- 4) 진행은 굵은 바가 아니라 얇은 금선이다 ---
{
  const mini = cssRule('.badge-card .badge-mini-bar');
  assert.ok(mini.includes('height:2px'), '카드 안 미니 진행선은 2px 얇은 금선이다');
  const bar = cssRule('.badge-progress-bar');
  assert.ok(bar.includes('height:2px'), '모달 진행 바는 2px 얇은 금선이다');
  const fill = cssRule('.badge-progress-bar>span');
  assert.ok(!fill.includes('linear-gradient'), '진행 바 채움에 금색→남색 그러데이션이 없어야 한다');
  assert.ok(fill.includes('background:var(--gold)'), '진행 바 채움은 금색 단색이다');
}

// --- 5) 인장: 얇은 금색 테두리만, 글로우는 없다 ---
{
  const seal = cssRule('.badge-seal');
  assert.ok(!seal.includes('radial-gradient'), '인장에 방사 그러데이션이 없어야 한다');
  assert.ok(seal.includes('border:2px solid var(--gold)'), '인장 테두리는 얇은 금색 선 하나다');
  assert.ok(seal.includes('box-shadow:none'), '인장에 글로우 그림자가 없어야 한다');
  assert.ok(css.includes('.badge-award-glow{\n  display:none;\n}'), '인장 뒤 금빛 글로우는 쓰지 않는다');
  assert.ok(!vaultJs.includes('seal.style.boxShadow'), '인장 글로우를 넣는 JS가 남지 않아야 한다');
  assert.ok(!vaultJs.includes('seal.style.borderColor'), '인장 테두리를 증표별 색으로 바꾸는 JS가 남지 않아야 한다');
}

// --- 6) 인증서 미리보기: 얇은 선만, 그림자 없음 ---
{
  const preview = cssRule('.badge-certificate-preview');
  assert.ok(preview.includes('border:1px solid var(--line)'), '인증서 미리보기 테두리는 얇은 선이다');
  assert.ok(preview.includes('box-shadow:none'), '인증서 미리보기 그림자가 없어야 한다');
}

// --- 7) 캐시 버전과 테스트 연결 ---
assert.match(sw, /CACHE_VERSION = 'v141-design3-step1-home-button'/, 'CACHE_VERSION은 v137-map-cert-labels');
assert.ok(read('scripts/run-tests.js').includes('test/malssumgil-step4-vaults.test.js'), '신규 테스트를 npm test 실행기 목록에 연결한다');

// --- 8) 동작 테스트: vm으로 renderBadges를 실행한다 (vault-cleanup 테스트와 같은 방식) ---
const store = { badgeAwards_v1: JSON.stringify({ pentateuch: { count: 1, lastAt: '2026-12-01T09:00:00.000Z' } }) };
const isPlainObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const jget = (k, fb) => {
  try {
    const raw = store[k];
    if (raw == null) return fb;
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return isPlainObj(parsed) ? parsed : fb;
  } catch (e) { return fb; }
};
const chapterRead = {};
const gridEl = { innerHTML: '' };
const summaryEl = { textContent: '' };
const nearEl = { innerHTML: '', classList: { add() {}, remove() {} } };
const doc = {
  getElementById: (id) => ({ badgeGrid: gridEl, badgeSummary: summaryEl, badgeNear: nearEl }[id] || null),
  querySelectorAll: () => [],
  addEventListener: () => {},
  activeElement: null,
};
const ctx = vm.createContext({
  console,
  store, jget, isPlainObj, chapterRead,
  document: doc,
  window: {},
  setTimeout: (fn) => 0,
  clearTimeout: () => {},
  toast: () => {},
  view: () => {},
  saveVerseData: () => {},
  planState: () => ({ chapters: {}, verses: {} }),
  savePlanReadingState: () => {},
  persistCumulativeReading: () => {},
  savedPlans: [],
  renderReadPlanPreview: () => {},
});
['js/data.js', 'js/certificate-assets.js', 'js/badge-definitions.js', 'js/badge-progress.js', 'js/certificate-issue.js', 'js/certificate-vault.js', 'js/certificate-share.js'].forEach((f) => vm.runInContext(read(f), ctx));
vm.runInContext('renderBadges()', ctx);
{
  assert.ok(gridEl.innerHTML.includes('class="badge-card unlocked'), '획득한 모세오경 증표 카드가 잠금 해제 상태로 보인다');
  assert.ok(!gridEl.innerHTML.includes('data-border-color'), '그린 증표 카드에 증표별 테두리 색이 없어야 한다');
  assert.ok(!gridEl.innerHTML.includes('style="border-color'), '그린 증표 카드에 인라인 테두리 색이 없어야 한다');
  assert.ok(gridEl.innerHTML.includes('data-badge="pentateuch"'), '모세오경(오경) 증표 카드가 보인다');
}

console.log('malssumgil-step4-vaults tests: OK (era dots on tabs, flat paper cards, thin gold lines, no accent borders)');
