/* Logos 서비스 워커
 * - 앱 화면(index, manifest, 아이콘)을 캐시해 오프라인에서도 앱이 열리도록 합니다.
 * - Chart.js는 설치 시 미리 받지 않습니다(Logos 설계 Step 2). 통계 화면에서
 *   처음 필요할 때 받아오며, 받아온 뒤에는 아래 fetch 정책으로 캐시됩니다.
 * - 성경 본문(/api/bible)은 앱이 IndexedDB에 직접 저장하므로 여기서는 건드리지 않습니다.
 * - 매일미사(/api/missa)는 원문에서 실시간 조회하며 저장하지 않습니다.
 * - 앱 파일을 바꿀 때는 CACHE_VERSION 숫자를 올리면 이전 캐시가 정리됩니다.
 */
const CACHE_VERSION = 'v211-unused-safe-cleanup';
const CACHE_NAME = 'logos-shell-' + CACHE_VERSION;
const CHART_URL = '/js/vendor/chart.umd.min.js';
const SHELL = [
  '/',
  '/index.html',
  '/css/base.css',
  '/css/missa.css',
  '/css/overlays.css',
  '/css/theme.css',
  '/css/stats.css',
  '/css/vaults.css',
  '/css/home.css',
  '/css/read.css',
  '/css/read-text.css',
  '/css/buttons.css',
  '/css/utilities.css',
  '/css/guide.css',
  '/css/cert-map.css',
  '/css/program-40weeks.css',
  '/css/logos-home.css',
  '/css/note-sheet.css',
  '/js/storage.js',
  '/js/settings-domain.js',
  '/js/settings-ui.js',
  '/js/cloud-core.js',
  '/js/cloud-sync.js',
  '/js/cloud-auth.js',
  '/js/cloud-admin.js',
  '/js/cloud-account.js',
  '/js/data.js',
  '/js/extract-verses.js',
  '/js/bible-content.js',
  '/js/certificate-assets.js',
  '/js/certificate-render.js',
  '/js/badge-definitions.js',
  '/js/badge-progress.js',
  '/js/certificate-issue.js',
  '/js/certificate-vault.js',
  '/js/certificate-share.js',
  '/js/cert-admin.js',
  '/js/plans-domain.js',
  '/js/plans-storage.js',
  '/js/plans-ui.js',
  '/js/reader.js',
  '/js/missa.js',
  '/js/backup.js',
  '/js/notes-domain.js',
  '/js/notes.js',
  '/js/cards.js',
  '/js/calendar.js',
  '/js/worker.js',
  '/js/stats.js',
  '/js/guide.js',
  '/js/router.js',
  '/js/navigation.js',
  '/js/dialogs.js',
  '/js/verse-selection.js',
  '/js/verse-shelf.js',
  '/js/verse-note.js',
  '/js/home.js',
  '/js/read-preview.js',
  '/js/program-40weeks-data.js',
  '/js/program-40weeks.js',
  '/js/program-40weeks-ui.js',
  '/js/program-catalog.js',
  '/js/logos-home.js',
  '/js/pwa-install.js',
  '/js/app.js',
  '/manifest.webmanifest',
  '/icons/icon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/apple-touch-icon.png',
  '/icons/icon-maskable-512.png',
  '/icons/logos-mark.png',
  '/icons/malssumgil-main-signature.webp',
  '/icons/malssumgil-sidebar.webp',
  '/icons/logos-signature.webp',
  '/icons/malssumgil-signature.webp',
  '/icons/og-image.png',
  '/icons/program-40weeks-puzzle.webp',
  // 인증서 이미지는 86장(약 27MB)이라 미리 받지 않고 최종 인증서 2장만 포함합니다. 나머지는 열람 시 자동 캐시됩니다.
  '/certificates/logos-final-certificates/01-%EC%84%B1%EA%B2%BD-%EC%99%84%EB%8F%85-%EC%9D%B8%EC%A6%9D.webp',
  '/certificates/logos-final-certificates/02-%EB%A7%90%EC%94%80%EC%9D%98-%EA%B8%B8-%EC%99%84%EB%A3%8C-%EC%9D%B8%EC%A6%9D.webp'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // 하나가 실패해도 설치 자체는 계속되도록 개별 처리
    await Promise.all(SHELL.map(u => cache.add(u).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(k => k.startsWith('logos-shell-') && k !== CACHE_NAME)
      .map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // 성경 본문 API는 통과 (앱의 IndexedDB 캐시가 담당)
  if (url.origin === location.origin && url.pathname.startsWith('/api/')) return;

  // 화면 이동: 네트워크 우선, 실패하면 캐시된 앱 화면
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        const path = new URL(req.url).pathname;
        const contentType = fresh.headers.get('content-type') || '';
        if (fresh.ok && contentType.includes('text/html') && (path === '/' || path === '/index.html')) {
          const cache = await caches.open(CACHE_NAME);
          cache.put('/', fresh.clone()).catch(() => {});
        }
        return fresh;
      } catch (e) {
        const cache = await caches.open(CACHE_NAME);
        return (await cache.match('/')) || (await cache.match(req)) ||
          new Response('오프라인입니다. 인터넷에 연결한 뒤 다시 열어 주세요.',
            { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      }
    })());
    return;
  }

  // 같은 출처 정적 파일과 Chart.js: 캐시 우선 + 백그라운드 갱신
  const cacheable = url.origin === location.origin || req.url === CHART_URL;
  if (!cacheable) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const hit = await cache.match(req);
    const refresh = fetch(req).then(res => {
      if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone()).catch(() => {});
      return res;
    }).catch(() => null);
    return hit || (await refresh) || Response.error();
  })());
});