'use strict';
/**
 * 인증번호 관리 관리자 전용 회귀 테스트 (브라우저 없이 실행)
 * - openCertAdmin()은 cloudAccount.isAdmin이 아니면 view를 부르지 않고 토스트를 띄운다.
 * - 관리자면 view('certAdmin')를 부른다.
 * - js/navigation.js의 view()에도 certAdmin 검사가 있어야 한다 (정적 확인).
 */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

// 1) view() 검사 (정적): 'admin' 검사와 같은 패턴으로 certAdmin 검사도 있어야 한다.
const appSrc = read('js/navigation.js');
assert.match(appSrc, /id==='certAdmin'&&!\(window\.cloudAccount&&window\.cloudAccount\.isAdmin\)/, 'view() must gate certAdmin like admin');
assert.match(appSrc, /id==='admin'&&!\(window\.cloudAccount&&window\.cloudAccount\.isAdmin\)/, 'view() must still gate admin');

// 2) openCertAdmin() 동작 검사 (vm + 스텁)
const viewCalls = [];
const toastCalls = [];
const ctx = vm.createContext({
  console,
  document: { getElementById: () => null, querySelectorAll: () => [], addEventListener: () => {} },
  window: { cloudAccount: { isAdmin: false } },
  view: id => { viewCalls.push(id); },
  toast: msg => { toastCalls.push(msg); },
});
vm.runInContext(read('js/cert-admin.js'), ctx);
const run = code => vm.runInContext(code, ctx);

// 관리자 아님: view를 부르지 않고 권한 토스트를 띄운다.
run("window.openCertAdmin()");
assert.deepEqual(viewCalls, [], 'non-admin must not open certAdmin');
assert.equal(toastCalls.length, 1, 'non-admin must see a toast');
assert.match(toastCalls[0], /관리자 화면 권한이 필요합니다/, 'toast must say admin permission is required');

// 관리자: view('certAdmin')를 부른다.
ctx.window.cloudAccount = { isAdmin: true };
run("window.openCertAdmin()");
assert.deepEqual(viewCalls, ['certAdmin'], 'admin must open certAdmin');

// 3) 인증서함 진입 버튼은 관리자만 보인다: updateAccountUI가 토글해야 한다.
const cloudSrc = read('js/cloud-account.js');
assert.match(cloudSrc, /certAdminVaultButton/, 'updateAccountUI must toggle the vault certAdmin button');
const html = read('index.html');
assert.match(html, /id="certAdminVaultButton"/, 'vault certAdmin button must have an id');
assert.match(html, /class="alt small hidden" id="certAdminVaultButton"/, 'vault certAdmin button must start hidden like adminNavButton');

console.log('cert-admin-gate tests: OK (view gate, openCertAdmin gate, vault button hidden for non-admin)');
