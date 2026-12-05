'use strict';
/**
 * 인증서 발급 회귀 테스트 (브라우저 없이 실행)
 * - 발급 조건은 통독 기록 기준이다. 증표만 있고 통독 기록이 없으면 발급되지 않는다.
 *   (plans는 isBadgeComplete 안에서 계획 완료 기록이 없을 때 증표로 떨어진다.)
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
['js/data.js', 'js/certificate-assets.js', 'js/badges.js'].forEach(f => vm.runInContext(read(f), ctx));
const run = code => vm.runInContext(code, ctx);
const book0 = () => run("allBadgeDefs().find(d=>d.id==='book_0')");

run("ensureBadgeState()");
// 창세기 50장 통독 기록 + 증표 + 모달 상태(발급 직전)를 심는다.
const genesis = {};
for (let c = 1; c <= 50; c++) genesis['0:' + c] = true;
run('chapterRead = ' + JSON.stringify(genesis));
run("badgeAwards={book_0:{count:1,firstAt:'2026-11-30T09:00:00.000Z',lastAt:'2026-11-30T09:00:00.000Z'}}");
run("currentBadgeShare={def:allBadgeDefs().find(d=>d.id==='book_0'),count:1,award:{count:1},mode:'badge'}");

// 1) 통독 기록이 있으면 발급된다. 로그인하지 않았으면 회원 계정은 비워 둔다.
assert.equal(run("isBadgeComplete(allBadgeDefs().find(d=>d.id==='book_0'))"), true, 'Genesis fully read must complete book_0');
run("issueCertificateFromBadge()");
let records = run("Object.values(certificateRecords)");
assert.equal(records.length, 1, 'one certificate must be issued');
assert.equal(records[0].defId, 'book_0');
assert.equal(records[0].memberId, '', 'local issue must not invent an account id');
assert.equal(records[0].memberEmail, '', 'local issue must not invent an account email');

// 2) 로그인 계정이 있으면 새 기록에 회원 계정 id·이메일을 남긴다.
ctx.window.cloudAccount = { user: { id: 'user-1', email: 'admin@example.com' } };
run("issueCertificateFromBadge()");
records = run("Object.values(certificateRecords)");
assert.equal(records.length, 2, 'second issue must create a second record');
const second = records.find(r => r.count === 2);
assert.equal(second.memberId, 'user-1', 'logged-in issue must record the account id');
assert.equal(second.memberEmail, 'admin@example.com', 'logged-in issue must record the account email');

// 3) 발급 중 재진입은 무시한다 (잠금).
run("issuingCertificate=true");
run("issueCertificateFromBadge()");
assert.equal(run("Object.values(certificateRecords).length"), 2, 're-entry during issue must not create a record');
run("issuingCertificate=false");

// 4) 통독 기록이 없으면 증표만으로는 발급되지 않는다.
run("chapterRead={}");
assert.equal(run("isBadgeComplete(allBadgeDefs().find(d=>d.id==='book_0'))"), false, 'award alone must not complete book_0');
run("issueCertificateFromBadge()");
assert.equal(run("Object.values(certificateRecords).length"), 2, 'award alone must not issue a certificate');

console.log('certificate-issue tests: OK (reading-record gate, account id on record, issue lock)');
