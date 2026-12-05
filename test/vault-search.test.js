'use strict';
/**
 * 증표함·인증서함 검색 + 통독 현황 접힘 유지 + 닫기 화면 유지 회귀 테스트 (브라우저 없이 실행)
 * - 증표함 검색 미동작 원인: 검색창(data-input="renderBadges")과 상태 드롭다운(data-change="renderBadges")이
 *   가리키는 renderBadges가 ACTIONS에 없어서 입력·변경 이벤트가 아무 동작도 하지 않았다.
 *   필터 로직(filterBookBadges)은 이미 있었지만 호출되지 않았다.
 * - 인증서함에도 같은 검색(권/범위 이름·회원 이름·인증번호) + 상태 필터(유효/무효/재발급됨)를 넣었다.
 * - 통독 현황 <details open>이 다시 그릴 때마다 강제로 펼쳐지던 것을 접힘 상태 유지로 바꿨다.
 * - 인증서 모달 닫기는 모달만 닫고 화면을 바꾸지 않는다.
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
const toasts = [];
const views = [];
const inputs = {
  badgeBookSearch: { value: '' },
  badgeBookStatus: { value: 'all' },
  certVaultSearch: { value: '' },
  certVaultStatus: { value: 'all' },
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
  store, jget, isPlainObj, chapterRead,
  document: doc,
  window: {},
  setTimeout: (fn) => 0,
  clearTimeout: () => {},
  toast: msg => toasts.push(String(msg)),
  view: id => views.push(String(id)),
});
['js/data.js', 'js/certificate-assets.js', 'js/badges.js'].forEach(f => vm.runInContext(read(f), ctx));
const run = code => vm.runInContext(code, ctx);
const html = read('index.html');
const appSrc = read('js/app.js');
const badgesSrc = read('js/badges.js');

// --- 1) 발급하기 버튼은 발급 가능 배지와 정확히 같은 클래스 ---
const readyHtml = run("readBookCertHtml('book_0', 50, 50)");
assert.ok(readyHtml.includes('<span class="badge-cert-chip read-cert-ready">발급 가능</span>'), '발급 가능 배지가 있어야 합니다.');
assert.ok(readyHtml.includes('<button type="button" class="badge-cert-chip read-cert-ready"'), '발급하기 버튼은 발급 가능 배지와 정확히 같은 클래스여야 합니다.');
assert.ok(!readyHtml.includes('class="chip '), '발급하기 버튼에 chip 클래스가 없어야 합니다.');

// --- 2) 발급 완료 배지는 통독 완료 배지와 정확히 같은 클래스 ---
run(`certificateRecords={'LOGOS-2026-0001':{certificateNo:'LOGOS-2026-0001',defId:'book_0',count:1,issuedAt:'2026-12-01T09:00:00.000Z',memberName:'김요한'}};`);
const doneHtml = run("readBookCertHtml('book_0', 50, 50)");
assert.ok(doneHtml.includes('<span class="badge-cert-chip read-cert-done">발급 완료'), '발급 완료 배지가 있어야 합니다.');
assert.ok(appSrc.includes('<span class="badge-cert-chip read-cert-done">통독 완료</span>'), '통독 완료 배지가 같은 클래스여야 합니다.');
run(`certificateRecords={};`);

// --- 3) 모달의 발급된 인증서 보기 버튼은 닫기와 같은 형태(alt) ---
const viewBtn = html.match(/<button[^>]*id="badgeViewCertBtn"[^>]*>/);
assert.ok(viewBtn, '모달에 발급된 인증서 보기 버튼이 있어야 합니다.');
assert.ok(viewBtn[0].includes('class="alt'), '발급된 인증서 보기 버튼은 닫기와 같은 alt 형태여야 합니다.');
assert.ok(!viewBtn[0].includes('badge-cert-chip'), '발급된 인증서 보기 버튼에 알약 클래스가 없어야 합니다.');
assert.ok(html.includes('data-action="closeBadgeModal">닫기</button>'), '닫기 버튼이 있어야 합니다.');

// --- 4) 증표함 검색 미동작 원인 수정: renderBadges가 ACTIONS에 있다 ---
assert.ok(appSrc.includes('renderBadges: function(){ renderBadges(); }'), 'ACTIONS에 renderBadges가 있어야 검색창·드롭다운이 동작합니다.');
assert.ok(appSrc.includes('renderCertificateVault: function(){ renderCertificateVault(); }'), 'ACTIONS에 renderCertificateVault가 있어야 인증서함 필터가 동작합니다.');
assert.ok(appSrc.includes('setCertVaultSearch: function(){ setCertVaultSearch(); }'), 'ACTIONS에 setCertVaultSearch가 있어야 인증서함 검색이 동작합니다.');

// --- 5) 증표함 책 이름 검색이 동작한다 ---
const bookDefs = run("allBadgeDefs().filter(d=>d.bookIndex!=null)");
assert.ok(bookDefs.length >= 70, '권별 증표가 70개 이상이어야 합니다.');
inputs.badgeBookSearch.value = '미카';
inputs.badgeBookStatus.value = 'all';
const searched = run('filterBookBadges(allBadgeDefs().filter(d=>d.bookIndex!=null))');
assert.ok(searched.length >= 1, '미카 검색 결과가 있어야 합니다.');
assert.ok(searched.every(d => (d.name || '').includes('미카')), '검색 결과는 모두 미카서여야 합니다.');
inputs.badgeBookSearch.value = '창세기';
const genesis = run('filterBookBadges(allBadgeDefs().filter(d=>d.bookIndex!=null))');
assert.equal(genesis.length, 1, '창세기 검색은 1건이어야 합니다.');
assert.equal(genesis[0].name, '창세기', '창세기 검색 결과는 창세기여야 합니다.');
inputs.badgeBookSearch.value = '';
const all = run('filterBookBadges(allBadgeDefs().filter(d=>d.bookIndex!=null))');
assert.equal(all.length, bookDefs.length, '검색어가 없으면 전체가 보여야 합니다.');

// --- 6) 인증서함 검색 + 상태 필터가 동작한다 ---
const certRows = [
  { certificateNo: 'LOGOS-2026-0001', defId: 'book_0', memberName: '김요한', baptismName: '요한', status: 'valid' },
  { certificateNo: 'LOGOS-2026-0002', defId: 'book_1', memberName: '이철희', baptismName: '사도요한', status: 'invalid' },
  { certificateNo: 'LOGOS-2026-0003', defId: 'pentateuch', memberName: '김요한', baptismName: '요한', status: 'reissued' },
];
run('globalThis.__rows = ' + JSON.stringify(certRows) + ';');
inputs.certVaultSearch.value = '김요한';
inputs.certVaultStatus.value = 'all';
let out = run('filterCertRecords(globalThis.__rows)');
assert.equal(JSON.stringify(out.map(r => r.certificateNo)), JSON.stringify(['LOGOS-2026-0001', 'LOGOS-2026-0003']), '회원 이름 검색은 해당 회원의 인증서만 보여야 합니다.');
inputs.certVaultSearch.value = 'LOGOS-2026-0002';
out = run('filterCertRecords(globalThis.__rows)');
assert.equal(JSON.stringify(out.map(r => r.certificateNo)), JSON.stringify(['LOGOS-2026-0002']), '인증번호 검색은 해당 인증서만 보여야 합니다.');
inputs.certVaultSearch.value = '창세기';
out = run('filterCertRecords(globalThis.__rows)');
assert.equal(JSON.stringify(out.map(r => r.certificateNo)), JSON.stringify(['LOGOS-2026-0001']), '권 이름 검색은 해당 권의 인증서만 보여야 합니다.');
inputs.certVaultSearch.value = '';
inputs.certVaultStatus.value = 'invalid';
out = run('filterCertRecords(globalThis.__rows)');
assert.equal(JSON.stringify(out.map(r => r.certificateNo)), JSON.stringify(['LOGOS-2026-0002']), '무효 필터는 무효 인증서만 보여야 합니다.');
inputs.certVaultStatus.value = 'reissued';
out = run('filterCertRecords(globalThis.__rows)');
assert.equal(JSON.stringify(out.map(r => r.certificateNo)), JSON.stringify(['LOGOS-2026-0003']), '재발급됨 필터는 재발급된 인증서만 보여야 합니다.');
inputs.certVaultStatus.value = 'all';
out = run('filterCertRecords(globalThis.__rows)');
assert.equal(out.length, 3, '전체 상태는 모두 보여야 합니다.');

// --- 7) 인증서함 검색창·드롭다운이 화면에 있다 ---
assert.ok(html.includes('id="certVaultSearch"'), '인증서함에 검색 입력란이 있어야 합니다.');
assert.ok(html.includes('id="certVaultStatus"'), '인증서함에 상태 드롭다운이 있어야 합니다.');
assert.ok(html.includes('data-input="setCertVaultSearch"'), '인증서함 검색은 디바운스 핸들러로 연결되어야 합니다.');

// --- 8) 통독 현황은 다시 그릴 때 접힘 상태를 유지한다 ---
assert.ok(appSrc.includes("wasOpen('.read-books-details',true)"), '현황 섹션의 이전 펼침 상태를 읽어야 합니다.');
assert.ok(appSrc.includes("booksOpen?' open':''"), '현황 섹션은 이전 상태대로 펼쳐지거나 접혀야 합니다.');
assert.ok(!appSrc.includes('read-books-details mt-10" open'), '현황 섹션에 open이 고정되어 있으면 안 됩니다.');

// --- 9) 닫기는 모달만 닫고 화면을 바꾸지 않는다 ---
const closeFn = badgesSrc.slice(badgesSrc.indexOf('function closeBadgeModal(){'), badgesSrc.indexOf('/* 인증서 삭제'));
assert.ok(!closeFn.includes('openCertificateVaultForDef'), '닫기에서 인증서함으로 자동 이동하면 안 됩니다.');
assert.ok(closeFn.includes("classList.add('hidden')"), '닫기는 모달을 숨겨야 합니다.');
assert.ok(badgesSrc.includes('function openCertificateVaultForDef'), '명시적 이동 함수 자체는 남아 있어야 합니다.');

console.log('vault-search tests: OK (badge classes, modal view button, vault search filters, details state, close stays)');
