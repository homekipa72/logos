'use strict';

const { createCache, createRateLimiter } = require('./_cache');

const LIST_URL = 'https://maria.catholic.or.kr/mobile/missa/missa_list.asp';
const VIEW_URL = 'https://maria.catholic.or.kr/mobile/missa/missa_view.asp';
const SOURCE_URL = 'https://maria.catholic.or.kr/mobile/missa/missa_list.asp';
const USER_AGENT = 'LogosDailyMassReader/1.0';
const FETCH_TIMEOUT_MS = 12000;
// 목록·오늘 날짜는 5분, 날짜별 본문은 1시간 보관해 원문 사이트 호출을 줄입니다.
const shortCache = createCache({ ttlMs: 5 * 60 * 1000, max: 8 });
const massCache = createCache({ ttlMs: 60 * 60 * 1000, max: 120 });
// 묶음 2: 인스턴스가 새로 뜬 직후 같은 요청이 몰려도 원문 호출은 한 번만 한다.
// 진행 중인 Promise를 공유하고, 끝나면(성공·실패 모두) 비운다.
const inflight = new Map();
function dedupe(key, load) {
  const pending = inflight.get(key);
  if (pending) return pending;
  const promise = Promise.resolve().then(load).finally(() => {
    if (inflight.get(key) === promise) inflight.delete(key);
  });
  inflight.set(key, promise);
  return promise;
}
const allowRequest = createRateLimiter({ limit: 120, windowMs: 60 * 1000 });
const SECTION_LABELS = new Set([
  '오늘 전례', '입당송', '본기도', '제1독서', '제2독서', '화답송',
  '복음 환호송', '복음', '예물기도', '영성체송', '영성체 후 묵상',
  '영성체 후 기도', '오늘의 묵상'
]);

function decodeEntities(value) {
  return String(value || '').replace(/&(#(?:x[\da-f]+|\d+)|nbsp|amp|lt|gt|quot|apos);/gi, (all, token) => {
    const key = token.toLowerCase();
    if (key === 'nbsp') return ' ';
    if (key === 'amp') return '&';
    if (key === 'lt') return '<';
    if (key === 'gt') return '>';
    if (key === 'quot') return '"';
    if (key === 'apos') return "'";
    if (key[0] === '#') {
      const hex = key[1] === 'x';
      const point = parseInt(key.slice(hex ? 2 : 1), hex ? 16 : 10);
      try { return Number.isFinite(point) ? String.fromCodePoint(point) : all; } catch (error) { return all; }
    }
    return all;
  });
}

function htmlText(fragment) {
  return decodeEntities(String(fragment || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|li|tr|h[1-6])\s*>/gi, '\n')
    .replace(/<[^>]*>/g, ''))
    .replace(/\r/g, '')
    .replace(/[\t\f\v \u00a0]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function extractAttribute(attributes, name) {
  const match = attributes.match(new RegExp('(?:^|\\s)' + name + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\')', 'i'));
  return match ? decodeEntities(match[1] === undefined ? match[2] : match[1]) : '';
}

function parseMassItems(html) {
  const items = [];
  const seen = new Set();
  const anchors = /<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi;
  let match;
  while ((match = anchors.exec(html))) {
    const onclick = extractAttribute(match[1], 'onclick');
    if (!onclick.includes('view_missa_content')) continue;
    const title = htmlText(match[2]).replace(/\s+/g, ' ').trim();
    if (!/[\uac00-\ud7a3]/.test(title)) continue;
    const args = [...onclick.matchAll(/'([^']*)'/g)].map(value => decodeEntities(value[1]));
    if (args.length < 6 || !/^\d{8}$/.test(args[1] || '')) continue;
    const date = args[1].slice(0, 4) + '-' + args[1].slice(4, 6) + '-' + args[1].slice(6, 8);
    if (seen.has(date)) continue;
    seen.add(date);
    items.push({
      date,
      title,
      color: args[0],
      dateLabel: args[2],
      fields: {
        today_gubun: args[0],
        mday: args[1],
        CurrDay: args[2],
        mid: args[3],
        today_name1: args[4],
        missa_sel: args[5]
      },
      active: false
    });
  }
  return items.sort((a, b) => a.date.localeCompare(b.date));
}

function publicItems(items) {
  return items.map(({ date, title, color, dateLabel, active }) => ({ date, title, color, dateLabel, active }));
}

function extractMissaSource(text) {
  // 전례 본문 앞줄에 붙은 출처(책·장·절)를 분리한다. 원문은 출처를 별도 필드로 주지 않고
  // 본문 첫머리에 "▥ 이사야서의 말씀입니다.40,1-5.9-11", "시편 85(84),9ㄱㄴㄷ과 …"처럼
  // 싣고 있으므로 앞줄에서만 찾고, 없으면 source=null로 본문을 그대로 둔다.
  const lines = String(text || '').split('\n').map(line => line.trim());
  for (let i = 0; i < Math.min(lines.length, 3); i++) {
    const line = lines[i];
    if (!line) continue;
    let match = line.match(/^[▥✠]?\s*(.+?)의 말씀입니다\.?\s*([0-9][0-9,.\-–; ]*)?$/);
    if (match) {
      const rest = lines.slice();
      rest.splice(i, 1);
      return { source: (match[1].trim() + (match[2] ? ' ' + match[2].trim() : '')) || null, body: rest.join('\n').replace(/\n{3,}/g, '\n\n').trim() };
    }
    match = line.match(/^[✠]?\s*(.+?)가 전한 거룩한 복음(?:의 시작)?입니다\.?\s*([0-9][0-9,.\-–; ]*)?$/);
    if (match) {
      const rest = lines.slice();
      rest.splice(i, 1);
      return { source: (match[1].trim() + '복음' + (match[2] ? ' ' + match[2].trim() : '')) || null, body: rest.join('\n').replace(/\n{3,}/g, '\n\n').trim() };
    }
  }
  const first = lines.find(line => line);
  const isReferenceLine = first && first.length <= 60 && (
    /^시편[ 0-9(]/.test(first) ||
    /^[가-힣]{1,10}\s*\d+\s*[,.]/.test(first) ||
    /참조$/.test(first)
  );
  if (isReferenceLine) {
    const rest = lines.slice();
    rest.splice(lines.indexOf(first), 1);
    return { source: first, body: rest.join('\n').replace(/\n{3,}/g, '\n\n').trim() };
  }
  return { source: null, body: String(text || '').trim() };
}

function parseSections(html) {
  const block = html.match(/<div\b(?=[^>]*\bid\s*=\s*["']font_chg["'])(?=[^>]*\bclass\s*=\s*["'][^"']*\bmissa_view_content\b[^"']*["'])[^>]*>([\s\S]*?)<\/div\s*>/i);
  if (!block) throw new Error('매일미사 본문 영역을 찾지 못했습니다.');
  const content = block[1];
  const sections = [];
  const headings = /<font\b[^>]*>([\s\S]*?)<\/font\s*>/gi;
  let heading;
  while ((heading = headings.exec(content))) {
    const title = htmlText(heading[1]).replace(/\s+/g, ' ').trim();
    if (!SECTION_LABELS.has(title)) continue;
    const rest = content.slice(headings.lastIndex);
    const body = rest.match(/<span\b(?=[^>]*\bclass\s*=\s*["'][^"']*\bb01\b[^"']*["'])[^>]*>([\s\S]*?)<\/span\s*>/i);
    if (!body) continue;
    const text = htmlText(body[1]);
    if (!text) continue;
    const parsed = extractMissaSource(text);
    sections.push({ title, text: parsed.body, source: parsed.source });
  }
  if (!sections.length) throw new Error('매일미사 한국어 본문을 찾지 못했습니다.');
  return sections;
}

async function fetchList() {
  const cachedList = shortCache.get('list');
  if (cachedList) return cachedList;
  return dedupe('list', loadList);
}

async function loadList() {
  const cachedList = shortCache.get('list');
  if (cachedList) return cachedList;
  const response = await fetch(LIST_URL, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'text/html,application/xhtml+xml' },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS)
  });
  if (!response.ok) throw new Error('매일미사 목록 응답 오류 (' + response.status + ')');
  const html = await response.text();
  const items = parseMassItems(html);
  if (!items.length) throw new Error('매일미사 날짜 목록을 읽지 못했습니다.');
  shortCache.set('list', items);
  return items;
}

function seoulDate() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(new Date());
  const value = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return value.year + '-' + value.month + '-' + value.day;
}

// 클라이언트는 '오늘'을 기기 로컬 날짜로 직접 ?date=로 요청한다 (설계 2-2번 안 A).
// fetchTodayDate()는 원문 사이트의 '오늘' 페이지에서 KST 날짜를 읽어, 목록에
// 기기 날짜가 없을 때의 폴백(today=1)·목록 조회(?list=1)에만 쓴다.
// 묶음 2: 날짜 읽기는 목록 조회와 독립적이므로 둘을 병렬로 시작하고,
// 목록에서 항목을 찾는 일만 목록 결과를 기다린다 (3단 순차 → 2단).
async function fetchTodayDate() {
  const cachedDate = shortCache.get('todayDate');
  if (cachedDate) return cachedDate;
  return dedupe('todayDate', loadTodayDate);
}

async function loadTodayDate() {
  const cachedDate = shortCache.get('todayDate');
  if (cachedDate) return cachedDate;
  const response = await fetch(VIEW_URL + '?today=on', {
    headers: { 'User-Agent': USER_AGENT, Accept: 'text/html,application/xhtml+xml' },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS)
  });
  if (!response.ok) throw new Error('오늘의 미사 날짜 확인 오류 (' + response.status + ')');
  const html = await response.text();
  const dateMatch = html.match(/<div\b[^>]*class\s*=\s*["'][^"']*date_area[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
  const dateText = htmlText(dateMatch ? dateMatch[1] : '');
  const parts = dateText.match(/(\d{4})\s*\/\s*(\d{1,2})\s*[./]\s*(\d{1,2})/);
  const date = parts ? parts[1] + '-' + parts[2].padStart(2, '0') + '-' + parts[3].padStart(2, '0') : seoulDate();
  shortCache.set('todayDate', date);
  return date;
}

// 묶음 2: today=1 응답은 KST 자정에 내용이 바뀌므로, 자정까지 남은 시간과
// 300초 중 짧은 쪽까지만 엣지 캐시를 허용한다. 자정을 넘긴 캐시가 어제
// 본문을 오늘로 보여주는 일이 없다.
function secondsUntilKstMidnight(now) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
  }).formatToParts(now || new Date());
  const value = Object.fromEntries(parts.map(part => [part.type, Number(part.value)]));
  const elapsed = (value.hour % 24) * 3600 + value.minute * 60 + value.second;
  return 86400 - elapsed;
}

function todayCacheControl(now) {
  const maxAge = Math.max(0, Math.min(300, secondsUntilKstMidnight(now)));
  return 'public, s-maxage=' + maxAge + ', stale-while-revalidate=60';
}

async function fetchMass(item) {
  const cachedMass = massCache.get(item.date);
  if (cachedMass) return cachedMass;
  return dedupe('mass:' + item.date, () => loadMass(item));
}

async function loadMass(item) {
  const cachedMass = massCache.get(item.date);
  if (cachedMass) return cachedMass;
  const body = new URLSearchParams(item.fields);
  const response = await fetch(VIEW_URL, {
    method: 'POST',
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'text/html,application/xhtml+xml',
      'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
      Referer: LIST_URL
    },
    body,
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS)
  });
  if (!response.ok) throw new Error('선택한 날짜의 매일미사 응답 오류 (' + response.status + ')');
  const html = await response.text();
  const sections = parseSections(html);
  const result = {
    date: item.date,
    dateLabel: item.dateLabel,
    title: item.title,
    color: item.color,
    heading: item.color ? '(' + item.color + ') ' + item.title : item.title,
    sections,
    sourceUrl: SOURCE_URL
  };
  massCache.set(item.date, result);
  return result;
}

function allowOrigin(req, res) {
  const origin = req.headers && (req.headers.origin || req.headers.Origin);
  if (!origin) return;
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

module.exports = async function handler(req, res) {
  allowOrigin(req, res);
  res.setHeader('X-Missa-Source', SOURCE_URL);
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method && req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const gate = allowRequest(req);
  if (!gate.ok) {
    res.setHeader('Retry-After', String(gate.retryAfter));
    return res.status(429).json({ error: '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.' });
  }

  try {
    const query = req.query || {};
    // '오늘' 판별은 부가 정보이므로 실패해도 목록·날짜별 본문 조회는 계속 제공한다.
    // 설계 2-2번 안 A: 날짜를 직접 지정한 조회(?date=)는 '오늘' 판별이 필요
    // 없어 원문 '오늘' 확인 요청을 건너뛴다. today=1(KST 폴백)·목록 조회 때만
    // 원문의 오늘 날짜를 확인한다. 묶음 2: 목록 조회와 오늘 날짜 확인은
    // 서로 독립적이므로 병렬로 시작한다.
    const needsToday = query.today === '1' || query.list === '1';
    const todayPromise = needsToday
      ? fetchTodayDate().then(date => ({ date }), error => ({ error }))
      : null;
    const items = await fetchList();
    let active = null;
    if (needsToday) {
      const today = await todayPromise;
      if (today.error) {
        console.warn('Daily Mass today lookup failed:', today.error && today.error.message);
        if (query.today === '1') throw today.error;
        const fallback = seoulDate();
        active = items.find(item => item.date === fallback) || null;
      } else {
        active = items.find(item => item.date === today.date) || null;
      }
    }
    if (query.list === '1') {
      // 목록: CDN/엣지 5분 캐시
      res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
      return res.status(200).json({ items: publicItems(items), activeDate: active ? active.date : null, sourceUrl: SOURCE_URL });
    }

    const requestedDate = query.today === '1' ? (active && active.date) : String(query.date || '');
    if (!requestedDate || !/^\d{4}-\d{2}-\d{2}$/.test(requestedDate)) {
      return res.status(400).json({ error: '날짜를 확인할 수 없습니다.' });
    }
    const item = items.find(candidate => candidate.date === requestedDate);
    if (!item) {
      return res.status(404).json({ error: '이 날짜는 원문 목록에서 찾을 수 없습니다.' });
    }
    const mass = await fetchMass(item);
    // 묶음 2: today=1은 KST 자정까지 남은 시간(최대 300초)까지만 엣지
    // 캐시를 허용한다. 자정을 넘기면 캐시가 만료돼 어제 본문이 오늘로
    // 보이지 않는다. 명시적 date 조회는 날짜별 고정 응답으로 캐시한다.
    // today=1은 기기 날짜가 원문 목록에 없을 때의 KST 폴백으로만 쓴다
    // (설계 2-2번 안 A).
    if(query.today === '1') res.setHeader('Cache-Control', todayCacheControl());
    else res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    return res.status(200).json({ mass, items: publicItems(items), activeDate: active ? active.date : null, sourceUrl: SOURCE_URL });
  } catch (error) {
    console.error('Daily Mass request failed:', error);
    const timedOut = error && (error.name === 'TimeoutError' || error.name === 'AbortError');
    return res.status(timedOut ? 504 : 502).json({
      error: timedOut
        ? '매일미사 원문 응답이 지연되고 있습니다. 잠시 후 다시 시도해 주세요.'
        : '매일미사를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.'
    });
  }
};

// 테스트·재사용용 파서 노출 (Vercel 핸들러는 module.exports 함수 유지)
module.exports.parseMassItems = parseMassItems;
module.exports.parseSections = parseSections;
module.exports.extractMissaSource = extractMissaSource;
module.exports.htmlText = htmlText;
module.exports.SECTION_LABELS = SECTION_LABELS;
module.exports.secondsUntilKstMidnight = secondsUntilKstMidnight;
module.exports.todayCacheControl = todayCacheControl;
