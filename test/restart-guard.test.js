'use strict';
/**
 * 다시 순례하기 게이팅 + 모달 버튼 이름 "인증서 보기" + 서비스 워커 즉시 갱신
 * 회귀 테스트 (브라우저 없이 실행)
 * - 다시 순례하기 버튼은 현재 완독의 인증서를 이미 발급받은 경우에만 보인다.
 *   완독은 했는데 인증서를 아직 안 받은 경우(발급 대기)에는 버튼이 없고,
 *   "인증서를 먼저 발급해 주세요. 발급한 뒤에 다시 순례할 수 있습니다." 안내가 보인다.
 *   (발급 대기 상태에서 기록을 지우면 그 순례의 인증서를 발급할 수 없게 되기 때문이다.)
 * - 이미 다시 순례한 권(증표는 있는데 인증서는 없고 읽기 기록이 미완료)에는
 *   "다시 순례한 권입니다. 끝까지 다시 읽으면 인증서를 발급할 수 있습니다." 안내가 보인다.
 *   발급 조건을 증표만으로 완화하지 않는다 — 발급은 통독 기록 기준이다.
 * - 모달의 "발급된 인증서 보기" 버튼 이름은 "인증서 보기"다 (통독 화면 버튼과 같은 이름).
 * - sw.js는 install에서 skipWaiting, activate에서 clients.claim + 옛 캐시 정리를 한다.
 */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

const store = { badgeCertificateName: '김요한', badgeCertificateBaptismName: '요한' };
const isPlainObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const jget = (k, fb) => {
  try {
    const raw = store[k];
    if (raw == null) return fb;
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return isPlainObj(parsed) ? parsed : fb;
  } catch (e) { return fb; }
};
const chapterRead = {};
const verseRead = {};
const toasts = [];
const views = [];
const planStates = {};
const cumulativeReading = {};
let saveVerseCalls = 0;
let savePlanCalls = 0;
let persistCumulativeCalls = 0;
let renderReadPlanCalls = 0;

function makeEl() {
  const cls = new Set();
  return {
    textContent: '', innerHTML: '', disabled: false, value: '',
    style: {},
    classList: {
      add(c) { cls.add(c); },
      remove(c) { cls.delete(c); },
      toggle(c, f) {
        if (f === undefined) { cls.has(c) ? cls.delete(c) : cls.add(c); }
        else { f ? cls.add(c) : cls.delete(c); }
      },
      contains(c) { return cls.has(c); },
    },
    setAttribute(k, v) { this[k] = v; },
    getAttribute(k) { return this[k] || null; },
    _cls: cls,
  };
}
const els = {};
for (const id of ['badgeModal', 'badgeModalBadgePanel', 'badgeModalCertPanel', 'badgeModalIcon',
  'badgeModalTitle', 'badgeModalSentence', 'badgeModalMeta', 'badgeModalBar', 'badgeViewCertBtn',
  'badgeRestartBtn', 'badgeRestartConfirm', 'badgeModalSeal', 'badgeIssueCertBtn', 'badgeIssueHint',
  'badgeDeleteCertBtn', 'badgeDeleteConfirm', 'badgeCertPanelMeta',
  'badgeGrid', 'badgeSummary', 'badgeNear',
  'settingsMemberName', 'settingsMemberBaptism']) {
  els[id] = makeEl();
}
const doc = {
  getElementById: id => els[id] || null,
  querySelectorAll: () => [],
  addEventListener: () => {},
  activeElement: null,
};
const ctx = vm.createContext({
  console,
  store, jget, isPlainObj, chapterRead, verseRead, cumulativeReading,
  document: doc,
  window: {},
  setTimeout: (fn) => 0,
  clearTimeout: () => {},
  toast: msg => toasts.push(String(msg)),
  view: id => views.push(String(id)),
  saveVerseData: () => { saveVerseCalls++; },
  planState: id => {
    if (!planStates[id]) planStates[id] = { chapters: {}, verses: {} };
    return planStates[id];
  },
  savePlanReadingState: () => { savePlanCalls++; },
  persistCumulativeReading: () => { persistCumulativeCalls++; },
  savedPlans: [],
  renderReadPlanPreview: () => { renderReadPlanCalls++; },
});
['js/data.js', 'js/certificate-assets.js', 'js/badge-definitions.js', 'js/badge-progress.js', 'js/certificate-issue.js', 'js/certificate-vault.js', 'js/certificate-share.js'].forEach(f => vm.runInContext(read(f), ctx));
const run = code => vm.runInContext(code, ctx);
const html = read('index.html');
const badgesSrc = read('js/certificate-vault.js');
const swSrc = read('sw.js');
const isHidden = id => els[id].classList.contains('hidden');

function openBookModal() {
  run("showBadgeModal(allBadgeDefs().find(d=>d.id==='book_0'),1,{mode:'badge'})");
}
function setBookState({ complete, awardCount, issued }) {
  for (let c = 1; c <= 50; c++) {
    if (complete) chapterRead['0:' + c] = true;
    else delete chapterRead['0:' + c];
  }
  run(`badgeAwards={book_0:{count:${awardCount},firstAt:'2026-11-30T09:00:00.000Z',lastAt:'2026-12-01T09:00:00.000Z'}};badgeCompleteSnap={book_0:${complete}};certificateRecords=${issued ? `{'LOGOS-2026-0001':{certificateNo:'LOGOS-2026-0001',defId:'book_0',count:1,issuedAt:'2026-12-01T09:00:00.000Z',memberName:'김요한'}}` : '{}'};`);
}
run('ensureBadgeState();');

// --- 1) 발급 대기 상태(완독 + 증표 있음 + 인증서 없음): 다시 순례하기 버튼 없음 ---
setBookState({ complete: true, awardCount: 1, issued: false });
openBookModal();
assert.ok(isHidden('badgeRestartBtn'), '발급 대기 상태에서는 다시 순례하기 버튼이 없어야 합니다.');
assert.ok(els.badgeIssueHint.textContent.includes('인증서를 먼저 발급해 주세요'), '발급 대기 상태에서는 먼저 발급하라는 안내가 있어야 합니다.');
assert.ok(els.badgeIssueHint.textContent.includes('발급한 뒤에 다시 순례할 수 있습니다'), '발급 대기 상태에서는 발급 뒤 다시 순례할 수 있다는 안내가 있어야 합니다.');
assert.ok(!isHidden('badgeIssueCertBtn'), '발급 대기 상태에서는 인증서 발급 버튼이 보여야 합니다.');

// --- 2) 발급 후 상태(완독 + 증표 있음 + 인증서 있음): 다시 순례하기 버튼 있음 ---
setBookState({ complete: true, awardCount: 1, issued: true });
openBookModal();
assert.ok(!isHidden('badgeRestartBtn'), '인증서를 발급한 뒤에는 다시 순례하기 버튼이 있어야 합니다.');
assert.ok(els.badgeIssueHint.textContent.includes('이미 발급된 인증서입니다'), '발급 후에는 이미 발급됐다는 안내가 있어야 합니다.');
assert.ok(els.badgeIssueHint.textContent.includes('인증서 보기에서 확인할 수 있습니다'), '발급 후 안내에는 새 버튼 이름(인증서 보기)이 들어가야 합니다.');
assert.ok(!isHidden('badgeViewCertBtn'), '발급 후에는 인증서 보기 버튼이 보여야 합니다.');
assert.ok(isHidden('badgeIssueCertBtn'), '발급 후에는 인증서 발급 버튼이 숨겨져야 합니다.');

// --- 3) 이미 다시 순례한 권(증표 있음 + 인증서 없음 + 미완료): 복구 안내 ---
setBookState({ complete: false, awardCount: 1, issued: false });
openBookModal();
assert.ok(isHidden('badgeRestartBtn'), '다시 순례 중인 권에는 다시 순례하기 버튼이 없어야 합니다.');
assert.ok(els.badgeIssueHint.textContent.includes('다시 순례한 권입니다'), '이미 다시 순례한 권에는 복구 안내가 있어야 합니다.');
assert.ok(els.badgeIssueHint.textContent.includes('끝까지 다시 읽으면 인증서를 발급할 수 있습니다'), '복구 안내에는 다시 읽어 완독하라는 내용이 있어야 합니다.');
// 발급 조건은 통독 기록 기준 그대로다: award만으로는 발급되지 않는다.
// issueCertificateFromBadge는 certificate-issue.js에 있다. 다음 함수까지가 발급 함수 본문이다.
const issueSrc = read('js/certificate-issue.js');
const issueFn = issueSrc.slice(issueSrc.indexOf('function issueCertificateFromBadge(){'), issueSrc.indexOf('function wrapBadgeText('));
assert.ok(issueFn.includes('if(!isBadgeComplete(def)){'), '발급 시 통독 완료를 다시 확인해야 합니다.');
assert.ok(issueFn.includes("toast('해당 범위의 본문을 모두 읽은 뒤에 인증서를 발급할 수 있습니다.')"), '미완독 시 다시 읽으라는 안내가 있어야 합니다.');

// --- 4) 확인 단계 게이팅: 발급 대기 상태에서 confirmRestartPilgrimage는 기록을 지우지 않는다 ---
setBookState({ complete: true, awardCount: 1, issued: false });
openBookModal();
toasts.length = 0;
run('confirmRestartPilgrimage()');
assert.ok(toasts.some(t => t.includes('인증서를 먼저 발급해 주세요')), '확인 단계에서도 먼저 발급하라는 안내가 있어야 합니다.');
assert.ok(Object.keys(chapterRead).some(k => k.startsWith('0:')), '발급 대기 상태에서는 읽기 기록이 지워지면 안 됩니다.');
assert.equal(run('badgeCompleteSnap.book_0'), true, '발급 대기 상태에서는 완독 스냅샷이 그대로여야 합니다.');
assert.ok(isHidden('badgeRestartConfirm'), '게이팅으로 막힌 뒤에는 확인 박스가 닫혀 있어야 합니다.');

// --- 5) 모달 버튼 이름은 "인증서 보기" (통독 화면 버튼과 같은 이름) ---
const viewBtn = html.match(/<button[^>]*id="badgeViewCertBtn"[^>]*>([^<]*)<\/button>/);
assert.ok(viewBtn, '모달에 인증서 보기 버튼이 있어야 합니다.');
assert.equal(viewBtn[1].trim(), '인증서 보기', '모달 버튼 이름은 "인증서 보기"여야 합니다.');
assert.ok(!html.includes('발급된 인증서 보기'), 'index.html에 옛 버튼 이름이 없어야 합니다.');
assert.ok(!badgesSrc.includes('발급된 인증서 보기'), 'badges.js에 옛 버튼 이름이 없어야 합니다.');
assert.ok(badgesSrc.includes('인증서 보기에서 확인할 수 있습니다'), '안내 문구도 새 버튼 이름으로 맞아야 합니다.');
// 통독 화면의 "인증서 보기" 버튼과 같은 이름이다 (발급된 경우).
setBookState({ complete: true, awardCount: 1, issued: true });
assert.ok(run("readBookCertHtml('book_0', 50, 50)").includes('인증서 보기'), '통독 화면에도 인증서 보기 버튼이 있어야 합니다.');

// --- 6) 서비스 워커 즉시 갱신: skipWaiting + claim + 옛 캐시 정리 ---
assert.ok(swSrc.includes('self.skipWaiting()'), 'sw.js install에서 skipWaiting이 있어야 합니다.');
assert.ok(swSrc.includes('self.clients.claim()'), 'sw.js activate에서 clients.claim이 있어야 합니다.');
assert.ok(swSrc.includes("k.startsWith('logos-shell-')"), 'sw.js activate에서 옛 캐시를 정리해야 합니다.');
// CACHE_VERSION은 단계마다 한 번씩 올린다 (2단계에서 v116). v115 이후 단계 버전이면 된다.
// v130부터 13x대라 패턴을 1[12]에서 1[23]으로 넓혔다 (v120-v139 허용).
// v140부터 14x대라 패턴을 1[23]에서 1[2345]로 넓혔다 (v120-v149 허용).
assert.match(swSrc, /CACHE_VERSION = 'v(1[2345]\d|[2-9]\d\d)-/, 'CACHE_VERSION이 v115 이후여야 합니다.');

console.log('restart-guard tests: OK (restart gated until issued, recovery notice, cert view label, SW skipWaiting/claim)');
