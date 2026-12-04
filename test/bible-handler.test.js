'use strict';
// /api/bible 핸들러: 두 번째 요청은 원문 사이트를 다시 호출하지 않고 캐시에서 응답해야 합니다.
const assert = require('node:assert/strict');
let calls = 0;
global.fetch = async () => { calls += 1; return { ok: true, status: 200, text: async () => '<html>창세기 1장</html>' }; };
const handler = require('../api/bible');

function mockRes() {
  const res = { headers: {}, statusCode: 200, body: undefined };
  res.setHeader = (k, v) => { res.headers[k] = v; };
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (v) => { res.body = v; return res; };
  res.send = (v) => { res.body = v; return res; };
  res.end = () => res;
  return res;
}
const req = () => ({ method: 'GET', headers: {}, socket: { remoteAddress: '127.0.0.1' }, query: { book: 'Gn', chapter: '1' } });

(async () => {
  const first = mockRes(); await handler(req(), first);
  const second = mockRes(); await handler(req(), second);
  assert.equal(first.statusCode, 200);
  assert.equal(first.headers['X-Logos-Cache'], 'MISS');
  assert.equal(second.headers['X-Logos-Cache'], 'HIT');
  assert.equal(calls, 1, 'upstream fetched once');
  const bad = mockRes(); await handler({ ...req(), query: { book: 'Gn', chapter: '0' } }, bad);
  assert.equal(bad.statusCode, 400);
  console.log('bible handler tests: OK (cache hit, validation)');
})().catch((e) => { console.error(e); process.exitCode = 1; });
