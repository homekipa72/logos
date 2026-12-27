'use strict';
/**
 * 인증서 발급 회귀 테스트 (브라우저 없이 실행)
 * - 발급 조건은 통독 기록 기준이다. 증표만 있고 통독 기록이 없으면 발급되지 않는다.
 *   (plans는 isBadgeComplete 안에서 계획 완료 기록이 없을 때 증표로 떨어진다.)
 * - 추가 발급 없음: 한 증표당 하나의 인증서만 발급된다. 이미 발급된 대상을 다시
 *   발급하면 새 기록이 생기지 않고 기존 인증서를 연다.
 * - 로그인 계정이 있으면 새 기록에 회원 계정 id·이메일을 남긴다. 없으면 비워 둔다.
 * - 발급 중 재진입은 무시한다 (중복 발급 잠금).
 */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

const ctx = vm.createContext({
  console,
  store: { badgeCertificateName: '김요한', badgeCertificateBaptismName: '요한' },
  jget: (_k, fallback) => fallback,
  isPlainObj: v => !!v && typeof v === 'object' && !Array.isArray(v),
  document: { getElementById: () => null, querySelectorAll: () => [], addEventListener: () => {}, activeElement: null },
  window: {},
  chapterRead: {},
});
['js/data.js', 'js/certificate-assets.js', 'js/badge-definitions.js', 'js/badge-progress.js', 'js/certificate-issue.js', 'js/certificate-vault.js', 'js/certificate-share.js'].forEach(f => vm.runInContext(read(f), ctx));
const run = code => vm.runInContext(code, ctx);
const bookDef = id => run("allBadgeDefs().find(d=>d.id==='" + id + "')");

(async()=>{
run("ensureBadgeState()");
// 창세기 50장 통독 기록 + 증표 + 모달 상태(발급 직전)를 심는다.
const genesis = {};
for (let c = 1; c <= 50; c++) genesis['0:' + c] = true;
run('chapterRead = ' + JSON.stringify(genesis));
run("badgeAwards={book_0:{count:1,firstAt:'2026-11-30T09:00:00.000Z',lastAt:'2026-11-30T09:00:00.000Z'}}");
run("currentBadgeShare={def:allBadgeDefs().find(d=>d.id==='book_0'),count:1,award:{count:1},mode:'badge'}");

// 1) 통독 기록이 있으면 발급된다. 로그인하지 않았으면 회원 계정은 비워 둔다.
assert.equal(run("isBadgeComplete(allBadgeDefs().find(d=>d.id==='book_0'))"), true, 'Genesis fully read must complete book_0');
await run("issueCertificateFromBadge()");
let records = run("Object.values(certificateRecords)");
assert.equal(records.length, 1, 'one certificate must be issued');
assert.equal(records[0].defId, 'book_0');
assert.equal(records[0].memberId, '', 'local issue must not invent an account id');
assert.equal(records[0].memberEmail, '', 'local issue must not invent an account email');
const firstNo = records[0].certificateNo;

// 2) 같은 대상을 다시 발급하면 새 기록이 생기지 않고 기존 인증서를 연다 (추가 발급 없음).
await run("issueCertificateFromBadge()");
records = run("Object.values(certificateRecords)");
assert.equal(records.length, 1, 're-issue of the same def must not create a record');
assert.equal(run("currentBadgeShare.certificateNo"), firstNo, 're-issue must open the existing certificate');

// 2b) 로그인 계정이 있으면 새 기록에 회원 계정 id·이메일을 남긴다 (다른 권으로 확인).
ctx.window.cloudAccount = { user: { id: 'user-1', email: 'admin@example.com' }, issueCertificate: async () => ({certificate_no:'LOGOS-2026-0002'}) };
const exodus = {};
for (let c = 1; c <= 40; c++) exodus['1:' + c] = true;
run('chapterRead = Object.assign(chapterRead, ' + JSON.stringify(exodus) + ')');
run("badgeAwards.book_1={count:1,firstAt:'2026-11-30T09:00:00.000Z',lastAt:'2026-11-30T09:00:00.000Z'}");
run("currentBadgeShare={def:allBadgeDefs().find(d=>d.id==='book_1'),count:1,award:{count:1},mode:'badge'}");
await run("issueCertificateFromBadge()");
records = run("Object.values(certificateRecords)");
assert.equal(records.length, 2, 'a different book must issue a new record');
const second = records.find(r => r.defId === 'book_1');
assert.equal(second.memberId, 'user-1', 'logged-in issue must record the account id');
assert.equal(second.memberEmail, 'admin@example.com', 'logged-in issue must record the account email');

// 3) 발급 중 재진입은 무시한다 (잠금) — 아직 발급 안 된 레위기(27장)로 확인.
const leviticus = {};
for (let c = 1; c <= 27; c++) leviticus['2:' + c] = true;
run('chapterRead = Object.assign(chapterRead, ' + JSON.stringify(leviticus) + ')');
run("badgeAwards.book_2={count:1,firstAt:'2026-11-30T09:00:00.000Z',lastAt:'2026-11-30T09:00:00.000Z'}");
run("currentBadgeShare={def:allBadgeDefs().find(d=>d.id==='book_2'),count:1,award:{count:1},mode:'badge'}");
run("issuingCertificate=true");
await run("issueCertificateFromBadge()");
assert.equal(run("Object.values(certificateRecords).length"), 2, 're-entry during issue must not create a record');
run("issuingCertificate=false");

// 4) 통독 기록이 없으면 증표만으로는 발급되지 않는다 (레위기 기록을 지우고 확인).
run("chapterRead={}");
assert.equal(run("isBadgeComplete(allBadgeDefs().find(d=>d.id==='book_2'))"), false, 'award alone must not complete book_2');
await run("issueCertificateFromBadge()");
assert.equal(run("Object.values(certificateRecords).length"), 2, 'award alone must not issue a certificate');

console.log('certificate-issue tests: OK (reading-record gate, no extra issue, account id on record, issue lock)');

})().catch(e=>{console.error(e);process.exit(1)});
