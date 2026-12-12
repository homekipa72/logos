'use strict';
/**
 * 말씀의 길 보관함 분리·관리자 인증번호·인증서 삭제 단위 테스트 (브라우저 없이 실행)
 * - defEraId: 86개 증표가 8개 성경 시대 탭에 빠짐없이 분류되는지 (ot/nt/chrono/all/plans는 전체 탭 전용)
 * - badgesForEra: 각 시대 안에서 범위 증표가 먼저, 권별 증표가 그 다음인지
 * - 인증서 상태: 무효화(기록 유지)·재발급(새 번호, 기존은 재발급됨)
 * - 삭제: 모달 삭제 확인 시 pathCertificates_v1에서 해당 기록만 제거되는지
 */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

const ctx = vm.createContext({
  console,
  store: {},
  jget: (_k, fallback) => fallback,
  isPlainObj: v => !!v && typeof v === 'object' && !Array.isArray(v),
  document: { getElementById: () => null, querySelectorAll: () => [], addEventListener: () => {} },
  window: {},
  chapterRead: {},
});
['js/data.js', 'js/certificate-assets.js', 'js/badge-definitions.js', 'js/badge-progress.js', 'js/certificate-issue.js', 'js/certificate-vault.js', 'js/certificate-share.js'].forEach(f => vm.runInContext(read(f), ctx));
const run = code => vm.runInContext(code, ctx);

// 1) 시대 분류: 88개 증표 전부 (v177: 성경통독 40주간 2개 추가, 시대 미분류)
const defs = run('allBadgeDefs()');
assert.equal(defs.length, 88, '증표는 88개여야 합니다.');
const eraIds = run('CERT_ERAS.map(e=>e.id)');
assert.equal(JSON.stringify(eraIds), JSON.stringify(['all', 'pentateuch', 'history', 'wisdom', 'prophets', 'gospels', 'acts', 'epistles', 'revelation']));
const eraOf = {};
for (const d of defs) {
  const era = run(`defEraId({id:${JSON.stringify(d.id)},bookIndex:${d.bookIndex == null ? 'null' : d.bookIndex},range:${d.range ? JSON.stringify(d.range) : 'null'},books:${d.books ? JSON.stringify(d.books) : 'null'},planComplete:${!!d.planComplete}})`);
  eraOf[d.id] = era;
}
// 8개 시대 탭에 들어가는 증표: 권별 73 + 범위 8 = 81개. 'all' 증표는 전체 탭(era 'all')에 속한다.
// ot/nt/chrono/plans 4개는 어느 시대에도 속하지 않아 전체 탭에서만 보인다(null).
const classified = Object.values(eraOf).filter(Boolean);
assert.equal(classified.length, 82, '시대 분류되는 증표는 82개여야 합니다(권별 73 + 범위 8 + 전체 1).');
assert.equal(Object.values(eraOf).filter(e => e === null).length, 6, '시대 미분류 증표는 6개여야 합니다.');
for (const id of ['ot', 'nt', 'chrono', 'plans', 'weekly-master', 'program40-complete']) assert.equal(eraOf[id], null, `${id}는 전체 탭 전용이어야 합니다.`);
assert.equal(eraOf['all'], 'all', '전체 성경 인증서는 전체 탭에 속해야 합니다.');
// 시대별 개수: 범위 1 + 권별 수
const expectedEraCount = { pentateuch: 6, history: 17, wisdom: 8, prophets: 19, gospels: 5, acts: 2, epistles: 22, revelation: 2 };
for (const [era, count] of Object.entries(expectedEraCount)) {
  assert.equal(classified.filter(e => e === era).length, count, `${era} 시대 증표 수`);
}

// 2) badgesForEra: 범위 먼저, 권별 다음 (권별은 bookIndex 순)
for (const era of Object.keys(expectedEraCount)) {
  const list = run(`badgesForEra('${era}').map(d=>d.id)`);
  assert.equal(list.length, expectedEraCount[era], `${era} 목록 수`);
  const rangeCount = list.filter(id => !id.startsWith('book_')).length;
  assert.equal(rangeCount, 1, `${era}에는 범위 증표가 1개여야 합니다.`);
  assert.ok(!list[0].startsWith('book_'), `${era} 목록의 첫 항목은 범위 증표여야 합니다.`);
  const books = list.filter(id => id.startsWith('book_'));
  const idxs = books.map(id => Number(id.slice(5)));
  assert.equal(JSON.stringify(idxs), JSON.stringify([...idxs].sort((a, b) => a - b)), `${era} 권별 증표는 bookIndex 순이어야 합니다.`);
}
assert.equal(run("badgesForEra('all').length"), 88, '전체 탭은 88개 전부여야 합니다.');
assert.ok(!run("badgesForEra('all')[0].id").startsWith('book_'), '전체 탭의 첫 항목은 범위 증표여야 합니다.');

// 3) 인증서 상태 관리 (관리자용): 무효화·재발급
// ensureBadgeState()를 먼저 호출해 상태를 초기화한 뒤 테스트 기록을 심는다.
// (setCertificateStatus/reissueCertificateRecord 내부에서 ensureBadgeState가 다시 로드하지 않게 한다.)
run("ensureBadgeState()");
run(`certificateRecords['LOG-TEST-0001']={certificateNo:'LOG-TEST-0001',defId:'book_0',count:1,seq:1,issuedAt:'2026-12-01T00:00:00.000Z',completedAt:'2026-12-01T00:00:00.000Z',kind:'권별 완독 인증서',category:'book',title:'창세기 완독 인증',memberName:'이철희',baptismName:'사도요한',immutable:true}`);
assert.equal(run("certificateStatus(certificateRecords['LOG-TEST-0001'])"), 'valid', '기본 상태는 유효입니다.');
assert.equal(run("certificateStatusLabel('invalid')"), '무효');
assert.equal(run("setCertificateStatus('LOG-TEST-0001','invalid')"), true);
assert.equal(run("certificateRecords['LOG-TEST-0001'].status"), 'invalid', '무효화해도 기록은 남아야 합니다.');
assert.equal(run("certificateStatus(certificateRecords['LOG-TEST-0001'])"), 'invalid');
// 무효화된 기록을 재발급하면 새 번호가 생기고 기존은 재발급됨 상태가 된다.
run("setCertificateStatus('LOG-TEST-0001','valid')");
const newNo = run("reissueCertificateRecord('LOG-TEST-0001')");
assert.ok(newNo && newNo !== 'LOG-TEST-0001', '재발급하면 새 인증번호가 생겨야 합니다.');
assert.equal(run("certificateRecords['LOG-TEST-0001'].status"), 'reissued', '기존 기록은 재발급됨 상태가 되어야 합니다.');
assert.equal(run(`certificateRecords[${JSON.stringify(newNo)}].status`), 'valid', '새 기록은 유효해야 합니다.');
assert.equal(run(`certificateRecords[${JSON.stringify(newNo)}].reissuedFrom`), 'LOG-TEST-0001');
assert.equal(run(`certificateRecords[${JSON.stringify(newNo)}].memberName`), '이철희', '재발급해도 회원 이름은 유지되어야 합니다.');
assert.equal(run("setCertificateStatus('LOG-NOPE','invalid')"), false, '없는 번호는 무효화할 수 없습니다.');
assert.equal(run("reissueCertificateRecord('LOG-NOPE')"), null);

// 4) 삭제 확인 흐름: 모달에서 삭제하면 해당 기록만 제거된다.
// (DOM이 없는 테스트 환경에서는 closeBadgeModal/renderCertificateVault가 early-return 한다.)
run("currentBadgeShare={def:{id:'book_0'},count:1,award:{},mode:'certificate',certificateNo:'LOG-TEST-0001'}");
run("confirmDeleteCertificateRecord()");
assert.equal(run("certificateRecords['LOG-TEST-0001']"), undefined, '삭제한 기록은 제거되어야 합니다.');
assert.ok(run(`certificateRecords[${JSON.stringify(newNo)}]`), '삭제하지 않은 재발급 기록은 남아 있어야 합니다.');

// 5) 탭 전환 무한 재귀 회귀 테스트
// renderBadges()는 setRecognitionTab()을 부르고, setRecognitionTab()은 다시 renderBadges()를
// 부른다. 같은 탭이면 다시 그리지 않아야 하며, 그렇지 않으면
// RangeError: Maximum call stack size exceeded로 E2E 4건이 실패한다.
// (DOM이 없는 테스트 환경에서는 그리드 조회가 early-return 하므로 탭 전환 경로만 검사한다.)
run("renderBadges()");
run("setRecognitionTab('badges')");
run("setRecognitionTab('certificates')");
run("setRecognitionTab('badges')");
run("renderBadges()");
assert.equal(run("recognitionTab"), 'badges', '마지막 탭은 증표함이어야 합니다.');

console.log('vault-admin tests: OK (시대 탭 81개 분류, 범위-권별 순서, 무효화·재발급, 삭제, 탭 전환 무한 재귀 방지)');
