'use strict';
/**
 * Node-level smoke (Playwright 대체): 서버 기동, 정적 자산, CSP, data-action 마크업을 검사합니다.
 * 브라우저 클릭 경로는 test/ui-smoke.spec.js 에서 Playwright로 검증합니다.
 */
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const root = path.join(__dirname, '..');
const PORT = 3099;
const BASE = `http://127.0.0.1:${PORT}`;

function wait(ms) { return new Promise(r => setTimeout(r, ms)); }

async function fetchText(url) {
  const res = await fetch(url);
  const text = await res.text();
  return { res, text };
}

async function main() {
  const child = spawn(process.execPath, ['server.js'], {
    cwd: root,
    env: { ...process.env, PORT: String(PORT) },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let boot = '';
  child.stdout.on('data', d => { boot += d; });
  child.stderr.on('data', d => { boot += d; });

  try {
    for (let i = 0; i < 30; i++) {
      try {
        const r = await fetch(`${BASE}/health`);
        if (r.ok) break;
      } catch (_) {}
      await wait(100);
    }

    const health = await fetch(`${BASE}/health`);
    assert.equal(health.status, 200, 'health');

    for (const asset of [
      '/js/navigation.js', '/js/dialogs.js', '/js/verse-selection.js', '/js/verse-shelf.js', '/js/verse-note.js', '/js/home.js', '/js/read-preview.js', '/js/pwa-install.js', '/js/app.js', '/js/plans-domain.js', '/js/plans-storage.js', '/js/plans-ui.js', '/js/reader.js', '/js/notes.js', '/js/cards.js', '/js/calendar.js', '/js/missa.js', '/js/backup.js',
      '/js/storage.js', '/js/guide.js', '/js/cloud-core.js', '/js/cloud-sync.js', '/js/cloud-auth.js', '/js/cloud-admin.js', '/js/cloud-account.js', '/css/base.css', '/css/missa.css', '/css/overlays.css', '/css/theme.css', '/css/stats.css', '/css/vaults.css', '/css/home.css', '/css/read.css', '/css/read-text.css', '/css/buttons.css', '/css/utilities.css', '/css/guide.css', '/css/cert-map.css', '/'
    ]) {
      const r = await fetch(`${BASE}${asset}`);
      assert.equal(r.status, 200, asset + ' status');
    }

    const home = await fetch(BASE + '/');
    const csp = home.headers.get('content-security-policy') || '';
    assert.match(csp, /script-src 'self'/);
    assert.doesNotMatch(csp, /script-src[^;]*'unsafe-inline'/);
    assert.match(csp, /style-src 'self'/);
    assert.doesNotMatch(csp, /style-src[^;]*'unsafe-inline'/);
    assert.doesNotMatch(csp, /cdn\.jsdelivr\.net/, 'CSP에 외부 CDN을 허용하지 않는다');
    assert.doesNotMatch(csp, /(script|connect)-src[^;]*https:\/\/(?!\*\.supabase\.co)[^\s;]*cdn/, 'script/connect-src에 CDN 없음');

    const head = await fetch(BASE + '/', { method: 'HEAD' });
    assert.equal(head.status, 200, 'HEAD / 는 200');
    assert.equal(await head.text(), '', 'HEAD 응답은 본문이 없다');
    assert.match(head.headers.get('content-type') || '', /text\/html/, 'HEAD도 content-type을 돌려준다');

    const html = await home.text();
    assert.doesNotMatch(html, /\sonclick=/);
    assert.doesNotMatch(html, /\sonchange=/);
    assert.doesNotMatch(html, /\soninput=/);
    assert.match(html, /data-action=/);
    assert.match(html, /\/js\/notes\.js/);
    assert.match(html, /\/js\/cards\.js/);
    assert.match(html, /\/js\/missa\.js/);
    assert.match(html, /\/js\/backup\.js/);
    assert.match(html, /\/js\/guide\.js/);
    assert.match(html, /data-v="guide"/);
    assert.match(html, /<section id="guide"/);
    // 9단계: 시작 팝업(환영 모달)을 없앤다. onboarding.js도 없다.
    assert.doesNotMatch(html, /onboardModal/);
    assert.equal(fs.existsSync(path.join(root, 'js/onboarding.js')), false, 'js/onboarding.js가 없어야 한다');

    const app = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');
    assert.doesNotMatch(app, /onclick="/);
    assert.doesNotMatch(app, /onchange="/);

    
    const plansSrc = fs.readFileSync(path.join(root, 'js/plans-storage.js'), 'utf8');
    assert.match(plansSrc, /window\.setPlanChapterDone\s*=/);
    assert.match(plansSrc, /function setPlanChapterDone/);
    const readerSrc = fs.readFileSync(path.join(root, 'js/reader.js'), 'utf8');
    assert.match(readerSrc, /function loadChapter|async function loadChapter|function renderChapter/);
    const appSrc = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');
    const navSrc = fs.readFileSync(path.join(root, 'js/navigation.js'), 'utf8');
    assert.match(navSrc, /function view\(/);
    assert.match(appSrc, /openGuideDestination/);
    assert.match(fs.readFileSync(path.join(root, 'js/guide.js'), 'utf8'), /window\.logosGuideSteps\s*=\s*steps/);

    
    // 모든 클라이언트 JS에서 속성형 onclick= 금지
    const jsRoot = path.join(root, 'js');
    for (const name of fs.readdirSync(jsRoot)) {
      if (!name.endsWith('.js')) continue;
      const src = fs.readFileSync(path.join(jsRoot, name), 'utf8');
      assert.equal((src.match(/onclick\s*=\s*["']/g) || []).length, 0, 'no onclick= in js/' + name);
    }
    assert.match(fs.readFileSync(path.join(root, 'js/plans-storage.js'), 'utf8'), /function\s+persistVerseShelf/);

    console.log('ui-smoke.node: OK (server, CSP, modules, no inline handlers, exports)');
  } finally {
    child.kill('SIGTERM');
    await wait(200);
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
