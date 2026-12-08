'use strict';
// server.js 라우트 회귀 테스트: 계정 삭제 API가 405가 아닌 핸들러로 전달되는지 확인
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const path = require('node:path');

const serverPath = path.join(__dirname, '..', 'server.js');

function randomPort() {
  return 3200 + Math.floor(Math.random() * 500);
}

function startServer(port) {
  const child = spawn(process.execPath, [serverPath], {
    env: { ...process.env, PORT: String(port), SUPABASE_URL: '', SUPABASE_ANON_KEY: '', SUPABASE_SERVICE_ROLE_KEY: '' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  // 서버가 뜨지 않을 때 원인이 보이도록 자식 출력을 모아 둔다.
  let output = '';
  child.stdout.on('data', (d) => { output += d; });
  child.stderr.on('data', (d) => { output += d; });
  return { child, output: () => output };
}

async function waitReady(port) {
  for (let i = 0; i < 100; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/health`); if (r.ok) return; } catch (_) {}
    await new Promise(r => setTimeout(r, 100));
  }
  throw new Error('server did not start');
}

async function tryPort(port) {
  const { child, output } = startServer(port);
  try {
    await waitReady(port);
    return child;
  } catch (e) {
    const log = output();
    child.kill();
    e.message += ` (port ${port})`;
    if (log) e.message += '\n--- server output ---\n' + log;
    throw e;
  }
}

(async () => {
  let child = null;
  let port = randomPort();
  try {
    try {
      child = await tryPort(port);
    } catch (firstError) {
      // 첫 포트에서 안 뜨면(포트 충돌·느린 시작) 새 포트로 1회만 재시도한다.
      console.error('first attempt failed:', firstError.message);
      port = randomPort();
      child = await tryPort(port);
    }
    const base = `http://127.0.0.1:${port}`;
    const del = await fetch(base + '/api/account-delete', { method: 'POST' });
    assert.notStrictEqual(del.status, 405, 'POST /api/account-delete must reach the handler');
    assert.strictEqual(del.status, 500, 'without Supabase env the handler reports incomplete configuration');
    const get = await fetch(base + '/api/account-delete');
    assert.strictEqual(get.status, 405, 'GET must be rejected by the handler');
    const other = await fetch(base + '/', { method: 'POST' });
    assert.strictEqual(other.status, 405, 'static routes stay GET/HEAD only');
    console.log('server route tests: OK');
  } finally { if (child) child.kill(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
