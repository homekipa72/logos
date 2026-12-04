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

/**
 * 클라이언트 IP.
 * 기본: 소켓 remoteAddress만 사용 (X-Forwarded-For 위조 방지).
 * TRUST_PROXY=1|true 이거나 Vercel/Cloudflare 등 플랫폼이 감지되면
 * 플랫폼이 설정하는 헤더만 사용합니다. 임의 클라이언트가 보낸 XFF는
 * 신뢰 프록시가 아닐 때 무시합니다.
 */
function trustProxyEnabled() {
  const v = process.env.TRUST_PROXY;
  if (v === '0' || v === 'false' || v === 'no') return false;
  if (v === '1' || v === 'true' || v === 'yes') return true;
  // 플랫폼이 엣지에서 XFF/전용 헤더를 덮어쓰는 환경
  if (process.env.VERCEL || process.env.VERCEL_ENV) return true;
  if (process.env.CF_PAGES || process.env.CF_WORKER) return true;
  return false;
}

function normalizeIp(ip) {
  if (!ip) return '';
  let s = String(ip).trim();
  // IPv6-mapped IPv4
  if (s.startsWith('::ffff:')) s = s.slice(7);
  // strip surrounding brackets
  if (s.startsWith('[') && s.endsWith(']')) s = s.slice(1, -1);
  return s;
}

function clientIp(req) {
  if (!req) return 'unknown';
  if (trustProxyEnabled()) {
    const headers = req.headers || {};
    // 플랫폼 전용 헤더 우선 (클라이언트가 직접 넣어도 엣지에서 교체되는 경우가 많음)
    const platform =
      headers['cf-connecting-ip'] ||
      headers['true-client-ip'] ||
      headers['x-vercel-forwarded-for'] ||
      headers['x-real-ip'];
    if (platform) {
      const ip = normalizeIp(String(platform).split(',')[0]);
      if (ip) return ip;
    }
    const fwd = headers['x-forwarded-for'];
    if (fwd) {
      // 신뢰 프록시 가정: 가장 왼쪽(원 클라이언트) 사용
      const ip = normalizeIp(String(fwd).split(',')[0]);
      if (ip) return ip;
    }
  }
  const remote =
    (req.socket && req.socket.remoteAddress) ||
    (req.connection && req.connection.remoteAddress) ||
    '';
  return normalizeIp(remote) || 'unknown';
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
