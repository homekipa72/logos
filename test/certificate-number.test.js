'use strict';
/**
 * 인증번호 형식·유일성 회귀 테스트 (브라우저 없이 실행, 실제 인증서 모듈을 vm으로 로드)
 * - 새 형식: LOGOS-{YYYY}-{NNNN} (2026-12-04~). 연도 + 전역 순번(certificateSeq_v1).
 * - 구 형식 LOG-{CAT}-{SCOPE}-{YYYYMMDD}-{SEQ4}-{RAND4}-{CHK}도 기존 기록용으로 계속 유효하다.
 * - 기존 기록의 번호는 바꾸지 않는다 (마이그레이션 없음).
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
  document: { getElementById: () => null, querySelectorAll: () => [], addEventListener: () => {}, activeElement: null },
  window: {},
  chapterRead: {},
});
['js/data.js', 'js/certificate-assets.js', 'js/badge-definitions.js', 'js/badge-progress.js', 'js/certificate-issue.js', 'js/certificate-vault.js', 'js/certificate-share.js'].forEach(f => vm.runInContext(read(f), ctx));
const run = code => vm.runInContext(code, ctx);

run("ensureBadgeState()");

// 1) 새 형식: 연도 + 0 채움 전역 순번
const first = run("makeBadgeCertificateNo('book_0','2026-12-03T09:00:00.000Z')");
assert.equal(first.certificateNo, 'LOGOS-2026-0001', '첫 발급은 LOGOS-2026-0001이어야 합니다.');
assert.equal(first.seq, 1);
const second = run("makeBadgeCertificateNo('book_1','2026-12-03T09:00:00.000Z')");
assert.equal(second.certificateNo, 'LOGOS-2026-0002', '순번은 전역으로 증가해야 합니다.');
assert.notEqual(first.certificateNo, second.certificateNo);

// 2) 발급 연도가 바뀌면 연도 구간이 바뀐다 (순번은 계속 이어진다)
const nextYear = run("makeBadgeCertificateNo('book_2','2027-01-05T09:00:00.000Z')");
assert.equal(nextYear.certificateNo, 'LOGOS-2027-0003');

// 3) 새 형식 파싱
const parsedNew = run("parseCertificateNo('LOGOS-2026-0001')");
assert.equal(parsedNew.valid, true);
assert.equal(parsedNew.format, 'new');
assert.equal(parsedNew.year, '2026');
assert.equal(parsedNew.seq, '0001');

// 4) 구 형식도 계속 유효하다 (체크 문자 포함)
const chk = run("certificateCheckChar('B-GN-20261203-0007-A3F2')");
const legacy = 'LOG-B-GN-20261203-0007-A3F2-' + chk;
const parsedLegacy = run(`parseCertificateNo('${legacy}')`);
assert.equal(parsedLegacy.valid, true, '구 형식은 기존 기록용으로 계속 유효해야 합니다.');
assert.equal(parsedLegacy.format, 'legacy');
assert.equal(parsedLegacy.category, 'B');
assert.equal(parsedLegacy.scope, 'GN');
assert.equal(parsedLegacy.ymd, '20261203');
assert.equal(parsedLegacy.seq, '0007');

// 5) 구 형식 체크 문자 불일치
const badChk = chk === 'K' ? 'M' : 'K';
assert.equal(run(`parseCertificateNo('LOG-B-GN-20261203-0007-A3F2-${badChk}').valid`), false);

// 6) 형식 오류
assert.equal(run("parseCertificateNo('LOG-20261203-ABCDEF').valid"), false);
assert.equal(run("parseCertificateNo('LOGOS-26-1').valid"), false);
assert.equal(run("parseCertificateNo('').valid"), false);

console.log('certificate-number tests: OK (새 형식 LOGOS-YYYY-NNNN, 구 형식 호환)');
