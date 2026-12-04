/* worker.js — 통독 진도 Web Worker + 직렬화 */
'use strict';
// ========== Web Worker + 메시지 직렬화 최적화 ==========
// 직렬화 전략:
//  1) 정적 메타(init)는 1회만 TypedArray로 전송 후 Worker에 캐시
//  2) progress는 완료 비트맵(Uint8Array)만 전송 — 문자열 키 배열 제거
//  3) encode는 UTF-8 bytes를 ArrayBuffer Transferable로 전달
//  4) structured clone 대신 숫자 버퍼 위주로 복사 비용 최소화
const workerSource = `
var META = null; // { bookChapters: Uint16Array, chrono: Int16Array, nBooks, nRanges }

function ensureMeta(payload) {
  if (payload && payload.bookChapters) {
    META = {
      bookChapters: payload.bookChapters,
      chrono: payload.chrono,
      nBooks: payload.bookChapters.length,
      nRanges: (payload.chrono.length / 4) | 0
    };
  }
  return META;
}

self.onmessage = function(e) {
  var id = e.data.id, type = e.data.type, payload = e.data.payload;
  try {
    if (type === 'init') {
      ensureMeta(payload);
      self.postMessage({ id: id, ok: true, result: true });
      return;
    }
    if (type === 'progress') {
      var meta = ensureMeta(payload);
      if (!meta) throw new Error('meta not initialized');
      var doneMap = payload.doneMap; // Uint8Array flat index
      var periodIds = payload.periodIds;
      var perTotal = {}, perDone = {};
      for (var pi = 0; pi < periodIds.length; pi++) {
        perTotal[periodIds[pi]] = 0;
        perDone[periodIds[pi]] = 0;
      }
      // flat offset per book
      var offset = new Int32Array(meta.nBooks + 1);
      offset[0] = 0;
      for (var bi = 0; bi < meta.nBooks; bi++) offset[bi + 1] = offset[bi] + meta.bookChapters[bi];

      var chrono = meta.chrono;
      for (var r = 0; r < meta.nRanges; r++) {
        var base = r * 4;
        var b = chrono[base], from = chrono[base + 1], to = chrono[base + 2], pid = chrono[base + 3];
        var maxC = meta.bookChapters[b];
        var end = to < maxC ? to : maxC;
        for (var c = from; c <= end; c++) {
          perTotal[pid]++;
          var idx = offset[b] + (c - 1);
          if (doneMap[idx]) perDone[pid]++;
        }
      }
      var otT = 0, otD = 0, ntT = 0, ntD = 0;
      for (bi = 0; bi < meta.nBooks; bi++) {
        var n = meta.bookChapters[bi];
        for (c = 1; c <= n; c++) {
          idx = offset[bi] + (c - 1);
          if (bi < 46) { otT++; if (doneMap[idx]) otD++; }
          else { ntT++; if (doneMap[idx]) ntD++; }
        }
      }
      var bookStats = [];
      for (bi = 0; bi < meta.nBooks; bi++) {
        var done = 0; n = meta.bookChapters[bi];
        for (c = 1; c <= n; c++) if (doneMap[offset[bi] + (c - 1)]) done++;
        if (done > 0) bookStats.push({ bi: bi, done: done, total: n, pct: done / n });
      }
      bookStats.sort(function(a, b) { return b.pct - a.pct || b.done - a.done; });
      self.postMessage({
        id: id, ok: true,
        result: {
          perTotal: perTotal, perDone: perDone,
          otT: otT, otD: otD, ntT: ntT, ntD: ntD,
          bookStats: bookStats.slice(0, 12)
        }
      });
    } else if (type === 'encode') {
      var bytes = payload instanceof ArrayBuffer ? new Uint8Array(payload) : new Uint8Array(payload);
      var raw = new TextDecoder('utf-8').decode(bytes);
      var code = btoa(unescape(encodeURIComponent(raw)));
      self.postMessage({ id: id, ok: true, result: code });
    } else if (type === 'decode') {
      var json = decodeURIComponent(escape(atob(payload)));
      self.postMessage({ id: id, ok: true, result: JSON.parse(json) });
    } else if (type === 'buildPlan') {
      var meta = ensureMeta(payload);
      if (!meta) throw new Error('meta not initialized');
      var planType = payload.planType;
      var customPeriodSet = payload.customPeriodSet || [];
      var customBookSet = payload.customBookSet || [];
      var seq = [];
      var useChrono = (planType === 'chrono' || planType === 'custom');
      if (useChrono) {
        var allow = null;
        if (planType === 'custom') {
          allow = {};
          for (var ci = 0; ci < customPeriodSet.length; ci++) allow[customPeriodSet[ci]] = 1;
        }
        for (r = 0; r < meta.nRanges; r++) {
          base = r * 4;
          b = meta.chrono[base]; from = meta.chrono[base + 1]; to = meta.chrono[base + 2]; pid = meta.chrono[base + 3];
          if (allow && !allow[pid]) continue;
          maxC = meta.bookChapters[b];
          end = to < maxC ? to : maxC;
          for (c = from; c <= end; c++) seq.push({ book: b, chapter: c, period: pid });
        }
      } else {
        var idxs = [];
        if (planType === 'ot') { for (i = 0; i < 46; i++) idxs.push(i); }
        else if (planType === 'nt') { for (i = 0; i < 27; i++) idxs.push(i + 46); }
        else if (planType === 'psalms') idxs = [22];
        else if (planType === 'gospels') idxs = [46, 47, 48, 49];
        else if (planType === 'customBooks') {
          for (i = 0; i < customBookSet.length; i++) {
            var xb = Number(customBookSet[i]);
            if (xb >= 0 && xb < meta.nBooks) idxs.push(xb);
          }
          idxs.sort(function(a,b){ return a - b; });
        } else { for (i = 0; i < meta.nBooks; i++) idxs.push(i); }
        for (var j = 0; j < idxs.length; j++) {
          bi = idxs[j]; n = meta.bookChapters[bi];
          for (c = 1; c <= n; c++) seq.push({ book: bi, chapter: c, period: 0 });
        }
      }
      self.postMessage({ id: id, ok: true, result: seq });
    } else {
      self.postMessage({ id: id, ok: false, error: 'unknown type' });
    }
  } catch (err) {
    self.postMessage({ id: id, ok: false, error: String(err && err.message || err) });
  }
};
`;

const WORKER_IDLE_MS = 30000;
const WORKER_MAX_PENDING = 8;
let _worker = null;
let _workerUrl = null;
let _workerReqId = 0;
let _workerIdleTimer = null;
let _workerMetaReady = false;
let _bookOffsets = null; // Int32Array prefix sums for flat index
const _workerPending = new Map();

function _clearWorkerIdleTimer() {
  if (_workerIdleTimer) { clearTimeout(_workerIdleTimer); _workerIdleTimer = null; }
}
function _scheduleWorkerIdle() {
  _clearWorkerIdleTimer();
  _workerIdleTimer = setTimeout(() => {
    if (_workerPending.size === 0) terminateWorker();
    else _scheduleWorkerIdle();
  }, WORKER_IDLE_MS);
}

function terminateWorker() {
  _clearWorkerIdleTimer();
  _workerPending.forEach((p) => { try { p.reject(new Error('worker terminated')); } catch (_) {} });
  _workerPending.clear();
  _workerMetaReady = false;
  if (_worker) {
    try { _worker.onmessage = null; _worker.onerror = null; _worker.terminate(); } catch (_) {}
    _worker = null;
  }
  if (_workerUrl) {
    try { URL.revokeObjectURL(_workerUrl); } catch (_) {}
    _workerUrl = null;
  }
}

function packBookChapters() {
  const arr = new Uint16Array(books.length);
  for (let i = 0; i < books.length; i++) arr[i] = books[i][2];
  return arr;
}
function packChrono() {
  const arr = new Int16Array(chronoRanges.length * 4);
  for (let i = 0; i < chronoRanges.length; i++) {
    const r = chronoRanges[i];
    arr[i * 4] = r[0]; arr[i * 4 + 1] = r[1]; arr[i * 4 + 2] = r[2]; arr[i * 4 + 3] = r[3];
  }
  return arr;
}
function ensureBookOffsets() {
  if (_bookOffsets && _bookOffsets.length === books.length + 1) return _bookOffsets;
  _bookOffsets = new Int32Array(books.length + 1);
  _bookOffsets[0] = 0;
  for (let i = 0; i < books.length; i++) _bookOffsets[i + 1] = _bookOffsets[i] + books[i][2];
  return _bookOffsets;
}
/** 완료 장 → 평탄 비트맵 (1바이트/장, 전체 ~1.3KB) */
function packDoneMap() {
  const off = ensureBookOffsets();
  const map = new Uint8Array(off[books.length]);
  for (const k of Object.keys(chapterRead)) {
    if (!chapterRead[k]) continue;
    const parts = k.split(':');
    const bi = +parts[0], c = +parts[1];
    if (bi >= 0 && bi < books.length && c >= 1 && c <= books[bi][2]) {
      map[off[bi] + (c - 1)] = 1;
    }
  }
  return map;
}

function getWorker() {
  if (_worker) return _worker;
  try {
    const blob = new Blob([workerSource], { type: 'application/javascript' });
    _workerUrl = URL.createObjectURL(blob);
    _worker = new Worker(_workerUrl);
    _worker.onmessage = (e) => {
      const { id, ok, result, error } = e.data || {};
      const pending = _workerPending.get(id);
      if (!pending) return;
      _workerPending.delete(id);
      if (ok) pending.resolve(result);
      else pending.reject(new Error(error || 'worker error'));
      if (_workerPending.size === 0) _scheduleWorkerIdle();
    };
    _worker.onerror = () => {
      const copy = new Map(_workerPending);
      terminateWorker();
      copy.forEach((p) => { try { p.reject(new Error('worker crashed')); } catch (_) {} });
    };
    _workerMetaReady = false;
  } catch (e) {
    console.warn('Web Worker unavailable', e);
    _worker = null; _workerUrl = null;
  }
  return _worker;
}

function initWorkerMeta() {
  const w = getWorker();
  if (!w || _workerMetaReady) return Promise.resolve();
  const bookChapters = packBookChapters();
  const chrono = packChrono();
  // Transferable: 버퍼 소유권을 Worker로 넘겨 메인 쪽 복사본 제거
  // 단, 재사용을 위해 slice()한 복사본을 transfer
  const bcBuf = bookChapters.buffer.slice(0);
  const chBuf = chrono.buffer.slice(0);
  return workerCall('init', {
    bookChapters: new Uint16Array(bcBuf),
    chrono: new Int16Array(chBuf)
  }, { transfer: [bcBuf, chBuf] }).then(() => { _workerMetaReady = true; });
}

function workerCall(type, payload, opts) {
  opts = opts || {};
  return new Promise((resolve, reject) => {
    if (_workerPending.size >= WORKER_MAX_PENDING) {
      const oldest = _workerPending.keys().next().value;
      const p = _workerPending.get(oldest);
      _workerPending.delete(oldest);
      if (p) try { p.reject(new Error('worker queue overflow')); } catch (_) {}
    }
    const w = getWorker();
    if (!w) {
      try {
        if (type === 'init') resolve(true);
        else if (type === 'progress') resolve(computeProgressDataSync(null));
        else if (type === 'encode') {
          let raw;
          if (typeof payload === 'string') raw = payload;
          else raw = new TextDecoder('utf-8').decode(payload instanceof ArrayBuffer ? new Uint8Array(payload) : payload);
          resolve(btoa(unescape(encodeURIComponent(raw))));
        } else if (type === 'decode') resolve(JSON.parse(decodeURIComponent(escape(atob(payload)))));
        else if (type === 'buildPlan') resolve(buildPlanSeqSync({
          books, chronoRanges, planType: payload.planType, customPeriodSet: payload.customPeriodSet, customBookSet: payload.customBookSet
        }));
        else reject(new Error('unknown'));
      } catch (e) { reject(e); }
      return;
    }
    const id = ++_workerReqId;
    _clearWorkerIdleTimer();
    const timeoutMs = opts.timeoutMs || 20000;
    const timer = setTimeout(() => {
      if (_workerPending.has(id)) {
        _workerPending.delete(id);
        reject(new Error('worker timeout'));
        if (_workerPending.size === 0) _scheduleWorkerIdle();
      }
    }, timeoutMs);
    _workerPending.set(id, {
      resolve: (v) => { clearTimeout(timer); resolve(v); },
      reject: (e) => { clearTimeout(timer); reject(e); }
    });
    const msg = { id, type, payload };
    if (opts.transfer && opts.transfer.length) w.postMessage(msg, opts.transfer);
    else w.postMessage(msg);
  });
}

function computeProgressDataSync() {
  const perTotal = {}, perDone = {};
  periods.forEach(p => { perTotal[p.id] = 0; perDone[p.id] = 0; });
  for (const [bi, from, to, pid] of chronoRanges) {
    const maxC = books[bi][2];
    for (let c = from; c <= Math.min(to, maxC); c++) {
      perTotal[pid] = (perTotal[pid] || 0) + 1;
      if (chapterRead[bi + ':' + c]) perDone[pid] = (perDone[pid] || 0) + 1;
    }
  }
  let otT = 0, otD = 0, ntT = 0, ntD = 0;
  books.forEach((b, bi) => {
    for (let c = 1; c <= b[2]; c++) {
      if (bi < 46) { otT++; if (chapterRead[bi + ':' + c]) otD++; }
      else { ntT++; if (chapterRead[bi + ':' + c]) ntD++; }
    }
  });
  const bookStats = books.map((b, bi) => {
    let done = 0;
    for (let c = 1; c <= b[2]; c++) if (chapterRead[bi + ':' + c]) done++;
    return { name: b[0], bi, done, total: b[2], pct: b[2] ? done / b[2] : 0 };
  }).filter(x => x.done > 0).sort((a, b) => b.pct - a.pct || b.done - a.done).slice(0, 12);
  return { perTotal, perDone, otT, otD, ntT, ntD, bookStats };
}

function buildPlanSeqSync(payload) {
  const planType_ = payload.planType, customPeriodSet_ = payload.customPeriodSet || [];
  const customBookSet_ = payload.customBookSet || customBookSet || [];
  const seq = [];
  const useChrono = (planType_ === 'chrono' || planType_ === 'custom');
  if (useChrono) {
    const allow = planType_ === 'custom' ? new Set(customPeriodSet_.map(Number)) : null;
    for (const [bi, from, to, pid] of chronoRanges) {
      if (allow && !allow.has(pid)) continue;
      const maxC = books[bi][2];
      for (let c = from; c <= Math.min(to, maxC); c++) seq.push({ book: bi, chapter: c, period: pid });
    }
  } else {
    let idxs;
    if (planType_ === 'ot') idxs = [...Array(46).keys()];
    else if (planType_ === 'nt') idxs = [...Array(27).keys()].map(i => i + 46);
    else if (planType_ === 'psalms') idxs = [22];
    else if (planType_ === 'gospels') idxs = [46, 47, 48, 49];
    else if (planType_ === 'customBooks') idxs = customBookSet_.map(Number).filter(bi => bi >= 0 && bi < books.length).sort((a,b)=>a-b);
    else idxs = [...Array(books.length).keys()];
    for (const bi of idxs) {
      for (let c = 1; c <= books[bi][2]; c++) seq.push({ book: bi, chapter: c, period: 0 });
    }
  }
  return seq;
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', terminateWorker);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && _workerPending.size === 0) terminateWorker();
  });
}

