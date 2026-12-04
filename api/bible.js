// Vercel Serverless Function: /api/bible?book=Gn&chapter=1
// Proxies official Korean Catholic Bible (CBCK) HTML for offline caching in the app.

const { createCache, createRateLimiter } = require('./_cache');

const FETCH_TIMEOUT_MS = 12000;
// 장 단위 본문은 거의 바뀌지 않으므로 24시간 보관(최대 300장). 미리받기(300ms 간격)를 고려해 분당 300회까지 허용.
const chapterCache = createCache({ ttlMs: 24 * 60 * 60 * 1000, max: 300 });
const allowRequest = createRateLimiter({ limit: 300, windowMs: 60 * 1000 });

function allowOrigin(req, res) {
  const origin = req.headers && (req.headers.origin || req.headers.Origin);
  if (!origin) return; // same-origin / non-browser
  try {
    const host = req.headers.host || '';
    const originHost = new URL(origin).host;
    if (host && originHost === host) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    }
  } catch (_) {}
}

function sendHtml(res, html, cacheState) {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Content-Security-Policy', "sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data:");
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
  res.setHeader('X-Bible-Source', 'https://bible.cbck.or.kr/Knb');
  res.setHeader('X-Logos-Cache', cacheState);
  return res.status(200).send(html);
}

module.exports = async function handler(req, res) {
  allowOrigin(req, res);

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method && req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const book = String(req.query.book || '');
  const chapter = Number(req.query.chapter);
  if (!/^[A-Za-z0-9]+$/.test(book) || !Number.isInteger(chapter) || chapter < 1 || chapter > 150) {
    return res.status(400).json({ error: 'Invalid book or chapter.' });
  }

  const cacheKey = book + '/' + chapter;
  const cached = chapterCache.get(cacheKey);
  if (cached) return sendHtml(res, cached, 'HIT');

  const gate = allowRequest(req);
  if (!gate.ok) {
    res.setHeader('Retry-After', String(gate.retryAfter));
    return res.status(429).json({ error: 'Too many requests. Please try again shortly.' });
  }

  const sourceUrl = `https://bible.cbck.or.kr/Knb/${encodeURIComponent(book)}/${chapter}`;
  try {
    const upstream = await fetch(sourceUrl, {
      headers: {
        'User-Agent': 'LogosBibleReader/1.0 (Catholic Bible reading app)',
        Accept: 'text/html,application/xhtml+xml'
      },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS)
    });
    if (!upstream.ok) {
      return res.status(upstream.status).json({
        error: `Official Bible site returned ${upstream.status}.`
      });
    }
    const html = await upstream.text();
    chapterCache.set(cacheKey, html);
    return sendHtml(res, html, 'MISS');
  } catch (error) {
    const timedOut = error && (error.name === 'TimeoutError' || error.name === 'AbortError');
    return res.status(timedOut ? 504 : 502).json({
      error: timedOut
        ? 'Official Bible site did not respond in time.'
        : 'Could not retrieve the official Bible text.',
      detail: String((error && error.message) || error)
    });
  }
};
