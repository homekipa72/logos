'use strict';
const assert = require('node:assert/strict');
const { createCache, createRateLimiter, clientIp } = require('../api/_cache');

// TTL·용량 제한
const c = createCache({ ttlMs: 50, max: 2 });
c.set('a', 1); c.set('b', 2); c.set('c', 3);
assert.equal(c.get('a'), undefined, 'oldest entry evicted');
assert.equal(c.get('c'), 3);

// TRUST_PROXY 꺼진 경우: XFF 무시
process.env.TRUST_PROXY = '0';
delete process.env.VERCEL;
delete process.env.VERCEL_ENV;
assert.equal(
  clientIp({ headers: { 'x-forwarded-for': '1.2.3.4' }, socket: { remoteAddress: '10.0.0.1' } }),
  '10.0.0.1',
  'XFF ignored without TRUST_PROXY'
);

setTimeout(() => {
  assert.equal(c.get('c'), undefined, 'expired entry removed');

  // 요청 제한 — 소켓 주소 기준 (기본)
  process.env.TRUST_PROXY = '0';
  const allowSock = createRateLimiter({ limit: 2, windowMs: 1000 });
  const reqA = { headers: { 'x-forwarded-for': '1.2.3.4' }, socket: { remoteAddress: '10.0.0.1' } };
  const reqB = { headers: { 'x-forwarded-for': '9.9.9.9' }, socket: { remoteAddress: '10.0.0.2' } };
  assert.equal(allowSock(reqA).ok, true);
  assert.equal(allowSock(reqA).ok, true);
  assert.equal(allowSock(reqA).ok, false, 'same socket limited');
  assert.equal(allowSock(reqB).ok, true, 'other socket unaffected');

  // TRUST_PROXY 켠 경우: XFF로 구분
  process.env.TRUST_PROXY = '1';
  const allowXff = createRateLimiter({ limit: 2, windowMs: 1000 });
  const x1 = { headers: { 'x-forwarded-for': '1.2.3.4, 5.6.7.8' }, socket: { remoteAddress: '10.0.0.1' } };
  const x2 = { headers: { 'x-forwarded-for': '9.9.9.9' }, socket: { remoteAddress: '10.0.0.1' } };
  assert.equal(allowXff(x1).ok, true);
  assert.equal(allowXff(x1).ok, true);
  assert.equal(allowXff(x1).ok, false);
  assert.equal(allowXff(x2).ok, true, 'other XFF client unaffected when trusted');

  console.log('api cache/rate-limit tests: OK');
}, 80);
