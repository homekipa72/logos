# Logos 성경 읽기 모듈 분리 아키텍처 설계 보고서

## 1. 요약

다음 단계로 `reader.js`에서 **성경 본문 조회와 장 캐시 책임을 먼저 분리**하는 방안을 제안합니다. 첫 변경에서는 새로운 성경 검색 기능을 추가하거나 읽기 화면 전체를 재작성하지 않습니다. 현재의 가톨릭 성경 제공처, CBCK 책 코드, 응답 파싱 방식, IndexedDB 데이터 형식, 읽음 기록과 화면 동작을 보존하면서 네트워크·캐시 경계를 `bible-content.js`로 추출하는 것이 목표입니다.

`reader.js`는 책·장 선택, 화면 상태와 DOM 렌더링, 읽음 표시 및 계획·묵상 기능과의 조정을 계속 담당합니다. 계산 규칙이 충분히 독립적이라는 근거가 확인될 때만 후속 작업으로 `bible-reader-domain.js`를 검토합니다. 따라서 이 보고서에서 실제 첫 구현 대상으로 제안하는 새 파일은 `bible-content.js` 하나입니다.

**구현·검증 상태:** `bible-content.js` 분리 범위를 현재 프로젝트에 통합했습니다. `npm test`, `npm run lint`, `npm run check:cache`, `npm run test:e2e`가 모두 종료 코드 0으로 완료됐습니다(E2E 27개 통과, 1개 건너뜀). `bible-reader-domain.js`는 여전히 미구현 후속 후보입니다.

## 2. 현행 구조와 확인된 연결

현재 성경 읽기의 주요 구현은 `js/reader.js`에 집중되어 있습니다.

- `loadChapter(force)`가 선택된 책·장을 기준으로 IndexedDB 캐시를 확인하고, 캐시가 없거나 강제 새로고침이면 `/api/bible?book=...&chapter=...`를 요청합니다.
- 책 코드는 현재 `books[selectedBook][3]`에서 가져오며, 이는 서버의 CBCK 원문 요청 계약입니다.
- 응답 HTML은 `reader.js`의 파서 어댑터에서 공식 본문 구조(`#bibleContents`)를 우선 처리하고, 공통 `LogosVerses`의 텍스트 파싱 경로로 대체합니다.
- `db()`, `cacheGet()`, `cachePut()`은 IndexedDB의 `logos-bible` 데이터베이스, 버전 `1`, `chapters` object store를 사용합니다. 캐시 키는 `책 코드/장 번호`이고 값은 절 객체 배열입니다.
- `prefetchBook()`은 같은 API·파서·캐시를 사용해 책 단위로 본문을 미리 저장합니다. 장별 진도 수량 갱신과 다운로드 진행 상태 표시는 화면/진도 로직과 연결되어 있습니다.
- `renderChapter()`는 절 DOM 생성, 읽음 표시, 계획 진도, 각주, 글자 설정, 대시보드 갱신을 처리합니다. 이 화면 로직은 첫 콘텐츠 분리 범위에 포함하지 않습니다.

호출 경계와 연결된 검증은 기존 `test/extract-verses.test.js`, `test/bible-handler.test.js`, `test/ui-smoke.node.js`, `test/ui-smoke.spec.js` 및 계획 완료 회귀 테스트에서 찾을 수 있습니다. 다만 IndexedDB 조회/저장과 브라우저 본문 흐름을 독립적으로 검증하는 `bible-content` 전용 테스트는 아직 없습니다.

## 3. 설계 원칙

1. **가톨릭 성경 원문을 유지합니다.** 요청 경로 `/api/bible`, CBCK 책 코드, 응답 형식과 현재 공식 본문 파싱 규칙을 교체하지 않습니다.
2. **저장 호환성을 유지합니다.** IndexedDB 이름·버전·object store·키·절 객체 배열을 변경하거나 캐시를 초기화하지 않습니다.
3. **읽기 상태는 reader와 기존 계획 모듈의 책임으로 남깁니다.** `verseRead`, `chapterRead`, `verseTotal`, 계획별 읽음 기록을 콘텐츠 모듈로 이동하지 않습니다.
4. **첫 변경은 이동과 행동 변경을 분리합니다.** 사용자에게 보이는 문구, 오류 표시, 재시도 정책, 강제 새로고침 동작을 바꾸지 않습니다.
5. **의존 방향을 단방향으로 둡니다.** `reader.js`가 본문 콘텐츠 모듈을 호출하며, 콘텐츠 모듈은 DOM이나 앱 전역 화면 상태를 직접 변경하지 않습니다.
6. **실제 경계를 테스트로 고정합니다.** 요청/캐시/오프라인 fallback을 단위 테스트로 검증하고, 브라우저에서는 화면 연결과 기존 읽기 기능을 확인합니다.

## 4. 목표 파일 구조

첫 단계에서의 구조는 다음과 같습니다.

```text
js/
├── storage.js                 # 기존 안전 저장소 래퍼
├── data.js                    # 73권 목록과 CBCK 책 코드
├── extract-verses.js          # 공통 성경 절 파싱 지원
├── bible-content.js           # 본문 API 요청·IndexedDB 캐시 orchestration
├── plans-domain.js            # 말씀의 길 일정·진도 계산
├── plans-storage.js           # 계획 읽음 상태 저장·복구
├── plans-ui.js                # 계획 UI
├── reader.js                  # 성경 읽기 UI·책/장 이동·읽음·본문 DOM 렌더
├── settings-domain.js         # 설정값 계산 규칙
├── settings-ui.js             # 테마·읽기 표시 설정 UI
└── app.js                     # 화면 전환과 초기화 조정

test/
├── bible-content.test.js          # 본문 요청·파싱 위임·캐시 fallback 단위 테스트
├── bible-reader-workflow.test.js  # 스크립트 순서·서버·서비스워커·연결 계약 테스트
├── extract-verses.test.js         # 기존 원문 파서 회귀 테스트 유지
├── bible-handler.test.js          # 서버 API 핸들러 테스트 유지
└── ui-smoke.spec.js               # 읽기 화면·사용자 동작 E2E 보강
```

`bible-reader-domain.js`는 이 첫 단계의 산출물이 아닙니다. 장 이동·읽음 상태 계산 등에서 순수하고 명확한 경계가 확인될 때 별도 설계와 테스트를 추가합니다.

## 5. 모듈 책임과 제안 API

### `bible-content.js`

담당 범위는 다음으로 제한합니다.

- 현재 IndexedDB 설정을 사용한 장 캐시 읽기와 쓰기
- 캐시 정책에 따른 `/api/bible` 요청
- 응답 HTML을 현재 파서 어댑터에 전달해 절 배열을 얻는 연결
- 네트워크 실패 시 기존에 캐시가 있다면 오프라인 fallback 제공
- 책 단위 사전 다운로드가 사용할 수 있는 캐시/조회 API 제공

콘텐츠 모듈은 `document.querySelector`, 상태 표시 요소, `currentVerses`, 읽음 상태, `renderChapter()`를 직접 조작하지 않습니다. API 오류 상태 문구와 화면 갱신은 호출자인 `reader.js`가 계속 소유합니다.

제안 인터페이스의 개념은 다음과 같습니다. 정확한 이름·인자 형태는 테스트와 실제 추출 시 확정하되, 동작 계약은 이동 중 바꾸지 않습니다.

```js
const result = await bibleContent.getChapter({
  bookCode,
  chapter,
  forceRefresh,
  parseHtml: html => parseCatholicChapter(html, bookIndex, chapter)
});

// result: { verses, source }
// source 후보: 'cache', 'network', 'offline-cache'
```

파서 함수를 인자로 전달하면 콘텐츠 모듈은 DOM 파서나 `books` 전역에 강하게 결합되지 않고 Node에서 요청·캐시 정책을 테스트할 수 있습니다. 생산 환경의 파서는 현재 `reader.js`의 공식 구조 우선 처리와 `LogosVerses` 텍스트 fallback을 그대로 보존하는 어댑터여야 합니다. 이 어댑터를 이 리팩터링에서 함께 재설계하지 않습니다.

사전 다운로드는 현재 `prefetchBook()`의 진행 UI와 `verseTotal` 저장을 reader 쪽에 남기면서, 장별 캐시 확인·누락 장 조회·저장을 콘텐츠 API에 위임하도록 합니다. 책의 장 수와 표시 이름은 계속 `data.js`의 `books`를 사용합니다.

### `reader.js`

계속 유지할 책임:

- 현재 책·장 선택 상태 및 책/장 이동
- 화면 DOM 갱신, 로딩·오류·오프라인 안내 문구 표시
- 절 렌더링, 읽음 표시, 선택/복사 기능
- 기본 읽음 기록과 `plans-*` 모듈로의 계획 읽음 위임
- 묵상·구절 보관·설정 UI 등 기존 기능 간 조정
- 사전 다운로드 진행률 및 장별 통계 갱신

`loadChapter()`는 화면 상태를 갱신한 다음 `bibleContent.getChapter(...)`를 부르고, 반환된 절 배열을 `currentVerses`에 넣어 기존 `renderChapter()` 흐름을 사용하도록 바꿉니다. UI 호출자와 전역 함수 이름은 첫 추출에서 유지합니다.

### 기존 모듈

- `data.js`: 책 순서·책 수·CBCK 코드의 기존 정의를 계속 소유합니다.
- `extract-verses.js`: 공통 파서와 기존 fixture 테스트를 계속 유지합니다.
- `api/bible.js`: 외부 가톨릭 원문 프록시·검증·요청 제한·서버 캐시를 계속 소유합니다.
- `plans-domain.js`, `plans-storage.js`: 계획 순서/진도 계산과 계획별 읽음 저장을 계속 소유합니다.
- `settings-ui.js`: 글꼴·크기·줄 간격 적용만 담당하며 본문 조회·IndexedDB에 관여하지 않습니다.

## 6. 의존 및 로드 흐름

제안하는 연결은 다음과 같습니다.

```text
index.html / app.js
        │ 화면 진입·책/장 선택
        ▼
     reader.js ───────────────► settings-ui.js (표시 설정 적용)
        │
        │ getChapter / cache API
        ▼
  bible-content.js ──────────► IndexedDB: logos-bible v1 / chapters
        │
        ├── fetch ───────────► /api/bible ─► 공식 가톨릭 원문
        │
        └── parseHtml adapter ► 현재 공식 구조 파서 + LogosVerses fallback
```

새 `bible-content.js`는 `extract-verses.js`와 `data.js` 다음, `reader.js`보다 앞에서 로드하는 것이 자연스럽습니다. 다만 파서 어댑터를 인자로 제공할지, 공통 파서 API를 직접 호출할지는 추출 전 함수 호출자와 classic script 전역을 다시 확인하고 결정합니다. `settings-ui.js`는 이미 `reader.js`보다 앞서 로드되는 구조를 유지합니다. `app.js`는 기존처럼 조정자이자 마지막 스크립트로 둡니다.

새 자산을 만들면 `index.html`뿐 아니라 현재 Node 정적 제공 허용 목록인 `server.js`, 서비스 워커의 `sw.js` 셸 목록과 `CACHE_VERSION`, `.shell-hash.json` 검사 결과도 함께 갱신해야 합니다.

## 7. 단계별 구현 및 승인 게이트

### 1단계 — 호출자·상태 기준선

`loadChapter()`, `prefetchBook()`, `cacheGet()`, `cachePut()`, 로컬 `extractVerses()`와 이들을 부르는 책/장 이동·읽기 진입 함수를 정리합니다. 네트워크 경합 처리와 요청 취소 여부, 연속 장 이동 때 기존 동작도 조사합니다. IndexedDB 스키마와 verse object 필드를 기록합니다.

**완료 기준:** 함수 호출 지도, 저장·API·화면 계약 목록, 수정 전 상태와 기존 테스트가 문서화됨.

### 2단계 — 현재 동작을 고정하는 테스트

`bible-content.test.js`를 이동 전에 추가합니다. 캐시 hit, 캐시 miss 후 fetch, force refresh, HTTP 오류, fetch 예외와 offline-cache fallback, 파서 예외, IndexedDB 사용 불가 동작을 기존 구현 기준으로 테스트합니다. `prefetchBook()`의 cache hit/miss와 실패 카운트도 브라우저 회귀 케이스를 선정합니다.

**완료 기준:** 리팩터링 전 현재 동작을 설명하는 테스트가 통과하고 assertion이 실패를 약화하지 않음.

### 3단계 — 본문 콘텐츠 경계 추출

`db/cacheGet/cachePut` 및 본문 API 조회·오류 fallback을 `bible-content.js`로 옮깁니다. 로직을 옮기면서 IndexedDB 버전·store 이름·cache key·데이터 구조를 바꾸지 않습니다. parser adapter는 현재 구현과 동일한 결과를 내야 합니다.

**완료 기준:** 새 단위 테스트가 통과하고 성공/실패 결과를 UI 없이 확인할 수 있음.

### 4단계 — reader 어댑터 연결

`loadChapter()`와 `prefetchBook()`가 콘텐츠 모듈을 호출하도록 바꾸되, UI 상태 문구·로딩 표시·`currentVerses` 할당·`renderChapter()` 호출 순서를 보존합니다. 비동기 장 이동 경합이 발견되면 별도 기능 변경으로 섞지 말고 기존 현상을 먼저 테스트·보고합니다.

**완료 기준:** 책/장 이동, 강제 새로고침, 오프라인 복구, 사전 다운로드가 기존 방식대로 동작함.

### 5단계 — 브라우저·오프라인 연결

`index.html`의 classic script 순서를 갱신하고 `server.js`에 정적 파일 경로를 추가합니다. `sw.js` 셸 목록과 캐시 버전을 업데이트한 뒤 브라우저에서 네트워크 연결 상태와 캐시 상태를 바꿔 온라인/오프라인 경로를 확인합니다.

**완료 기준:** 새 모듈이 네트워크와 오프라인 셸 양쪽에서 로드되고, 본문 캐시는 기존 IndexedDB를 사용함.

### 6단계 — 문서·CI 연결

`bible-content.test.js`와 `bible-reader-workflow.test.js`를 `npm test`에 등록하고 `MODULES.md`, `ARCHITECTURE.md`, `AI_RULES.md`를 갱신합니다. GitHub Actions 기존 gate는 제거하거나 완화하지 않습니다.

**완료 기준:** 새 책임·의존 방향·테스트 위치가 문서와 CI 명령에서 일치함.

### 7단계 — 전체 회귀 게이트

변경 성격상 다음 순서로 실행합니다.

```bash
node test/bible-content.test.js
node test/bible-reader-workflow.test.js
node test/extract-verses.test.js
node test/bible-handler.test.js
npm test
npm run lint
npm run check:cache
npm run test:e2e
```

E2E는 읽기 화면 진입, 장 이동, 계획 읽기 중 본문 표시, 절 선택/복사, 오프라인 본문, 작은 화면 반응형·접근성까지 확인합니다. 미실행 항목이나 외부 의존성으로 건너뛴 검사는 결과에 명시합니다.

## 8. 위험과 완화

| 위험 | 왜 중요한가 | 완화 방법 |
|---|---|---|
| IndexedDB 포맷 변경 | 기존 기기 저장 본문이 손실되거나 읽히지 않을 수 있음 | DB 이름·버전·store·키·값을 고정하고 migration을 추가하지 않음 |
| 본문 파싱 차이 | 절 번호·본문이 달라질 수 있으며 기존 CBCK 형식 호환이 깨질 수 있음 | 구조 파서와 텍스트 fallback을 fixture로 보존하고 파싱 코드를 별도 behavioral change로 수정하지 않음 |
| offline fallback 차이 | 인터넷이 끊겼을 때 본문 표시 실패 가능 | cache hit·network failure·fallback/no fallback을 별도 테스트로 구분 |
| 계획 읽음 상태와 혼합 | 같은 장이어도 기본 기록/계획별 기록이 다름 | `verseRead`, `chapterRead`, 계획 저장 상태는 reader·plans 모듈에 남김 |
| 사전 다운로드 정책 변화 | 책 전체 다운로드 속도·재개 및 진행률이 바뀔 수 있음 | 기존 순차 다운로드, cache hit skip, delay, fail count를 먼저 테스트하고 보존 |
| 공통 API 및 모듈 호출자 누락 | `reader.js` 외에서 cache 또는 parser를 호출할 수 있음 | `rg`로 호출자를 재검색하고 테스트, `server.js`, `sw.js` 목록을 함께 갱신 |

## 9. 제외 범위와 다음 후보

첫 구현에서 성경 검색 UI/기능, 본문 원문 공급처 변경, 책/장 데이터 재구성, 읽음 저장 구조 변경, 계획 계산 이동, 묵상 연결 변경, CSS 분리 및 읽기 화면 디자인 변경은 제외합니다. 본문 검색은 별도 요구와 검색 대상·인덱스·오프라인 범위가 확정된 뒤 독립 설계로 진행하는 것이 좋습니다.

콘텐츠 모듈 분리가 완료되고 회귀가 확인된 이후, `reader.js`에 남은 순수한 책·장 이동 또는 읽음 상태 계산이 충분히 독립 가능한지 조사해 `bible-reader-domain.js`를 다음 후보로 검토합니다.

## 10. 결론

성경 읽기 기능의 다음 안전한 분리 단위는 `reader.js` 전체가 아니라 **본문 조회와 IndexedDB 캐시 orchestration**입니다. `bible-content.js`부터 기존 데이터·가톨릭 성경 본문·읽기 화면 동작을 그대로 보존해 추출하고, 독립 테스트와 전체 회귀 검증을 통과한 후 다음 경계를 결정하는 것이 Logos의 점진적 모듈화 목표에 가장 부합합니다.
