/* bible-content.js — 성경 본문 API 요청·IndexedDB 캐시 orchestration
 * DOM·읽음 상태·화면 문구는 다루지 않습니다. reader.js가 호출합니다.
 */
'use strict';

(function (root) {
  const DB_NAME = 'logos-bible';
  const DB_VERSION = 1;
  const STORE = 'chapters';

  function chapterKey(bookCode, chapter) {
    return String(bookCode) + '/' + String(chapter);
  }

  function db() {
    return new Promise(function (ok, no) {
      var r = indexedDB.open(DB_NAME, DB_VERSION);
      r.onupgradeneeded = function () {
        if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE);
      };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { no(r.error); };
    });
  }

  async function cacheGet(key, deps) {
    if (deps && typeof deps.cacheGet === 'function') {
      try { return await deps.cacheGet(key); } catch (e) { return null; }
    }
    try {
      var d = await db();
      return await new Promise(function (ok, no) {
        var r = d.transaction(STORE).objectStore(STORE).get(key);
        r.onsuccess = function () { ok(r.result); };
        r.onerror = function () { no(r.error); };
      });
    } catch (e) {
      return null;
    }
  }

  async function cachePut(key, value, deps) {
    if (deps && typeof deps.cachePut === 'function') {
      return deps.cachePut(key, value);
    }
    try {
      var d = await db();
      return await new Promise(function (ok, no) {
        var t = d.transaction(STORE, 'readwrite');
        t.objectStore(STORE).put(value, key);
        t.oncomplete = function () { ok(); };
        t.onerror = function () { no(t.error); };
        t.onabort = function () { no(t.error); };
      });
    } catch (e) {
      return null;
    }
  }

  /**
   * @param {object} opts
   * @param {string} opts.bookCode CBCK 책 코드
   * @param {number|string} opts.chapter
   * @param {boolean} [opts.forceRefresh]
   * @param {(html:string)=>Array<{n:number,text:string}>} opts.parseHtml
   * @param {typeof fetch} [opts.fetchImpl]
   * @param {{cacheGet?:Function,cachePut?:Function}} [opts.deps] 테스트용 캐시 주입
   * @returns {Promise<{verses:Array, source:'cache'|'network'|'offline-cache', error?:Error}>}
   */
  async function getChapter(opts) {
    opts = opts || {};
    var bookCode = opts.bookCode;
    var chapter = opts.chapter;
    var forceRefresh = !!opts.forceRefresh;
    var parseHtml = opts.parseHtml;
    var fetchImpl = opts.fetchImpl || (typeof fetch === 'function' ? fetch.bind(root) : null);
    var deps = opts.deps || null;
    if (!bookCode || chapter == null || chapter === '') throw new Error('bookCode와 chapter가 필요합니다.');
    if (typeof parseHtml !== 'function') throw new Error('parseHtml이 필요합니다.');

    var key = chapterKey(bookCode, chapter);

    if (!forceRefresh) {
      var cached = await cacheGet(key, deps);
      if (cached && cached.length) return { verses: cached, source: 'cache' };
    }

    if (!fetchImpl) {
      var onlyCache = await cacheGet(key, deps);
      if (onlyCache && onlyCache.length) return { verses: onlyCache, source: 'offline-cache' };
      throw new Error('네트워크를 사용할 수 없습니다.');
    }

    try {
      var r = await fetchImpl('/api/bible?book=' + encodeURIComponent(bookCode) + '&chapter=' + chapter);
      if (!r.ok) throw new Error('성경 본문 서버 응답 오류 (' + r.status + ')');
      var html = await r.text();
      var verses = parseHtml(html);
      if (!verses || !verses.length) throw new Error('본문을 해석하지 못했습니다.');
      await cachePut(key, verses, deps);
      return { verses: verses, source: 'network' };
    } catch (e) {
      var fallback = await cacheGet(key, deps);
      if (fallback && fallback.length) {
        return { verses: fallback, source: 'offline-cache', error: e };
      }
      throw e;
    }
  }

  var api = {
    DB_NAME: DB_NAME,
    DB_VERSION: DB_VERSION,
    STORE: STORE,
    chapterKey: chapterKey,
    db: db,
    cacheGet: cacheGet,
    cachePut: cachePut,
    getChapter: getChapter
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.BibleContent = api;
})(typeof window !== 'undefined' ? window : globalThis);
