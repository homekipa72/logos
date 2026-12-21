'use strict';

// Run the existing Vercel-compatible API alongside the original static app.
// Account sync is optional; without Supabase environment variables the app remains in guest mode.
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const bibleHandler = require('./api/bible');

const root = __dirname;
const port = Number(process.env.PORT) || 3000;
const missaHandler = require('./api/missa');
const configHandler = require('./api/config');
const accountDeleteHandler = require('./api/account-delete');
const files = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/sw.js', ['sw.js', 'application/javascript; charset=utf-8']],
  ['/manifest.webmanifest', ['manifest.webmanifest', 'application/manifest+json; charset=utf-8']],
  ['/css/base.css', ['css/base.css', 'text/css; charset=utf-8']],
  ['/css/missa.css', ['css/missa.css', 'text/css; charset=utf-8']],
  ['/css/overlays.css', ['css/overlays.css', 'text/css; charset=utf-8']],
  ['/css/theme.css', ['css/theme.css', 'text/css; charset=utf-8']],
  ['/css/stats.css', ['css/stats.css', 'text/css; charset=utf-8']],
  ['/css/vaults.css', ['css/vaults.css', 'text/css; charset=utf-8']],
  ['/css/home.css', ['css/home.css', 'text/css; charset=utf-8']],
  ['/css/read.css', ['css/read.css', 'text/css; charset=utf-8']],
  ['/css/read-text.css', ['css/read-text.css', 'text/css; charset=utf-8']],
  ['/css/buttons.css', ['css/buttons.css', 'text/css; charset=utf-8']],
  ['/css/utilities.css', ['css/utilities.css', 'text/css; charset=utf-8']],
  ['/css/guide.css', ['css/guide.css', 'text/css; charset=utf-8']],
  ['/css/cert-map.css', ['css/cert-map.css', 'text/css; charset=utf-8']],
  ['/css/program-40weeks.css', ['css/program-40weeks.css', 'text/css; charset=utf-8']],
  ['/css/logos-home.css', ['css/logos-home.css', 'text/css; charset=utf-8']],
  ['/css/note-sheet.css', ['css/note-sheet.css', 'text/css; charset=utf-8']],
  ['/js/storage.js', ['js/storage.js', 'application/javascript; charset=utf-8']],
  ['/js/settings-domain.js', ['js/settings-domain.js', 'application/javascript; charset=utf-8']],
  ['/js/settings-ui.js', ['js/settings-ui.js', 'application/javascript; charset=utf-8']],
  ['/js/cloud-core.js', ['js/cloud-core.js', 'application/javascript; charset=utf-8']],
  ['/js/cloud-sync.js', ['js/cloud-sync.js', 'application/javascript; charset=utf-8']],
  ['/js/cloud-auth.js', ['js/cloud-auth.js', 'application/javascript; charset=utf-8']],
  ['/js/cloud-admin.js', ['js/cloud-admin.js', 'application/javascript; charset=utf-8']],
  ['/js/cloud-account.js', ['js/cloud-account.js', 'application/javascript; charset=utf-8']],
  ['/js/data.js', ['js/data.js', 'application/javascript; charset=utf-8']],
  ['/js/extract-verses.js', ['js/extract-verses.js', 'application/javascript; charset=utf-8']],
  ['/js/bible-content.js', ['js/bible-content.js', 'application/javascript; charset=utf-8']],
  ['/js/certificate-assets.js', ['js/certificate-assets.js', 'application/javascript; charset=utf-8']],
  ['/js/certificate-render.js', ['js/certificate-render.js', 'application/javascript; charset=utf-8']],
  ['/js/badge-definitions.js', ['js/badge-definitions.js', 'application/javascript; charset=utf-8']],
  ['/js/badge-progress.js', ['js/badge-progress.js', 'application/javascript; charset=utf-8']],
  ['/js/certificate-issue.js', ['js/certificate-issue.js', 'application/javascript; charset=utf-8']],
  ['/js/certificate-vault.js', ['js/certificate-vault.js', 'application/javascript; charset=utf-8']],
  ['/js/certificate-share.js', ['js/certificate-share.js', 'application/javascript; charset=utf-8']],
  ['/js/cert-admin.js', ['js/cert-admin.js', 'application/javascript; charset=utf-8']],
  ['/js/plans-domain.js', ['js/plans-domain.js', 'application/javascript; charset=utf-8']],
  ['/js/plans-storage.js', ['js/plans-storage.js', 'application/javascript; charset=utf-8']],
  ['/js/plans-ui.js', ['js/plans-ui.js', 'application/javascript; charset=utf-8']],
  ['/js/reader.js', ['js/reader.js', 'application/javascript; charset=utf-8']],
  ['/js/missa.js', ['js/missa.js', 'application/javascript; charset=utf-8']],
  ['/js/backup.js', ['js/backup.js', 'application/javascript; charset=utf-8']],
  ['/js/notes-domain.js', ['js/notes-domain.js', 'application/javascript; charset=utf-8']],
  ['/js/notes.js', ['js/notes.js', 'application/javascript; charset=utf-8']],
  ['/js/cards.js', ['js/cards.js', 'application/javascript; charset=utf-8']],
  ['/js/calendar.js', ['js/calendar.js', 'application/javascript; charset=utf-8']],
  ['/js/worker.js', ['js/worker.js', 'application/javascript; charset=utf-8']],
  ['/js/stats.js', ['js/stats.js', 'application/javascript; charset=utf-8']],
  ['/js/guide.js', ['js/guide.js', 'application/javascript; charset=utf-8']],
  ['/js/router.js', ['js/router.js', 'application/javascript; charset=utf-8']],
  ['/js/navigation.js', ['js/navigation.js', 'application/javascript; charset=utf-8']],
  ['/js/dialogs.js', ['js/dialogs.js', 'application/javascript; charset=utf-8']],
  ['/js/verse-selection.js', ['js/verse-selection.js', 'application/javascript; charset=utf-8']],
  ['/js/verse-shelf.js', ['js/verse-shelf.js', 'application/javascript; charset=utf-8']],
  ['/js/verse-note.js', ['js/verse-note.js', 'application/javascript; charset=utf-8']],
  ['/js/home.js', ['js/home.js', 'application/javascript; charset=utf-8']],
  ['/js/read-preview.js', ['js/read-preview.js', 'application/javascript; charset=utf-8']],
  ['/js/program-40weeks-data.js', ['js/program-40weeks-data.js', 'application/javascript; charset=utf-8']],
  ['/js/program-40weeks.js', ['js/program-40weeks.js', 'application/javascript; charset=utf-8']],
  ['/js/program-40weeks-ui.js', ['js/program-40weeks-ui.js', 'application/javascript; charset=utf-8']],
  ['/js/program-catalog.js', ['js/program-catalog.js', 'application/javascript; charset=utf-8']],
  ['/js/logos-home.js', ['js/logos-home.js', 'application/javascript; charset=utf-8']],
  ['/js/pwa-install.js', ['js/pwa-install.js', 'application/javascript; charset=utf-8']],
  ['/js/app.js', ['js/app.js', 'application/javascript; charset=utf-8']],
  ['/js/vendor/chart.umd.min.js', ['js/vendor/chart.umd.min.js', 'application/javascript; charset=utf-8']],
  ['/js/vendor/supabase.umd.js', ['js/vendor/supabase.umd.js', 'application/javascript; charset=utf-8']],
]);
// CSP 강제 적용. 인라인 이벤트 핸들러는 data-action 위임으로 제거되어 script-src에서 'unsafe-inline'을 제거했습니다.
// style-src에서 'unsafe-inline' 제거 (인라인 style 속성 제거·data-* 적용).
const CSP = "default-src 'self'; script-src 'self' https://www.youtube.com; style-src 'self'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' https://*.supabase.co wss://*.supabase.co; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-src https://www.youtube.com; frame-ancestors 'none'";
const iconTypes = { '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' };

function apiResponse(res) {
  res.status = function (statusCode) { this.statusCode = statusCode; return this; };
  res.json = function (value) {
    this.setHeader('Content-Type', 'application/json; charset=utf-8');
    this.end(JSON.stringify(value));
    return this;
  };
  res.send = function (value) { this.end(value); return this; };
  return res;
}

const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Content-Security-Policy', CSP);
  const url = new URL(req.url, 'http://localhost');

  if (url.pathname === '/health') {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('ok');
    return;
  }
  if (url.pathname === '/api/config') {
    req.query = Object.fromEntries(url.searchParams);
    try { await configHandler(req, apiResponse(res)); }
    catch (error) { console.error('Config API failed:', error); if (!res.headersSent) apiResponse(res).status(500).json({ error: 'Configuration unavailable.' }); else res.end(); }
    return;
  }
  if (url.pathname === '/api/account-delete') {
    req.query = Object.fromEntries(url.searchParams);
    try { await accountDeleteHandler(req, apiResponse(res)); }
    catch (error) {
      console.error('Account delete API failed:', error);
      if (!res.headersSent) apiResponse(res).status(500).json({ error: '계정 삭제 요청을 처리하지 못했습니다.' });
      else res.end();
    }
    return;
  }
  if (url.pathname === '/api/bible') {
    req.query = Object.fromEntries(url.searchParams);
    try {
      await bibleHandler(req, apiResponse(res));
    } catch (error) {
      console.error('Bible API failed:', error);
      if (!res.headersSent) apiResponse(res).status(500).json({ error: 'Server error.' });
      else res.end();
    }
    return;
  }
  if (url.pathname === '/api/missa') {
    req.query = Object.fromEntries(url.searchParams);
    try {
      await missaHandler(req, apiResponse(res));
    } catch (error) {
      console.error('Daily Mass API failed:', error);
      if (!res.headersSent) apiResponse(res).status(500).json({ error: '매일미사 요청을 처리하지 못했습니다.' });
      else res.end();
    }
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    res.end();
    return;
  }

  let entry = files.get(url.pathname);
  if (!entry && /^\/icons\/[a-zA-Z0-9._-]+\.(?:png|svg|webp)$/.test(url.pathname)) {
    entry = [url.pathname.slice(1), iconTypes[path.extname(url.pathname)]];
  }
  if (!entry) {
    // 인증서 디자인 이미지: /certificates/<logos-폴더>/<번호-이름>.webp (한글 파일명은 퍼센트 인코딩으로 들어옴)
    let decoded = '';
    try { decoded = decodeURIComponent(url.pathname); } catch (e) { decoded = ''; }
    if (/^\/certificates\/logos-[a-z-]+\/\d{2}-[가-힣A-Za-z0-9-]+\.webp$/.test(decoded)) {
      entry = [decoded.slice(1), 'image/webp'];
    }
  }
  if (!entry) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }
  try {
    const content = await fs.readFile(path.join(root, entry[0]));
    res.setHeader('Content-Type', entry[1]);
    if (url.pathname !== '/sw.js') res.setHeader('Cache-Control', url.pathname === '/' || url.pathname === '/index.html' ? 'no-cache' : 'public, max-age=300');
    if (url.pathname === '/sw.js') {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Service-Worker-Allowed', '/');
    }
    res.writeHead(200);
    res.end(req.method === 'HEAD' ? undefined : content);
  } catch (error) {
    console.error('Static file error:', error);
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Internal Server Error');
  }
});

server.listen(port, () => {
  console.log('Logos server listening on http://localhost:' + port);
});
