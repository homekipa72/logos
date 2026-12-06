'use strict';
/**
 * 보관함 검색 삭제 + 통독 현황 처음 닫힘 + 인증서 버튼 클래스 + 증표 카드 정리
 * + 다시 순례하기 회귀 테스트 (브라우저 없이 실행)
 * - 두 보관함의 검색 UI·필터 함수·ACTIONS 연결을 모두 삭제했다 (2026-12-04 직전 패키지의 되돌림).
 * - 통독 현황은 처음 그릴 때 닫혀 있고, 사용자가 연 뒤에는 다시 그려도 열린 상태가 유지된다.
 * - "인증서 보기" 버튼은 통독 완료 배지와 정확히 같은 클래스, "인증서 발급하기" 버튼은
 *   발급 가능 배지와 정확히 같은 클래스다.
 * - 증표 카드의 "인증서 ×N" 알약이 없고, 오른쪽 위 횟수는 "N번째 순례" 형태다.
 * - 다시 순례하기: 완독한 권의 읽기 기록을 초기화하면 다시 끝까지 읽을 때 증표 횟수가 1 오른다.
 *   (원인: 전역 통독 기록은 완료되면 다시 미완료로 돌아가는 일이 없어서
 *   badgeCompleteSnap 전이가 생기지 않고 횟수가 ×1에서 멈춘다.)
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
const gridEl = { innerHTML: '' };
const summaryEl = { textContent: '' };
const nearEl = { innerHTML: '', classList: { add() {}, remove() {} } };
const inputs = {
  badgeGrid: gridEl,
  badgeSummary: summaryEl,
  badgeNear: nearEl,
  settingsMemberName: { value: '' },
  settingsMemberBaptism: { value: '' },
};
const doc = {
  getElementById: id => inputs[id] || null,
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
const appSrc = read('js/app.js');
const navSrc = read('js/navigation.js');
const previewSrc = read('js/read-preview.js');
const statsSrc = read('js/stats.js');
const appAllSrc = ['js/navigation.js','js/dialogs.js','js/verse-selection.js','js/verse-shelf.js','js/verse-note.js','js/home.js','js/read-preview.js','js/pwa-install.js','js/app.js'].map(read).join('\n');
const badgesSrc = ['js/badge-definitions.js', 'js/badge-progress.js', 'js/certificate-issue.js', 'js/certificate-vault.js', 'js/certificate-share.js'].map(read).join('\n');

// --- 1) 두 보관함에 검색 UI가 없다 (정적 검사) ---
for (const id of ['badgeBookSearch', 'badgeBookStatus', 'certVaultSearch', 'certVaultStatus', 'badgeBookFilters']) {
  assert.ok(!html.includes('id="' + id + '"'), '검색 UI(' + id + ')가 없어야 합니다.');
}
assert.ok(!html.includes('data-input="renderBadges"'), '검색 입력 연결이 없어야 합니다.');
assert.ok(!html.includes('data-input="setCertVaultSearch"'), '인증서함 검색 입력 연결이 없어야 합니다.');
// 시대 탭과 다른 보관함 요소는 그대로 있다.
assert.ok(html.includes('data-badge-era="pentateuch"'), '증표함 시대 탭이 있어야 합니다.');
assert.ok(html.includes('data-cert-era="pentateuch"'), '인증서함 시대 탭이 있어야 합니다.');
assert.ok(html.includes('id="certAdminVaultButton"'), '인증번호 관리 버튼이 있어야 합니다.');
assert.ok(html.includes('id="certificateVaultSummary"'), '인증서함 요약이 있어야 합니다.');

// --- 2) 검색 함수·연결이 코드에 남지 않았다 ---
for (const name of ['filterBookBadges', 'filterCertRecords', 'setCertVaultSearch', 'certVaultSearchTimer']) {
  assert.ok(!badgesSrc.includes(name), 'badges.js에 ' + name + '이(가) 없어야 합니다.');
  assert.ok(!appAllSrc.includes(name), '앱 모듈에 ' + name + '이(가) 없어야 합니다.');
}
assert.ok(!appSrc.includes('renderBadges: function'), 'ACTIONS에 renderBadges 항목이 없어야 합니다.');
assert.ok(badgesSrc.includes('function renderBadges(){'), 'renderBadges() 함수 자체는 남아 있어야 합니다.');
assert.ok(navSrc.includes("checkBadgeAwards();renderBadges();"), '화면 전환 시 직접 호출은 남아 있어야 합니다.');

// --- 3) 통독 현황은 삭제하고 책별 진도는 지도 책 행에서 본다 (통합 1단계) ---
// 오늘·밀린 분량은 읽기 화면에 남아 처음에는 닫혀 있고, 연 뒤에는 상태가 유지된다.
assert.ok(!previewSrc.includes('class="read-books-details'), '읽기 화면 미리보기에는 통독 현황이 없어야 한다 (순례 지도로 이동; v113 글꼴 바 동기화 함수는 그대로 둔다)');
assert.ok(previewSrc.includes("wasOpen('.read-today-details',false)"), '오늘 분량의 처음 상태는 닫혀 있어야 합니다.');
assert.ok(previewSrc.includes("wasOpen('.read-backlog-details',false)"), '밀린 분량의 처음 상태는 닫혀 있어야 합니다.');
assert.ok(!statsSrc.includes('function renderStatsBooksStatus(){'), '통합 1단계: 통독 현황 렌더링 함수는 없다');
assert.ok(!html.includes('id="statsBooksStatus"'), '통합 1단계: 순례 지도 화면에 통독 현황 자리가 없다');
assert.ok(statsSrc.includes('function getBookProgress('), '통합 1단계: 책별 진도 모델이 있다');
assert.ok(statsSrc.includes('pilgrim-pill-done'), '통합 1단계: 범위·시대 카드에 통독 완료 알약이 있다');

// --- 4) 인증서 보기 버튼은 통독 완료 배지와 정확히 같은 클래스 ---
run(`certificateRecords={'LOGOS-2026-0001':{certificateNo:'LOGOS-2026-0001',defId:'book_0',count:1,issuedAt:'2026-12-01T09:00:00.000Z',memberName:'김요한'}};`);
const doneHtml = run("readBookCertHtml('book_0', 50, 50)");
assert.ok(doneHtml.includes('<span class="badge-cert-chip read-cert-done">인증서 발급 완료'), '인증서 발급 완료 배지가 있어야 합니다.');
assert.ok(doneHtml.includes('<button type="button" class="badge-cert-chip read-cert-done"'), '인증서 보기 버튼은 통독 완료 배지와 정확히 같은 클래스여야 합니다.');
assert.ok(!doneHtml.includes('class="chip '), '인증서 보기 버튼에 chip 클래스가 없어야 합니다.');
assert.ok(statsSrc.includes('class="pilgrim-detail-cta badge-cert-chip read-cert-done pilgrim-pill-done"'), '통독 완료 알약이 같은 클래스여야 합니다. (통독 완료 표시는 범위·시대 카드 알약에 있다)');
run(`certificateRecords={};`);

// --- 5) 인증서 발급 버튼은 알약 형태다 — 상태 표시(발급 가능)는 7단계에서 빼고 동작 버튼 하나만 둔다 ---
const readyHtml = run("readBookCertHtml('book_0', 50, 50)");
assert.ok(!readyHtml.includes('발급 가능'), '발급 가능 상태 표시는 7단계에서 없앤다 (버튼 하나만 남긴다).');
assert.ok(readyHtml.includes('<button type="button" class="badge-cert-chip read-cert-ready"'), '인증서 발급 대기 버튼은 알약 클래스여야 합니다.');
assert.ok(readyHtml.includes('>인증서 발급 대기</button>'), '인증서 발급 대기 버튼 라벨은 "인증서 발급 대기"이다.');
assert.ok(!readyHtml.includes('class="chip '), '인증서 발급 버튼에 chip 클래스가 없어야 합니다.');
const css = require('./css-all').readCss();
assert.ok(css.includes('main button.badge-cert-chip'), '알약 버튼 스타일이 main button 규칙을 이겨야 합니다.');
assert.ok(css.includes('main button.badge-cert-chip.read-cert-ready'), '알약 동작 버튼은 노란색 테두리로 상태 표시와 구분한다 (8단계, 금색 채움 아님).');

// --- 6) 모달의 인증서 보기 버튼은 닫기와 같은 alt 형태다 (8단계의 노란 알약 결정을 뒤집는다) ---
// 7단계까지는 닫기와 같은 alt 형태였으나, 8단계에서 사용자가 발급·보기 버튼을
// 통독 완료 배지와 같은 크기·형태의 노란색으로 바꾸라고 해서 모달 버튼도 알약으로
// 바꿨다. 2026-12-06 사용자가 다시 닫기와 같은 형태로 바꾸라고 해서 alt로 되돌린다.
// 지도·읽기 화면의 인증서 알약은 그대로 알약이다(모달만 바꾼다).
const viewBtn = html.match(/<button[^>]*id="badgeViewCertBtn"[^>]*>/);
assert.ok(viewBtn, '모달에 인증서 보기 버튼이 있어야 합니다.');
assert.ok(viewBtn[0].includes('class="alt'), '인증서 보기 버튼은 닫기와 같은 alt 형태여야 합니다.');
assert.ok(!viewBtn[0].includes('badge-cert-chip'), '인증서 보기 버튼은 알약 형태가 아니다.');
assert.ok(html.includes('data-action="closeBadgeModal">닫기</button>'), '닫기 버튼이 있어야 합니다.');
const closeFn = badgesSrc.slice(badgesSrc.indexOf('function closeBadgeModal(){'), badgesSrc.indexOf('/* 인증서 삭제'));
assert.ok(!closeFn.includes('openCertificateVaultForDef'), '닫기에서 인증서함으로 자동 이동하면 안 됩니다.');
assert.ok(closeFn.includes("classList.add('hidden')"), '닫기는 모달을 숨겨야 합니다.');
assert.ok(badgesSrc.includes('function openCertificateVaultForDef'), '명시적 이동 함수 자체는 남아 있어야 합니다.');

// --- 7) pilgrimageLabel은 단순한 "N번째 순례" 형태 ---
assert.equal(run('pilgrimageLabel(0)'), '', '횟수 0은 빈 문자열이어야 합니다.');
assert.equal(run('pilgrimageLabel(1)'), '첫번째 순례', '1회는 첫번째 순례여야 합니다.');
assert.equal(run('pilgrimageLabel(2)'), '두번째 순례', '2회는 두번째 순례여야 합니다.');
assert.equal(run('pilgrimageLabel(3)'), '세번째 순례', '3회는 세번째 순례여야 합니다.');
assert.equal(run('pilgrimageLabel(4)'), '4번째 순례', '4회는 4번째 순례여야 합니다.');
assert.equal(run('pilgrimageLabel(12)'), '12번째 순례', '12회는 12번째 순례여야 합니다.');
assert.ok(!badgesSrc.includes('첫 순례'), '옛 라벨 "첫 순례"가 없어야 합니다.');
assert.ok(!badgesSrc.includes('두 번째 순례'), '옛 라벨 "두 번째 순례"가 없어야 합니다.');
assert.ok(!badgesSrc.includes('꾸준한 발걸음'), '옛 접미사가 없어야 합니다.');

// --- 8) 증표 카드에 "인증서 ×N" 알약이 없고, 오른쪽 위는 "N번째 순례" ---
assert.ok(!badgesSrc.includes('인증서 ×'), '증표 카드에 인증서 ×N 알약이 없어야 합니다.');
assert.ok(badgesSrc.includes("countLabel=has?pilgrimageLabel(award.count):''"), '카드 횟수 표시는 pilgrimageLabel을 써야 합니다.');
assert.ok(badgesSrc.includes('function certificateIssueCount'), 'certificateIssueCount 함수 자체는 남아 있어야 합니다.');
// 실제 카드 렌더링: 2회 수여 + 인증서 1회 발급 상태에서도 알약이 없어야 한다.
// ensureBadgeState()가 처음 실행될 때 store에서 상태를 다시 읽으므로, 그 뒤에 할당한다.
run('ensureBadgeState();');
for (let c = 1; c <= 50; c++) chapterRead['0:' + c] = true;
run(`badgeAwards={book_0:{count:2,firstAt:'2026-11-30T09:00:00.000Z',lastAt:'2026-12-01T09:00:00.000Z'}};badgeCompleteSnap={book_0:true};certificateRecords={'LOGOS-2026-0001':{certificateNo:'LOGOS-2026-0001',defId:'book_0',count:1,issuedAt:'2026-12-01T09:00:00.000Z',memberName:'김요한'}};`);
run('renderBadges()');
assert.ok(gridEl.innerHTML.includes('두번째 순례'), '카드 오른쪽 위에 두번째 순례가 보여야 합니다.');
assert.ok(!gridEl.innerHTML.includes('인증서 ×'), '발급된 인증서가 있어도 카드에 인증서 ×N 알약이 없어야 합니다.');
assert.ok(!gridEl.innerHTML.includes('×2'), '카드에 ×2 표시가 없어야 합니다.');
run(`certificateRecords={};`);

// --- 9) 다시 순례하기 버튼·확인 박스·액션이 있다 ---
const restartBtn = html.match(/<button[^>]*id="badgeRestartBtn"[^>]*>/);
assert.ok(restartBtn, '모달에 다시 순례하기 버튼이 있어야 합니다.');
assert.ok(restartBtn[0].includes('data-action="requestRestartPilgrimage"'), '다시 순례하기 버튼은 확인 동작으로 연결되어야 합니다.');
assert.ok(restartBtn[0].includes('class="alt'), '다시 순례하기 버튼은 alt 형태여야 합니다.');
assert.ok(html.includes('id="badgeRestartConfirm"'), '다시 순례 확인 박스가 있어야 합니다.');
assert.ok(html.includes('data-action="confirmRestartPilgrimage"'), '다시 순례 확인 버튼이 있어야 합니다.');
assert.ok(html.includes('data-action="cancelRestartPilgrimage"'), '다시 순례 취소 버튼이 있어야 합니다.');
assert.ok(html.includes('이번 순례의 인증서는 이미 발급되어 그대로 남습니다'), '확인 문구에 이번 순례 인증서 유지가 안내되어야 합니다.');
for (const name of ['requestRestartPilgrimage', 'confirmRestartPilgrimage', 'cancelRestartPilgrimage']) {
  assert.ok(appSrc.includes(name + ': function'), 'ACTIONS에 ' + name + '이(가) 있어야 합니다.');
}
for (const name of ['requestRestartPilgrimage', 'confirmRestartPilgrimage', 'cancelRestartPilgrimage', 'restartPilgrimage']) {
  assert.ok(badgesSrc.includes('window.' + name + ' = ' + name), 'window에 ' + name + ' 내보내기가 있어야 합니다.');
}
assert.ok(badgesSrc.includes('function restartPilgrimage(defId)'), 'restartPilgrimage 함수가 있어야 합니다.');
// 모달은 완독했고 증표가 있는 권(책)에만 버튼을 보인다.
// showBadgeModal은 certificate-vault.js에 있다. 다음 함수까지가 모달 함수 본문이다.
const vaultSrc = read('js/certificate-vault.js');
const modalFn = vaultSrc.slice(vaultSrc.indexOf('function showBadgeModal('), vaultSrc.indexOf('function viewBadgeFromCertificate'));
assert.ok(modalFn.includes("badgeRestartBtn"), '모달에서 다시 순례 버튼을 다뤄야 합니다.');
assert.ok(modalFn.includes('def.bookIndex!=null'), '다시 순례 버튼은 권별 증표에만 보여야 합니다.');
assert.ok(modalFn.includes("badgeRestartConfirm"), '모달을 열 때 다시 순례 확인 박스를 초기화해야 합니다.');

// --- 10) 다시 순례 후 다시 완독하면 획득 횟수가 증가한다 ---
// 모세오경 범위(창세기~신명기)도 함께 준비한다: 범위 횟수 동반 증가를 확인한다.
const pent = run("allBadgeDefs().find(d=>d.id==='pentateuch')");
assert.ok(pent && Array.isArray(pent.range) && pent.range[0] === 0 && pent.range[1] === 4, '모세오경 범위는 0~4권이어야 합니다.');
const bookTotals = run('books.slice(0,5).map(b=>b[2])');
for (let bi = 0; bi < 5; bi++) {
  for (let c = 1; c <= bookTotals[bi]; c++) chapterRead[bi + ':' + c] = true;
}
verseRead['0:1'] = [1, 2, 3];
planStates.p1 = { chapters: { '0:1': true, '1:1': true }, verses: { '0:1': [1, 2, 3] } };
cumulativeReading['p1|0:1'] = { planId: 'p1', key: '0:1', verses: [1, 2, 3], done: true };
ctx.savedPlans = [{ id: 'p1' }];
run(`badgeAwards={book_0:{count:1,firstAt:'2026-11-30T09:00:00.000Z',lastAt:'2026-12-01T09:00:00.000Z'},pentateuch:{count:1,firstAt:'2026-11-30T09:00:00.000Z',lastAt:'2026-12-01T09:00:00.000Z'}};badgeCompleteSnap={book_0:true,pentateuch:true};certificateRecords={'LOGOS-2026-0001':{certificateNo:'LOGOS-2026-0001',defId:'book_0',count:1,issuedAt:'2026-12-01T09:00:00.000Z',memberName:'김요한'}};`);
run(`currentBadgeShare={def:allBadgeDefs().find(d=>d.id==='book_0'),count:1,award:{count:1},fresh:false,mode:'badge',certificateNo:null};`);
saveVerseCalls = 0; savePlanCalls = 0; persistCumulativeCalls = 0; renderReadPlanCalls = 0; toasts.length = 0;
run("restartPilgrimage('book_0')");
// 전역 읽기 기록이 지워졌다.
assert.ok(!Object.keys(chapterRead).some(k => k.startsWith('0:')), '창세기 전역 장 기록이 지워져야 합니다.');
assert.ok(Object.keys(chapterRead).some(k => k.startsWith('1:')), '다른 권의 전역 장 기록은 그대로여야 합니다.');
assert.equal(verseRead['0:1'], undefined, '창세기 구절 기록이 지워져야 합니다.');
assert.ok(saveVerseCalls >= 1, '전역 기록을 저장해야 합니다.');
// 계획의 해당 권 표시와 누적 통계가 지워졌다.
assert.equal(planStates.p1.chapters['0:1'], undefined, '계획의 창세기 장 표시가 지워져야 합니다.');
assert.equal(planStates.p1.verses['0:1'], undefined, '계획의 창세기 구절 표시가 지워져야 합니다.');
assert.equal(planStates.p1.chapters['1:1'], true, '계획의 다른 권 표시는 그대로여야 합니다.');
assert.equal(cumulativeReading['p1|0:1'], undefined, '누적 통계의 창세기 항목이 지워져야 합니다.');
assert.ok(savePlanCalls >= 1, '계획 읽기 상태를 저장해야 합니다.');
assert.ok(persistCumulativeCalls >= 1, '누적 통계를 저장해야 합니다.');
// 스냅샷만 초기화되고, 횟수와 발급된 인증서는 그대로다.
assert.equal(run('badgeCompleteSnap.book_0'), false, '창세기 완독 스냅샷이 false로 돌아가야 합니다.');
assert.equal(run('badgeAwards.book_0.count'), 1, '증표 횟수는 그대로 1이어야 합니다.');
assert.equal(run('Object.keys(certificateRecords).length'), 1, '발급된 인증서 기록은 그대로여야 합니다.');
assert.ok(toasts.some(t => t.includes('다시 순례를 시작합니다')), '다시 순례 시작 안내가 있어야 합니다.');
assert.ok(renderReadPlanCalls >= 1, '읽기 화면을 다시 그려야 합니다.');
// 읽기 화면 다시 그리기(checkBadgeAwards)가 범위 스냅샷도 false로 되돌린다.
run('checkBadgeAwards()');
assert.equal(run('badgeCompleteSnap.pentateuch'), false, '창세기를 지우면 모세오경 완독 스냅샷도 false로 돌아가야 합니다.');
assert.equal(run('badgeAwards.pentateuch.count'), 1, '범위 횟수는 아직 그대로여야 합니다.');
// 창세기를 다시 끝까지 읽으면 권과 범위 횟수가 함께 1 오른다.
for (let c = 1; c <= 50; c++) chapterRead['0:' + c] = true;
run('checkBadgeAwards()');
assert.equal(run('badgeAwards.book_0.count'), 2, '다시 완독하면 창세기 증표 횟수가 2가 되어야 합니다.');
assert.equal(run('badgeAwards.pentateuch.count'), 2, '다시 완독하면 모세오경 범위 횟수도 2가 되어야 합니다.');
assert.equal(run('Object.keys(certificateRecords).length'), 1, '다시 완독해도 인증서가 자동으로 더 발급되면 안 됩니다.');

console.log('vault-cleanup tests: OK (search removed, details closed first, cert button classes, no cert xN pill, Nth pilgrimage label, restart pilgrimage)');
