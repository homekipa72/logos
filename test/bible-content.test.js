'use strict';
const assert = require('node:assert/strict');
const BibleContent = require('../js/bible-content.js');

function memoryCache() {
  const map = new Map();
  return {
    cacheGet: async (key) => map.has(key) ? map.get(key) : null,
    cachePut: async (key, value) => { map.set(key, value); },
    map
  };
}

function okResponse(html) {
  return {
    ok: true,
    status: 200,
    text: async () => html
  };
}

function failResponse(status) {
  return {
    ok: false,
    status,
    text: async () => ''
  };
}

async function run() {
  const mem = memoryCache();
  const verses = [{ n: 1, text: '한처음에 하느님께서 하늘과 땅을 창조하셨다.' }];
  const parseHtml = () => verses;

  // cache miss → network → put
  let fetches = 0;
  let r = await BibleContent.getChapter({
    bookCode: 'gn',
    chapter: 1,
    forceRefresh: false,
    parseHtml,
    fetchImpl: async (url) => {
      fetches++;
      assert.match(url, /book=gn/);
      assert.match(url, /chapter=1/);
      return okResponse('<html></html>');
    },
    deps: mem
  });
  assert.equal(r.source, 'network');
  assert.equal(r.verses.length, 1);
  assert.equal(fetches, 1);
  assert.ok(mem.map.has('gn/1'));

  // cache hit
  fetches = 0;
  r = await BibleContent.getChapter({
    bookCode: 'gn',
    chapter: 1,
    forceRefresh: false,
    parseHtml: () => { throw new Error('should not parse on cache hit'); },
    fetchImpl: async () => { fetches++; return okResponse(''); },
    deps: mem
  });
  assert.equal(r.source, 'cache');
  assert.equal(fetches, 0);

  // force refresh fetches again
  fetches = 0;
  r = await BibleContent.getChapter({
    bookCode: 'gn',
    chapter: 1,
    forceRefresh: true,
    parseHtml,
    fetchImpl: async () => { fetches++; return okResponse('<html></html>'); },
    deps: mem
  });
  assert.equal(r.source, 'network');
  assert.equal(fetches, 1);

  // HTTP error with cache → offline-cache
  r = await BibleContent.getChapter({
    bookCode: 'gn',
    chapter: 1,
    forceRefresh: true,
    parseHtml,
    fetchImpl: async () => failResponse(503),
    deps: mem
  });
  assert.equal(r.source, 'offline-cache');
  assert.ok(r.error);

  // HTTP error without cache → throw
  const mem2 = memoryCache();
  await assert.rejects(
    () => BibleContent.getChapter({
      bookCode: 'ex',
      chapter: 1,
      forceRefresh: false,
      parseHtml,
      fetchImpl: async () => failResponse(500),
      deps: mem2
    }),
    /서버 응답 오류/
  );

  // fetch throw without cache → throw
  await assert.rejects(
    () => BibleContent.getChapter({
      bookCode: 'ex',
      chapter: 2,
      parseHtml,
      fetchImpl: async () => { throw new Error('network down'); },
      deps: mem2
    }),
    /network down/
  );

  // fetch throw with cache → offline-cache
  await mem2.cachePut('ex/3', verses);
  r = await BibleContent.getChapter({
    bookCode: 'ex',
    chapter: 3,
    forceRefresh: true,
    parseHtml,
    fetchImpl: async () => { throw new Error('offline'); },
    deps: mem2
  });
  assert.equal(r.source, 'offline-cache');

  // chapterKey contract
  assert.equal(BibleContent.chapterKey('gn', 1), 'gn/1');
  assert.equal(BibleContent.DB_NAME, 'logos-bible');
  assert.equal(BibleContent.DB_VERSION, 1);
  assert.equal(BibleContent.STORE, 'chapters');

  console.log('bible-content tests: OK (cache hit/miss, force, offline fallback, errors)');
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
