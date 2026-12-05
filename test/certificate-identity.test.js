'use strict';
/**
 * 인증서 성명(회원 이름·세례명) 동기화 회귀 테스트 (브라우저 없이 실행)
 * - updateVaultCertificateIdentity()는 빈 입력란으로 저장된 성명을 지우면 안 된다.
 *   인증서함을 열지 않아 보관함 입력란이 비어 있는 상태에서 발급을 누르면
 *   저장된 이름이 지워져 발급이 막혔었다 (E2E 3건 실패 원인).
 * - 입력 중인 칸의 값은 저장값으로 반영된다 (보관함/모달 어느 쪽에서 입력해도).
 */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

const inputs = {
  vaultCertificateName: { value: '' },
  vaultCertificateBaptismName: { value: '' },
  badgeIssueName: { value: '김요한' },
  badgeIssueBaptism: { value: '요한' },
};
const doc = {
  getElementById: id => inputs[id] || null,
  querySelectorAll: () => [],
  addEventListener: () => {},
  activeElement: null,
};
const ctx = vm.createContext({
  console,
  store: { badgeCertificateName: '김요한', badgeCertificateBaptismName: '요한' },
  jget: (_k, fallback) => fallback,
  isPlainObj: v => !!v && typeof v === 'object' && !Array.isArray(v),
  document: doc,
  window: {},
  chapterRead: {},
});
['js/data.js', 'js/certificate-assets.js', 'js/badges.js'].forEach(f => vm.runInContext(read(f), ctx));
const run = code => vm.runInContext(code, ctx);

// 1) 보관함 입력란이 비어 있어도 저장된 이름이 지워지면 안 된다 (E2E 실패 재현).
run("updateVaultCertificateIdentity()");
assert.equal(run("store.badgeCertificateName"), '김요한', '빈 보관함 입력란이 저장된 이름을 지우면 안 됩니다.');
assert.equal(run("store.badgeCertificateBaptismName"), '요한');
assert.equal(inputs.badgeIssueName.value, '김요한', '모달 입력란의 이름도 유지되어야 합니다.');
assert.equal(inputs.vaultCertificateName.value, '김요한', '빈 보관함 입력란에는 저장된 이름이 채워져야 합니다.');
assert.equal(run("storedCertificateIdentity().memberName"), '김요한', '발급 시 성명이 있어야 합니다.');

// 2) 보관함에서 입력하면 저장값이 따라간다 (입력 중인 칸 우선).
inputs.vaultCertificateName.value = '박철수';
doc.activeElement = inputs.vaultCertificateName;
run("updateVaultCertificateIdentity()");
assert.equal(run("store.badgeCertificateName"), '박철수', '보관함에서 입력한 이름이 저장되어야 합니다.');
inputs.vaultCertificateBaptismName.value = '바오로';
doc.activeElement = inputs.vaultCertificateBaptismName;
run("updateVaultCertificateIdentity()");
assert.equal(run("store.badgeCertificateBaptismName"), '바오로', '보관함에서 입력한 세례명이 저장되어야 합니다.');

// 3) 모달에서 입력하면 저장값이 따라간다.
inputs.badgeIssueName.value = '이영희';
doc.activeElement = inputs.badgeIssueName;
run("updateVaultCertificateIdentity()");
assert.equal(run("store.badgeCertificateName"), '이영희', '모달에서 입력한 이름이 저장되어야 합니다.');
inputs.badgeIssueBaptism.value = '마리아';
doc.activeElement = inputs.badgeIssueBaptism;
run("updateVaultCertificateIdentity()");
assert.equal(run("store.badgeCertificateBaptismName"), '마리아', '모달에서 입력한 세례명이 저장되어야 합니다.');

console.log('certificate-identity tests: OK (빈 입력란 이름 지우기 방지, 보관함/모달 입력 반영)');
