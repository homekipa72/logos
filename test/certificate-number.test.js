'use strict';
/**
 * 인증번호 형식·유일성·체크문자 단위 테스트
 * badges.js는 브라우저 전역 의존이 있어 번호 로직을 여기서 재현해 검증합니다.
 */
const assert = require('node:assert/strict');

function certificateCheckChar(body) {
  const s = String(body || '');
  let sum = 0;
  for (let i = 0; i < s.length; i++) sum += (s.charCodeAt(i) * (i + 1)) % 97;
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return alphabet[sum % alphabet.length];
}

function parseCertificateNo(no) {
  const s = String(no || '');
  const m = s.match(/^LOG-([BRGPX])-([A-Z0-9]+)-(\d{8})-(\d{4})-([A-F0-9]{4})-([A-Z0-9])$/i);
  if (!m) return { raw: s, valid: false };
  const body = [m[1], m[2], m[3], m[4], m[5]].join('-').toUpperCase();
  const chk = m[6].toUpperCase();
  return {
    raw: s,
    valid: certificateCheckChar(body) === chk,
    category: m[1].toUpperCase(),
    scope: m[2].toUpperCase(),
    ymd: m[3],
    seq: m[4],
    token: m[5].toUpperCase(),
    check: chk
  };
}

function makeNo(cat, scope, ymd, seq, rand) {
  const body = [cat, scope, ymd, seq, rand].join('-');
  return 'LOG-' + body + '-' + certificateCheckChar(body);
}

const a = makeNo('B', 'GN', '20261203', '0001', 'A3F2');
const b = makeNo('R', 'OT', '20261203', '0002', 'B91C');
const g = makeNo('G', 'ALL', '20261203', '0001', 'C01E');

assert.match(a, /^LOG-B-GN-20261203-0001-A3F2-[A-Z0-9]$/);
assert.equal(parseCertificateNo(a).valid, true);
assert.equal(parseCertificateNo(b).category, 'R');
assert.equal(parseCertificateNo(g).scope, 'ALL');

// 체크문자 불일치
const bad = a.slice(0, -1) + (a.endsWith('K') ? 'M' : 'K');
assert.equal(parseCertificateNo(bad).valid, false);

// 형식 오류
assert.equal(parseCertificateNo('LOG-20261203-ABCDEF').valid, false);

// 동일 입력도 seq/rand 다르면 번호 다름
assert.notEqual(
  makeNo('B', 'GN', '20261203', '0001', 'A3F2'),
  makeNo('B', 'GN', '20261203', '0002', 'A3F2')
);

console.log('certificate-number tests: OK (format, check char, categories)');
