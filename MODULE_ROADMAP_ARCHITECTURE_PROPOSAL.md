# Logos 모듈 분리 로드맵 — 아키텍처 제안

> **문서 성격:** 이 문서는 `/home/ubuntu/logos-main-review/logos-main/ARCHITECTURE.md`, `MODULES.md`, `AI_RULES.md` 및 제공된 후보별 검토 결과를 합성한 **향후 작업 제안**이다. 구현 지시서나 승인된 작업 계획이 아니며, 어떤 모듈도 이 문서 작성으로 분리·완료된 것이 아니다. 코드, 저장 데이터, 테스트, 배포 설정은 변경하지 않았다. 각 구현은 별도 범위 승인, 실제 호출자·파일·테스트 확인 및 단계별 게이트를 거쳐야 한다.

## 1. 요약과 현황 구분

Logos는 단일 HTML 셸과 `defer` classic script의 전역 계약으로 동작한다. 이미 검증된 분리 패턴은 `settings-domain.js` → `settings-ui.js`, `notes-domain.js` → `notes.js`, 그리고 `plans-domain.js` / `plans-storage.js` / `plans-ui.js`의 분담이다. 이 패턴을 기준으로 하되, 파일을 나누는 것 자체를 목표로 삼지 않는다.

현황은 아래처럼 구분한다.

| 항목 | 현재 상태 | 로드맵상 의미 |
|---|---|---|
| 설정 도메인/UI | **이미 분리됨**: `js/settings-domain.js`, `js/settings-ui.js` | 완료된 기준 경계로 취급한다. 새로 분리할 대상으로 세지 않으며, 기존 설정 저장 키·표시 동작을 기준선으로 회귀 확인한다. |
| 묵상 도메인/UI | **이미 분리됨**: `js/notes-domain.js`, `js/notes.js` | 완료된 기준 경계. legacy 분류 및 기존 노트/구절 저장 계약을 유지한다. |
| 성경 본문 콘텐츠 | 앞서 제안됐으나 **아직 미구현** | 후속 후보 `bible-content.js`. 본문/API·IndexedDB 경계만 작은 책임으로 검토한다. 공식 CBCK 가톨릭 본문과 오프라인 의미를 보존해야 한다. |
| 읽기 계산 | 후보 검토상 경계 미입증 | `bible-reader-domain.js`를 선제 생성하지 않는다. `plans-domain.js` 계산을 복제하지 않고 순수성/호출 계약이 테스트로 입증된 경우만 조건부 검토한다. |
| 통계/Worker, 배지, 백업, 계정·동기화 | 기존 파일에서 작동 중이나 분리 후보의 독립 경계 또는 전용 테스트가 부족 | 즉시 파일 이동보다 계약 테스트를 앞세운다. 특히 Worker·인증서·복원·계정 전환은 추출 단계의 진입 조건을 엄격히 둔다. |

우선순위는 **통합 위험, 독립성의 입증 정도, 사용자 가치와 검증 가능성**을 함께 본다. 설정 마무리와 작은 본문 경계는 비교적 범위가 선명하다. 이후 reader 계산은 미뤄질 수 있고, stats/badges/backup/cloud는 단순히 책임이 많다는 이유만으로 분리하지 않는다. 이 단계 순서는 의도된 검토 순서이며 병렬 구현 목록이 아니다.

## 2. 불변 원칙 및 보존 계약

1. **기능 하나씩, 단계당 한 책임:** 한 변경 단위에서 둘 이상의 독립 기능을 이동하거나 동작 변경과 대규모 파일 이동을 섞지 않는다. 앞 단계 게이트가 통과되기 전 다음 단계를 시작하지 않는다.
2. **Classic script 유지:** ES module/번들러 전환은 이 로드맵 범위가 아니다. 기존 `window` 전역 함수·상태와 `index.html`의 `defer` 순서를 먼저 기록하고 유지한다. 어댑터가 필요하면 한 방향으로만 둔다. `app.js`는 초기화·라우팅 조정자이며 마지막 로드 원칙을 유지한다.
3. **정적 배포 계약:** 새 브라우저 스크립트가 생기면 `server.js`의 정적 파일 allowlist, `index.html` 참조, `sw.js` 오프라인 셸/정적 자산 목록, 서비스워커 캐시 버전을 함께 확인한다. 캐시 버전 변경은 필요성 확인 후에만 하고 `npm run check:cache`로 검증한다.
4. **공식 본문:** `data.js`의 한국천주교주교회의(CBCK) 가톨릭 성경 73권의 순서·인덱스·책명·장 수·CBCK 원문 코드를 바꾸거나 다른 성경 데이터로 대체하지 않는다. API 응답/파싱은 공식 CBCK HTML의 `#bibleContents` 우선, `LogosVerses` 텍스트 폴백 계약을 따른다.
5. **읽음/계획 기록:** `verseKey(bookIndex, chapter)`의 `책인덱스:장번호` 형식, `verseRead_v1`/`chapterRead_v1` 및 기본 읽음 기록과 `planReadingState` 등 계획별 기록의 분리를 보존한다. 계획 순서·진도 공식은 `plans-domain.js`와 기존 plans API를 단일 소유자로 둔다.
6. **로컬 저장·백업:** 기존 local data, 저장 키와 직렬화, v1/v2 backup 필드·복구 순서·최대 3개 recovery 목록 및 legacy 키를 보호한다. 새 모듈로 이동하더라도 읽기/쓰기 경로·migration/backfill 의미를 바꾸지 않는다.
7. **계정·동기화:** `SYNC_KEYS` allowlist, 허용 payload 의미, 3-way 병합, 누락 키 제거 규칙, 사용자 전환 시 격리·재수화 순서, 게스트 로컬 저장을 보호한다. 백업 JSON과 Supabase 동기화는 대체 관계가 아니다. 개인 묵상 데이터를 추가 수집·축소하지 않는다.
8. **접근성·UI:** DOM ID, `data-action`/`data-*`, aria 상태, 오류/로딩 문구와 키보드 동작은 계약이다. 과거 E2E **A11Y-05는 현재 기준인 가톨릭 본문 기대값을 유지**하며, 테스트 기대값을 임의 변경해 통과시키지 않는다.
9. **최소 범위:** AI_RULES에 따라 요청 외 정리·리네임·전역 포맷·대규모 CSS 분할·서버 스키마 변경을 동반하지 않는다. 새 추상화는 실제 중복 또는 독립적인 소비자/책임과 테스트 이득이 증명될 때만 만든다.

## 3. 단계별 순차 로드맵

### 단계 0 — 설정 경계 기준선 및 마무리 확인

**상태:** 설정 도메인/UI 파일은 이미 분리됐다. 본 단계는 새 추출이 아니라 기존 분리 상태가 완료 기준에 부합하는지 확인하고 로드맵 기준선을 확정하는 후속 게이트다.

- **목표/범위:** 정규화·허용값 규칙과 화면 적용/저장을 분리된 상태로 유지하고 본문 렌더 책임을 reader에 남긴다. 추가로 설정 파일을 더 쪼개지 않는다.
- **책임:** `settings-domain.js`는 DOM/store 비의존 기본값·허용값·정규화·시스템 테마 해석을 소유. `settings-ui.js`는 UI 적용 및 기존 설정 키 저장을 소유.
- **목표 구조/API:** 현 구조 유지: `js/settings-domain.js` → `js/settings-ui.js`; 기존 도메인 공개 함수/값과 UI 초기화/호출 연결을 그대로 사용한다. 이 제안은 현재 이름을 새로 확정하거나 변경하지 않는다.
- **의존 방향:** `settings-ui` → `settings-domain`, `storage.js` 및 설정 DOM. `settings-domain`은 DOM·저장소·reader에 의존하지 않는다.
- **보존 계약:** `themePref`, `fontFamily`, `fontSize`, `lineHeight`, `hideNotes`; `index.html` 설정 컨트롤 ID/action; `applyTextStyle` 흐름; 성경 본문 마크업·각주/렌더는 reader 소유.
- **테스트/완료 게이트:** `node test/settings-domain.test.js`, `node test/settings-workflow.test.js`, 설정 시나리오가 있는 `test/ui-smoke.spec.js`. 현행 분리와 CI 연결을 확인하고, 실제 미완료 결함이 확인될 때만 별도 작은 수정안을 제안한다. 모두 통과해야 단계 1 검토로 진행한다.

### 단계 1 — 성경 본문 콘텐츠 경계 (`bible-content`)

**상태:** 앞서 작성된 제안이며 **아직 구현되지 않았다**. 이 단계는 본문 획득·파싱·캐시 오케스트레이션 후보만 다루고 reader 도메인 계산을 포함하지 않는다.

- **목표/범위:** 필요성과 실제 책임 경계를 확인한 뒤, 네트워크 조회·본문 추출·IndexedDB 장 캐시/오프라인 fallback을 `reader.js`의 선택·표시 로직에서 분리한다. 동작 변경이 아닌 이동을 우선한다.
- **책임:** 신규 콘텐츠 모듈은 API 요청/응답 처리, 공식 HTML 파싱을 위한 기존 `extract-verses.js` 사용, IndexedDB 조회·저장과 force refresh/fallback 의미를 맡는다. 화면 렌더·선택 상태·읽음 저장은 맡지 않는다.
- **목표 파일 구조/API 방향:** `js/bible-content.js`(조건부 신규), 기존 `js/extract-verses.js`, `api/bible.js`, `js/reader.js`. API는 예를 들어 `getChapterVerses({bookCode, chapter, forceRefresh}) -> Promise<Array<{n,text}>>` 같은 입력/출력 경계를 지향하되, 실제 기존 호출·오류 계약 확인 후에만 확정한다. 기존 `/api/bible?book=<CBCK코드>&chapter=<번호>` 요청 의미를 유지한다. IndexedDB `logos-bible` DB v1, `chapters` store, `<CBCK코드>/<장번호>` 키 및 절 객체 배열 값은 유지한다.
- **의존 방향:** `reader.js` → 콘텐츠 API → `/api/bible`, `extract-verses.js`, IndexedDB/browser API. 콘텐츠 모듈은 `reader`의 DOM, 전역 화면 상태, 읽음 저장, 계획 UI에 역의존하지 않는다.
- **보존 계약:** 공식 `#bibleContents` 우선/`LogosVerses` fallback, 절 객체 `{n,text}`, IndexedDB 스키마/캐시 키, 오프라인 캐시 fallback, force refresh, 로딩/오류 처리의 관찰 가능한 의미, 현재 본문 표시·`currentVerses` 배정 후 `renderChapter` 흐름, 가톨릭 본문 기대값.
- **테스트/완료 게이트:** 기존 `node test/extract-verses.test.js`, `node test/bible-handler.test.js`, API/cache 및 UI smoke/E2E에 캐시 hit/miss, 오프라인 fallback, 강제 갱신, 잘못된 응답, 공식 본문 fixture를 추가/식별한다. `server.js` allowlist·`index.html` 순서·`sw.js` shell/asset 및 cache version·`npm run check:cache`를 확인한다. 해당 테스트와 회귀가 통과하고 추출 전후 응답/화면 동작이 일치할 때만 완료.

### 단계 2 — 조건부 reader 순수 계산 경계

**상태:** 기본 계획에서는 **보류**. 후보 검토에서 독립 경계가 입증되지 않았다. 본문 콘텐츠 추출과 합치거나 이름만으로 선제 모듈을 만들지 않는다.

- **목표/범위:** 실제 중복 또는 UI와 분리된 순수 계산 소비자가 확인되는 경우에만 해당 계산 하나를 추출한다. 책·장 선택/이동 전체나 plans 계산을 포괄하는 일반화는 하지 않는다.
- **책임:** 조건부 `js/bible-reader-domain.js`는 명확한 입력에 대한 순수 계산만 맡는다. 장 선택 상태·DOM·저장·렌더는 `reader.js`; 계획 공식은 `plans-domain.js` 소유.
- **목표 파일 구조/API 방향:** 현재 파일은 `js/reader.js`와 `js/plans-domain.js`만 유지. 착수 근거와 입출력 표를 테스트로 입증할 때만 신규 `js/bible-reader-domain.js` 및 단위 테스트를 제안한다. API는 결정론적 입력→값 반환 형태, DOM/전역 없는 형태로 한정한다.
- **의존 방향:** 향후 `reader.js` → 순수 reader 계산 모듈. 그 모듈은 DOM·storage·reader 전역·plans UI에 의존하지 않으며 계획 계산은 기존 API를 호출하는 상위 조정이 담당한다.
- **보존 계약:** 전역 `loadChapter`, `selectBook`, `selectChapter`, `moveChapter`, `openReading` 등 호출명·인자 의미와 classic defer 순서; `verseKey` 형식; 73권 인덱스; 일반/계획 읽음 상태 분리; 계획 진도는 `buildSeqForPlan`, `planChapterDone`, `planVerseMarks`, `setPlanChapterDone` 계열에 위임.
- **테스트/완료 게이트:** 현재 관련 `ui-smoke.node`, `extract-verses`, `bible-handler`를 기준선으로 확인한다. 추출 전에 장 경계·책 이동·계획 시퀀스 회귀를 고정하고 새 모듈 단위 테스트에서 DOM/store 부재와 동일 입력 동일 출력 확인. 순수성·중복 없음·단방향 의존을 코드 리뷰와 테스트로 입증하지 못하면 단계 자체를 건너뛰고 `reader.js`를 국소 유지한다.

### 단계 3 — 통계 계산과 화면 경계 (`stats-domain` 우선, UI는 기존 소유)

- **목표/범위:** 통계 기능을 파일 수 기준으로 나누지 않고, 필요할 경우 순수 통계 집계 한 책임만 추출한다. 차트/UI는 기존 `stats.js`에 남기며 Worker 전체 분할은 범위 밖이다.
- **책임:** 조건부 `stats-domain.js`는 입력 받은 메타·읽음/계획 집계의 순수 결과만 산출. `stats.js`는 전역 `stats()` 진입, DOM/Chart 표현·접근성 상태와 Worker 선택/동기 fallback 조정을 유지. `worker.js`는 현 메시지 라우팅·요청 수명·fallback 프로토콜을 그대로 소유한다.
- **목표 파일 구조/API 방향:** 현 `js/worker.js`, `js/stats.js` 유지. 경계 증명 시 `js/stats-domain.js`, `test/stats-domain.test.js`, `test/worker-protocol.test.js` 후보. API는 TypedArray/명시 메타 입력→기존 `progress` 결과 스키마(`perTotal`, `perDone`, `otT`, `otD`, `ntT`, `ntD`, `bookStats`)와 호환되는 계산 함수.
- **의존 방향:** `data.js` 및 기존 상태 → 순수 집계/Worker 계산 → `stats.js`의 결과 해석·차트/DOM. Worker가 UI를 역참조하지 않는다. Worker 내부 파일 분할은 현재 보류한다.
- **보존 계약:** `stats()` 전역, `worker.js` 선행 defer, `workerCall(type,payload,opts)` 및 `init/progress/encode/decode/buildPlan` 타입, 요청 응답 형식·timeout/queue/terminate·전달 버퍼·fallback, 평탄 73권 비트맵과 `bi=46` OT/NT 경계 및 동기/Worker 결과 동일성. 백업 인코딩이나 계획 순서는 바꾸지 않는다.
- **테스트/완료 게이트:** 빈/손상 입력·OT/NT·절/계획 집계·상위 12권 순서를 단위 테스트, Worker와 동기 결과 비교, TypedArray 전송 복사, 미지원/오류/timeout/큐 초과/유휴 종료, `buildPlan` 유형 및 encode/decode 왕복을 검증한다. 실제 순수 계산 이득·UI 분리·프로토콜 동등성이 입증되지 않으면 새 파일을 만들지 않는다. E2E 및 접근성 smoke 포함.

### 단계 4 — 배지 도메인과 UI 경계 (조건부, `badges.js` 내부 테스트 우선)

- **목표/범위:** 지금은 구조 이동보다 수여·인증서 저장 동작의 전용 테스트를 보강한다. 이후 배지 판정이 UI/Canvas/인증서 표현과 무관하게 재사용될 때만 배지 계산 하나를 분리한다. 인증서 저장/UI를 함께 옮기지 않는다.
- **책임:** 우선 기존 `js/badges.js`가 전역 API, 정의·진행 판정·수여·인증서 명시 발급·Canvas/보관함을 유지. 조건부 도메인만 배지 정의/계산/완료 전이처럼 독립 증명된 한 책임을 맡는다.
- **목표 파일 구조/API 방향:** 현 `js/badges.js` 및 `test/badge-definitions.test.mjs` 유지. 별도 경계가 입증될 때만 `js/badges-domain.js` 및 저장/행동 테스트 후보. 도메인 API는 books/chrono/plan-progress/읽음 상태 입력에 대한 정의·진행 결과 반환 형태로 하고 저장·DOM·Canvas에 손대지 않는다.
- **의존 방향:** `badges.js` UI/저장 조정 → (조건부) 배지 도메인 → 명시적으로 전달된 데이터. `data.js`, `plans-domain`/기존 계획 상태의 소유권은 그대로.
- **보존 계약:** `data.js` 73권 순서·인덱스·CBCK 코드/장 수와 `chronoRanges`; `book_<index>` id 및 범위/계획 정의; `chapterRead`·`verseKey`·`savedPlans`·`planProgress` 의미; `badgeAwards_v1`, `badgeCompleteSnap_v1`, `pathCertificates_v1`의 키/필드·이전 레코드·재수여 횟수. 자동 배지는 허용하되 인증서는 사용자가 배지에서 명시 발급하는 현재 정책, 번호 형식과 선택적 신원, 기존 기록 보존을 유지. `window` 전역 함수와 위임 이벤트도 유지.
- **테스트/완료 게이트:** 기존 73권/정의/kind/번호 검사 외에 완료 전이·중복 방지·재완료 횟수·계획 완료, 자동 인증서 미발급, 수동 발급·재열기/필터·구 저장 fixture 왕복, DOM/PNG/share fallback을 검증한다. 추출 시 기존 classic 전역 어댑터와 `data.js` 불변을 확인한다. 도메인 독립성이나 저장 호환성 테스트가 없으면 추출 보류.

### 단계 5 — 백업 포맷/검증과 UI (호환 테스트 우선, 이동은 후속 조건부)

- **목표/범위:** 백업은 높은 사용자 데이터 위험 때문에 새 모듈 이동보다 v1/v2 호환·복원 순서 테스트를 먼저 만든다. UI/파일 입출력/복원 오케스트레이션을 도메인으로 몽땅 옮기지 않는다.
- **책임:** `backup.js`는 전역 호출·다운로드/가져오기·확인·복구 스냅샷·각 저장 모듈 호출·화면 재생성 책임을 유지한다. 추후 분리 가능성이 입증되면 순수 필드 검증/정규화 하나만 검토한다. Worker는 encode/decode만 프로토콜 책임을 유지한다.
- **목표 파일 구조/API 방향:** 당장은 `js/backup.js`, `js/worker.js` 및 신규 `test/backup-compatibility.test.js` 제안. 테스트로 입력/출력 경계가 명확할 경우에만 조건부 `js/backup-format.js` (순수 validate/normalize) 검토. `backup.js`가 해당 API를 한 방향 호출하고 신규 모듈은 DOM/store/전역 기능 상태를 참조하지 않는다.
- **의존 방향:** UI/오케스트레이션 → 순수 포맷 검증(조건부), store·도메인별 기존 저장 API 및 Worker encode/decode. `storage.js`나 `worker.js`가 백업 UI/정책을 역의존하지 않는다.
- **보존 계약:** export `v:2`, 타임스탬프 및 모든 기존 진도/계획/노트/보관함/배지/설정 필드, v1/v2 누락 필드에서 현재 값 보존, 일반 객체 검증, import 승인, recovery snapshot 최신 3개 및 legacy 단일 키, 실패 허용, 저장/migration/backfill/render 순서, 동기화 코드의 Worker·fallback 계약. 성경 73권·읽음 기록 재매핑 금지.
- **테스트/완료 게이트:** v1/v2 최소·완전·잘못된 타입 fixture, 누락 필드, 복구 스냅샷/실패/최대 3개, 취소·오류·파일 다운로드/가져오기·lastBackupAt, 계획/노트/보관/배지/설정 적용 순서, sync encode/decode와 clipboard fallback을 고정한다. `account-schema.test.js`는 백업 호환 테스트로 간주하지 않는다. 포맷 단위 테스트가 없으면 구현 분리를 시작하지 않는다.

### 단계 6 — Cloud account/sync/UI (마지막, 기본적으로 단일 파일 유지)

- **목표/범위:** 계정은 사용자 격리·로컬 기록 보존·서버 정책 위험이 가장 크다. 현재 `cloud-account.js` 단일 파일을 유지하고, 동기화 상태 전이·allowlist 테스트를 보강하는 것을 우선한다. 관리자 UI/API를 같이 분리하지 않는다.
- **책임:** `cloud-account.js`가 인증·세션/사용자 전환·허용 키 동기화·병합·재시도·계정 UI/관리 기능의 기존 orchestration과 공개 객체를 유지. 독립 경계가 검증되면 순수 3-way merge 계산 하나만 조건부 추출한다. `storage.js`는 공용 store/onWrite 소유.
- **목표 파일 구조/API 방향:** 현 `js/cloud-account.js`, `js/storage.js`, 기존 config/schema/server 테스트 유지. 향후 근거가 있을 때만 `js/cloud-sync-domain.js`/전용 merge 테스트. 입력 payload+기준 snapshot→병합 결과의 순수 인터페이스를 지향하며 인증·DOM·저장소를 포함하지 않는다.
- **의존 방향:** cloud orchestration → `store`/Supabase/browser API, (조건부) 순수 merge. store는 cloud를 알지 않고 `onWrite` listener만 호출. 기능 모듈은 공개 `window.cloudAccount`/store를 사용하고 sync 로직을 복제하지 않는다.
- **보존 계약:** `window.cloudAccount` 공개 함수/getter, `SYNC_KEYS` 정확한 allowlist 및 값 규칙, write debounce/retry/online 동작, `logos_cloud_sync_base_v1`, 3-way 충돌/삭제 의미, user_id 조건 upsert/select 계약, 서버 API/테이블/RLS/RPC, service-role 비노출, 미설정 게스트 기능. 계정 전환의 clear→새 ID 기록→role 확인→해당 사용자 payload 적용→`logosRehydrateFromStorage` 순서, 로그아웃/탈퇴 격리 및 모든 허용 기록 보존.
- **테스트/완료 게이트:** 기존 account config/schema/server route 테스트, allowlist 허용·금지/누락 키/비문자열 값, 동시수정·삭제 병합, 미설정 게스트/첫 로그인/동일·다른 계정 전환/로그아웃/탈퇴/원격 실패·재시도/복원 순서, store event/debounce/online, 계정 UI E2E를 통과해야 한다. 격리 상태 전이 E2E 또는 동등한 재현 가능한 테스트가 없는 상태에서는 분리하지 않는다.

## 4. 우선순위 조정 근거

1. **설정 완료 확인 → bible-content:** 설정은 이미 분리됐으므로 저비용 회귀 기준선이다. 본문 콘텐츠는 API·파서·IndexedDB의 비교적 구체적인 책임으로 정의 가능하고 오프라인 가치가 있으나, 데이터 계약 위험이 커 기존 동작을 고정한 뒤 진행한다. 본문을 reader 계산과 묶지 않는다.
2. **조건부 reader-domain:** 제안 순서상 bible-content 직후 검토하되 자동 진행 단계가 아니다. 실제 reader 계산이 계획/상태/UI와 얽혀 있고 plans 계산 소유권이 이미 존재하므로 독립성 근거가 낮다. 순수 API가 확인되지 않으면 건너뛰는 것이 올바른 완료 판단이다.
3. **stats-domain/UI:** 통계 화면은 사용자 가치와 표현/계산 구분 가능성이 있으나 Worker 계산과 sync fallback이 프로토콜로 묶여 있다. 먼저 결과 동등성/Worker 프로토콜 테스트를 확립하고 통계 집계만 검토한다. Worker 파일 분할은 하지 않는다.
4. **badges-domain/UI:** 13개 범위·73권 정의, 완료 snapshot, 재수여, 명시적 인증서 발급·Canvas가 결합되어 있다. 정의 테스트만으로 저장/행동 경계를 보장하지 못한다. 테스트 우선, 독립 계산 이득이 실제 확인될 때만 최소 추출한다.
5. **backup format/UI:** 복원은 여러 도메인 저장 함수와 migration 부수효과를 오케스트레이션하므로 데이터 손실 위험이 매우 크다. 먼저 누락 필드와 v1/v2 및 복구 경로 테스트를 추가하고, 순수 포맷 부분만 조건부로 분리한다.
6. **cloud account/sync/UI:** 계정 전환·allowlist·원격 권한·로컬 게스트 보존이 결합되고 장애 영향이 광범위하다. 마지막으로 두며, 독립 병합 계산/테스트 근거가 없으면 계속 단일 파일로 둔다. 관리자 UI·서버 계약 변경은 이 로드맵과 별도다.

따라서 순서가 뒤 단계일수록 반드시 파일을 분리하라는 뜻은 아니다. 각 후보의 최선의 완료 결과는 테스트 보강 후 **“현 경계 유지”**일 수 있다.

## 5. 지금 분리하지 않을 것

- `bible-reader-domain.js`: 계산의 순수성/호출자/입출력이 입증되기 전 생성 금지. 특히 계획 공식을 복제하지 않는다.
- `worker.js` 내부 작업 파일들: Blob 기반 classic Worker 소스, 메시지 라우팅, 동기 fallback, 수명/큐가 단일 프로토콜이므로 작업별 파일 분할 금지.
- `badges.js`의 인증서 저장소·Canvas·보관함 단독 분리: award/snapshot/레코드 경계와 소비자가 입증되지 않았다.
- `backup.js`의 전체 UI·복원 오케스트레이션: 도메인별 전역 상태와 저장 부수효과가 얽혀 있다. 테스트 이전 이동 금지.
- `cloud-account.js`의 인증 UI·관리자·저장소·sync 전면 분할: account transition/allowlist/재수화 계약을 보호할 독립 테스트 전에는 보류.
- `storage.js`, `data.js`, `app.js`, `index.html`의 광범위 재구성, ES module/번들러 전환, CSS 전체 분할 및 서버/Supabase 스키마 변경.
- 한국천주교주교회의 공식 본문 또는 73권 인덱스/코드/장 수를 대체·정렬 변경하는 어떤 작업.

## 6. 순차 의존 그래프

```text
현행 기준선(ARCHITECTURE/MODULES/AI_RULES + 테스트 현황)
  └─ 단계 0: settings-domain → settings-ui 기존 분리 검증
       └─ 단계 1: bible-content 경계/오프라인·공식 본문 계약 검증
            └─ 단계 2: reader 순수 계산 경계 검토 [조건부, 불명확하면 생략]
                 └─ 단계 3: stats 집계 경계/Worker 동등성 [Worker 파일 분할 금지]
                      └─ 단계 4: badges 판정 경계 [저장·인증서 UI는 유지 우선]
                           └─ 단계 5: backup format 검증 경계 [복원/UI는 유지 우선]
                                └─ 단계 6: cloud sync 순수 병합 경계 [마지막, 조건부]
```

화살표는 선행 게이트와 위험 순서를 뜻하며 모듈 간 런타임 의존을 뜻하지 않는다. 실제 런타임 방향은 각 단계에 기재한 단방향 API 원칙을 따른다. 독립 기능 단위 PR/승인/테스트 없이 여러 단계를 한꺼번에 구현하지 않는다.

## 7. 공통 위험 및 완화

| 위험 | 완화/판정 기준 |
|---|---|
| classic 전역·로드 시점 회귀 | 이동 전 호출자/함수명/전역 상태를 검색·기록하고 defer 순서와 기존 어댑터를 보존. UI smoke/E2E 통과 전 완료 처리 금지. |
| 정적 배포·오프라인 누락 | `server.js` allowlist, HTML script 참조, `sw.js` shell 목록·캐시 버전, `npm run check:cache`를 함께 점검. 새 파일이 온라인에서만 로드되는 상태를 허용하지 않는다. |
| 책 인덱스·원문 혼선 | 73권 순서/CBCK 코드/장 수 fixture와 공식 본문 A11Y-05 기대값을 기준선으로 유지. 외부 성경 자료로 교체 금지. |
| 로컬 기록 손실 | 기존 저장 키·직렬화 fixture, 복구·migration/backfill·손상 입력 테스트를 이동 전 추가. 기존 사용자 데이터를 초기화하거나 마이그레이션을 암묵 수행하지 않는다. |
| 계획/읽음 의미 변경 | 기본 읽음과 계획별 읽음 분리, `verseKey`, plans-domain 단일 소유권을 회귀 테스트. reader 계산에 계획 공식을 복사하지 않는다. |
| fallback 간 결과 불일치 | Worker/네트워크 실패 및 동기 fallback을 동일 입력으로 대조. 오류·timeout/취소·오프라인 행동까지 고정한다. |
| 접근성 기준 약화 | A11Y-05 등 기존 기대값을 가톨릭 본문 기준으로 보존하고 assertion 약화/skip으로 분리를 완료 처리하지 않는다. |
| 범위 팽창·중복 추상화 | 한 단계 한 책임, 작은 변경, 추가 파일의 독립 소비자/테스트 가치 문서화. 근거가 없으면 파일 분리를 취소하고 기존 파일 유지. |

## 8. 최종 테스트 프로토콜 및 완료 정의

각 향후 구현 단계는 아래 순서를 따른다. 이 보고서 작성 시에는 테스트를 실행하지 않았으므로 통과를 주장하지 않는다.

1. **변경 전 기준선:** `git status --short`와 기존 diff 확인. 대상 호출자·함수/DOM 계약·저장 키·API·defer 순서 검색. 후보 단계의 기존 전용 테스트를 실행해 실제 기준을 기록한다.
2. **경계 테스트 우선:** 이동 전에 동작 계약을 고정하는 단위/fixture/UI 상태 전이 테스트를 만든다. 비순수 모듈에서는 저장·네트워크·worker를 대체할 수 있는 테스트 경계를 확인한다.
3. **기능 하나 이동:** 동작 변경을 최소화하고 한 책임만 옮긴다. 호환 전역/호출자가 새 API를 한 방향으로 호출하게 한다. 불필요한 리네임, 데이터 재작성, 대량 포맷 변경 금지.
4. **해당 단계 집중 테스트:** 본문/reader, stats/worker, badge, backup, account별로 위 단계의 세부 목록과 기존 테스트를 실행한다. UI/DOM 영향을 받으면 관련 Playwright E2E와 A11Y 검사도 포함한다.
5. **배포/정적 검사:** 스크립트/자산 변경 시 server allowlist, `index.html` defer 순서, `sw.js` shell/cache version, `npm run check:cache` 확인. API 변경이면 route/cache/security tests를 추가한다.
6. **전체 CI gate:** 프로젝트 기준 `npm test`, `npm run lint`, `npm run check:cache`, `npm run test:e2e`를 실행한다. CI에 없는 전용 테스트는 `npm test` 또는 별도 명시 스크립트 및 CI에 연결한다. 실행하지 못한 항목은 미실행과 사유를 적고 통과로 표현하지 않는다.
7. **완료 리뷰:** 기존 기능·local data·sync allowlist·backup v1/v2·계정 격리·공식 본문/A11Y-05·오프라인 fallback·접근성에 회귀가 없는지 리뷰한다. 단계 의존 게이트와 단방향 의존을 확인하고 문서/테스트 인벤토리를 갱신한다. 실패 시 다음 단계로 진행하지 않는다.

**단계 완료 정의:** 목표 책임만 이동했거나 테스트 후 기존 경계를 유지하기로 결정했고, 계약 및 관련 전체 gate가 확인되며, 변경된 파일/미실행 검사/잔여 위험이 기록된 상태. 제안서 작성, 파일 생성, 부분 테스트만으로는 완료가 아니다.

## 9. 바뀌지 않는 기존 기능과 미완료 상태

이 제안은 성경 읽기·읽음 기록, 계획·완료 복구, 묵상·구절 보관, 설정, 매일미사, 배지·인증서, 통계, 백업/복원, 게스트 저장 및 선택적 cloud sync의 기능 변경을 제안하지 않는다. API 입력/응답, Supabase 정책, 데이터베이스 키/필드, 73권 공식 가톨릭 본문 데이터도 변경 대상이 아니다.

현재 분리 완료로 취급하는 것은 기존 settings/notes 경계이며, 이것도 해당 테스트로 확인할 대상이지 이 문서가 완료를 재인증하는 것은 아니다. `bible-content`는 과거 제안 상태이고 실제 구현 미완료다. reader-domain/stats-domain/badges-domain/backup-format/cloud-sync-domain은 조건부 후보이며 신규 파일 존재나 구현 완료를 주장하지 않는다. 후보 결과에서 새 파일이 없는 것은 실패가 아니라, 독립성이 아직 입증되지 않았다는 판단이다.

## 10. 작성 범위와 참고 기준

이 보고서는 통합 기준 파일 세 가지와 제공된 다섯 후보 검토 결과(성경 읽기 계산, 배지·인증서, 통계·Worker, 백업·복원, 계정·동기화)를 종합했다. 후보별 세부 계약을 단계별 범위·의존·보존·테스트 게이트에 반영하고, settings/notes의 이미 분리된 경계와 bible-content 미구현 상태를 별도로 표시했다. 코드의 현시점 세부 호출 관계가 제안 문서보다 우선하며, 실제 구현 직전에는 AI_RULES 절차에 따라 코드와 테스트를 다시 확인해야 한다.

관련 기준 파일: `ARCHITECTURE.md`, `MODULES.md`, `AI_RULES.md`.