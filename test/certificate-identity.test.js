'use strict';
/**
 * 인증서 성명(회원 이름·세례명) 동기화 회귀 테스트 (브라우저 없이 실행)
 * 새 모델 (2026-12-04): 이름 입력 장소는 환경 설정 '나의 정보'와 증표 상세 모달뿐이다.
 * 인증서함에는 입력란이 없다 (보기만 하는 화면).
 * - updateVaultCertificateIdentity()는 빈 입력란으로 저장된 성명을 지우면 안 된다.
 * - 설정에서 입력해도, 모달에서 입력해도 저장값에 반영된다.
 * - syncSettingsIdentity()는 설정 입력란에 저장된 이름을 채운다.
 */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

const inputs = {
  settingsMemberName: { value: '' },
  settingsMemberBaptism: { value: '' },
  badgeIssueName: { value: '' },
  badgeIssueBaptism: { value: '' },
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

// 1) 모달·설정 입력란이 모두 비어 있어도 저장된 이름이 지워지면 안 된다.
run("updateVaultCertificateIdentity()");
assert.equal(run("store.badgeCertificateName"), '김요한', '빈 입력란이 저장된 이름을 지우면 안 됩니다.');
assert.equal(run("store.badgeCertificateBaptismName"), '요한');
assert.equal(inputs.badgeIssueName.value, '김요한', '모달 입력란에는 저장된 이름이 채워져야 합니다.');
assert.equal(inputs.settingsMemberName.value, '김요한', '설정 입력란에는 저장된 이름이 채워져야 합니다.');
assert.equal(run("storedCertificateIdentity().memberName"), '김요한', '발급 시 성명이 있어야 합니다.');

// 2) 설정에서 입력하면 저장값이 따라간다 (입력 중인 칸 우선).
inputs.settingsMemberName.value = '박철수';
doc.activeElement = inputs.settingsMemberName;
run("updateVaultCertificateIdentity()");
assert.equal(run("store.badgeCertificateName"), '박철수', '설정에서 입력한 이름이 저장되어야 합니다.');
assert.equal(inputs.badgeIssueName.value, '박철수', '모달 입력란도 같은 이름으로 동기화되어야 합니다.');
assert.equal(run("storedCertificateIdentity().memberName"), '박철수', '발급 시 설정에서 입력한 이름이 쓰여야 합니다.');
inputs.settingsMemberBaptism.value = '바오로';
doc.activeElement = inputs.settingsMemberBaptism;
run("updateVaultCertificateIdentity()");
assert.equal(run("store.badgeCertificateBaptismName"), '바오로', '설정에서 입력한 세례명이 저장되어야 합니다.');

// 3) 모달에서 입력하면 저장값이 따라간다.
inputs.badgeIssueName.value = '이영희';
doc.activeElement = inputs.badgeIssueName;
run("updateVaultCertificateIdentity()");
assert.equal(run("store.badgeCertificateName"), '이영희', '모달에서 입력한 이름이 저장되어야 합니다.');
assert.equal(inputs.settingsMemberName.value, '이영희', '설정 입력란도 같은 이름으로 동기화되어야 합니다.');
inputs.badgeIssueBaptism.value = '마리아';
doc.activeElement = inputs.badgeIssueBaptism;
run("updateVaultCertificateIdentity()");
assert.equal(run("store.badgeCertificateBaptismName"), '마리아', '모달에서 입력한 세례명이 저장되어야 합니다.');

// 4) syncSettingsIdentity()는 설정 입력란을 저장값으로 채운다.
inputs.settingsMemberName.value = '';
inputs.settingsMemberBaptism.value = '';
doc.activeElement = null;
run("syncSettingsIdentity()");
assert.equal(inputs.settingsMemberName.value, '이영희', '설정 화면을 열면 저장된 이름이 보여야 합니다.');
assert.equal(inputs.settingsMemberBaptism.value, '마리아');

// 5) 인증서함에는 입력란이 없다 (정적 확인).
const html = read('index.html');
assert.ok(!html.includes('id="vaultCertificateName"'), '인증서함에 이름 입력란이 없어야 합니다.');
assert.ok(!html.includes('id="vaultCertificateBaptismName"'), '인증서함에 세례명 입력란이 없어야 합니다.');
assert.ok(!html.includes('id="certificateIdentityCard"'), '인증서함의 인증자 정보 카드가 없어야 합니다.');
assert.ok(html.includes('id="settingsMemberName"'), '환경 설정에 성명 입력란이 있어야 합니다.');
assert.ok(html.includes('id="settingsMemberBaptism"'), '환경 설정에 세례명 입력란이 있어야 합니다.');

console.log('certificate-identity tests: OK (빈 입력란 이름 지우기 방지, 설정/모달 입력 반영, 보관함 입력란 없음)');
