'use strict';

// 서버리스·Docker 공용 소형 메모리 캐시와 요청 제한.
// 파일명이 _로 시작하므로 Vercel이 별도 API 경로로 만들지 않습니다.
// 서버리스 인스턴스는 수명이 짧아 "최선 노력" 방식이며, Docker/Node 서버에서 효과가 가장 큽니다.

function createCache({ ttlMs, max }) {
  const map = new Map();
  return {
    get(key) {
      const hit = map.get(key);
      if (!hit) return undefined;
      if (hit.expires <= Date.now()) { map.delete(key); return undefined; }
      map.delete(key); map.set(key, hit); // 최근 사용 순서 유지
      return hit.value;
    },
    set(key, value) {
      map.delete(key);
      map.set(key, { value, expires: Date.now() + ttlMs });
      while (map.size > max) map.delete(map.keys().next().value);
    },
    clear() { map.clear(); },
    get size() { return map.size; }
  };
}

function clientIp(req) {
  const fwd = req.headers && req.headers['x-forwarded-for'];
  if (fwd) return String(fwd).split(',')[0].trim();
  return (req.socket && req.socket.remoteAddress) || 'unknown';
}

function createRateLimiter({ limit, windowMs }) {
  const hits = new Map();
  return function allow(req) {
    const now = Date.now();
    const ip = clientIp(req);
    let entry = hits.get(ip);
    if (!entry || entry.reset <= now) {
      entry = { count: 0, reset: now + windowMs };
      hits.set(ip, entry);
      if (hits.size > 5000) { // 오래된 항목 정리
        for (const [k, v] of hits) if (v.reset <= now) hits.delete(k);
      }
    }
    entry.count += 1;
    return { ok: entry.count <= limit, retryAfter: Math.max(1, Math.ceil((entry.reset - now) / 1000)) };
  };
}

module.exports = { createCache, createRateLimiter, clientIp };
