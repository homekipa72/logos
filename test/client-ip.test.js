'use strict';
const assert = require('node:assert/strict');
const { clientIp } = require('../api/_cache.js');

function withEnv(env, fn) {
  const prev = { ...process.env };
  for (const [k, v] of Object.entries(env)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  try { return fn(); }
  finally {
    for (const k of Object.keys(process.env)) {
      if (!(k in prev)) delete process.env[k];
    }
    Object.assign(process.env, prev);
  }
}

// 기본: XFF 무시, 소켓만
withEnv({ TRUST_PROXY: '0', VERCEL: undefined }, () => {
  delete process.env.VERCEL;
  delete process.env.VERCEL_ENV;
  process.env.TRUST_PROXY = '0';
  const ip = clientIp({
    headers: { 'x-forwarded-for': '1.2.3.4, 10.0.0.1' },
    socket: { remoteAddress: '9.9.9.9' }
  });
  assert.equal(ip, '9.9.9.9');
});

// TRUST_PROXY=1: XFF 첫 값
withEnv({ TRUST_PROXY: '1' }, () => {
  const ip = clientIp({
    headers: { 'x-forwarded-for': '1.2.3.4, 10.0.0.1' },
    socket: { remoteAddress: '9.9.9.9' }
  });
  assert.equal(ip, '1.2.3.4');
});

// 플랫폼 헤더 우선
withEnv({ TRUST_PROXY: '1' }, () => {
  const ip = clientIp({
    headers: {
      'cf-connecting-ip': '8.8.8.8',
      'x-forwarded-for': '1.2.3.4'
    },
    socket: { remoteAddress: '9.9.9.9' }
  });
  assert.equal(ip, '8.8.8.8');
});

// IPv6-mapped
withEnv({ TRUST_PROXY: '0' }, () => {
  const ip = clientIp({
    headers: {},
    socket: { remoteAddress: '::ffff:192.168.1.1' }
  });
  assert.equal(ip, '192.168.1.1');
});

console.log('client-ip tests: OK');
