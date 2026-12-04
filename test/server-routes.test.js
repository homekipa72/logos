'use strict';
// server.js 라우트 회귀 테스트: 계정 삭제 API가 405가 아닌 핸들러로 전달되는지 확인
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const path = require('node:path');

const port = 3200 + Math.floor(Math.random() * 500);
const child = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], {
  env: { ...process.env, PORT: String(port), SUPABASE_URL: '', SUPABASE_ANON_KEY: '', SUPABASE_SERVICE_ROLE_KEY: '' },
  stdio: 'ignore'
});

async function waitReady() {
  for (let i = 0; i < 40; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/health`); if (r.ok) return; } catch (_) {}
    await new Promise(r => setTimeout(r, 100));
  }
  throw new Error('server did not start');
}

(async () => {
  try {
    await waitReady();
    const base = `http://127.0.0.1:${port}`;
    const del = await fetch(base + '/api/account-delete', { method: 'POST' });
    assert.notStrictEqual(del.status, 405, 'POST /api/account-delete must reach the handler');
    assert.strictEqual(del.status, 500, 'without Supabase env the handler reports incomplete configuration');
    const get = await fetch(base + '/api/account-delete');
    assert.strictEqual(get.status, 405, 'GET must be rejected by the handler');
    const other = await fetch(base + '/', { method: 'POST' });
    assert.strictEqual(other.status, 405, 'static routes stay GET/HEAD only');
    console.log('server route tests: OK');
  } finally { child.kill(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
