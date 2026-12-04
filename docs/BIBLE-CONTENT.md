# bible-content.js 분리 기록

설계 근거: `BIBLE_READER_ARCHITECTURE_PROPOSAL.md`의 본문 조회·캐시 분리 범위.

## 책임

| 모듈 | 담당 |
|------|------|
| `js/bible-content.js` | IndexedDB(`logos-bible` v1 / `chapters`) 읽기·쓰기, `/api/bible` 요청, 오프라인 캐시 fallback, `getChapter` |
| `js/reader.js` | 책·장 UI, `extractVerses` 어댑터, 로딩/오류 문구, `currentVerses`·`renderChapter`, 읽음·prefetch 진행 UI |
| `js/extract-verses.js` | 공통 파서 (`LogosVerses`) |

IndexedDB 이름·버전·스토어·키(`책코드/장`)·절 배열 형식은 변경하지 않습니다.

## API

```js
await BibleContent.getChapter({
  bookCode, chapter, forceRefresh,
  parseHtml: (html) => extractVerses(html)
});
// → { verses, source: 'cache' | 'network' | 'offline-cache', error? }
```

## 테스트

- `test/bible-content.test.js` — cache hit/miss, force, offline fallback
- `test/bible-reader-workflow.test.js` — 스크립트 순서, SW/server 경로
