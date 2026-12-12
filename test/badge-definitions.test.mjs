import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const context = vm.createContext({
  console,
  store: {},
  jget: (_key, fallback) => fallback,
  isPlainObj: value => !!value && typeof value === 'object' && !Array.isArray(value),
  document: { getElementById: () => null, querySelectorAll: () => [], addEventListener: () => {} },
  window: {},
});
vm.runInContext(fs.readFileSync(new URL('../js/data.js', import.meta.url), 'utf8'), context);
for (const f of ['badge-definitions.js', 'badge-progress.js', 'certificate-issue.js', 'certificate-vault.js', 'certificate-share.js']) {
  vm.runInContext(fs.readFileSync(new URL('../js/' + f, import.meta.url), 'utf8'), context);
}
const bookCount = vm.runInContext('BOOK_BADGE_DEFS.length', context);
const rangeDefs = vm.runInContext('BADGE_DEFS', context);
assert.equal(bookCount, 73, '권별 증표는 가톨릭 성경 73권이어야 합니다.');
const expected = {
  pentateuch: 5,
  history: 16,
  wisdom: 7,
  prophets: 18,
  gospels: 4,
  acts: 1,
  epistles: 21,
  revelation: 1,
  ot: 46,
  nt: 27,
};
for (const [id, count] of Object.entries(expected)) {
  const def = rangeDefs.find(item => item.id === id);
  assert.ok(def, `범위 증표 정의 누락: ${id}`);
  const actual = def.range ? def.range[1] - def.range[0] + 1 : 0;
  assert.equal(actual, count, `${id} 범위의 성경 권수가 맞지 않습니다.`);
}
assert.equal(rangeDefs.length, 15, '범위·계획 증표의 개수를 확인하세요. (v177: 성경통독 40주간 주간 마스터·완주 2개 추가)');
assert.equal(vm.runInContext("badgeCertificateKind({bookIndex:0})", context), '권별 완독 인증서');
assert.equal(vm.runInContext("badgeCertificateKind({range:[0,4]})", context), '범위 완독 인증서');
assert.equal(vm.runInContext("badgeCertificateKind({planComplete:true})", context), '통독 계획 완주 인증서');
assert.equal(vm.runInContext("badgeCertificateKind({books:'all'})", context), '전체 성경 특별 인증서');
const issued = vm.runInContext("makeBadgeCertificateNo('book_0','2026-12-02T12:00:00Z',{bookIndex:0,id:'book-0'})", context);
const certificateNo = (issued && issued.certificateNo) ? issued.certificateNo : issued;
assert.match(String(certificateNo), /^LOGOS-2026-\d{4,}$/);
assert.equal(vm.runInContext(`parseCertificateNo('${certificateNo}').valid`, context), true, '새 형식 인증번호는 파싱에서 유효해야 합니다.');
assert.equal(typeof issued.seq, 'number');
console.log('badge definitions tests: OK (73 books; Catholic book ranges verified)');
assert.equal(vm.runInContext("certificateVaultCategory({bookIndex:0})", context), 'book');
assert.equal(vm.runInContext("certificateVaultCategory({books:'all'})", context), 'range', '전체 성경 인증서는 범위 인증서함에 보관합니다.');
assert.equal(vm.runInContext("certificateVaultCategory({range:[0,4]})", context), 'range');
assert.equal(vm.runInContext("certificateRecordCategory({defId:'book_0',category:'range'})", context), 'book', '기존 권별 인증서는 권별 보관함으로 자동 분류해야 합니다.');
assert.equal(vm.runInContext("certificateRecordCategory({defId:'pentateuch',category:'book'})", context), 'range', '기존 범위 인증서는 범위 보관함으로 자동 분류해야 합니다.');
