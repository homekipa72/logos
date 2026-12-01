'use strict';
const assert = require('node:assert/strict');
const { createCache, createRateLimiter } = require('../api/_cache');

// TTL·용량 제한
const c = createCache({ ttlMs: 50, max: 2 });
c.set('a', 1); c.set('b', 2); c.set('c', 3);
assert.equal(c.get('a'), undefined, 'oldest entry evicted');
assert.equal(c.get('c'), 3);
setTimeout(() => {
  assert.equal(c.get('c'), undefined, 'expired entry removed');

  // 요청 제한
  const allow = createRateLimiter({ limit: 2, windowMs: 1000 });
  const req = { headers: { 'x-forwarded-for': '1.2.3.4, 5.6.7.8' }, socket: {} };
  assert.equal(allow(req).ok, true);
  assert.equal(allow(req).ok, true);
  const third = allow(req);
  assert.equal(third.ok, false);
  assert.ok(third.retryAfter >= 1);
  assert.equal(allow({ headers: { 'x-forwarded-for': '9.9.9.9' }, socket: {} }).ok, true, 'other IP unaffected');
  console.log('api cache/rate-limit tests: OK');
}, 80);
