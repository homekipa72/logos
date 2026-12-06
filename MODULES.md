# Logos 모듈 목록과 수정 경계

이 문서는 현재 파일 배치의 카탈로그입니다. 같은 기능에 속해도 모듈 경계가 완전히 독립됐다는 뜻은 아닙니다. 현재는 classic script 전역과 공유 DOM을 사용하므로 변경 전 `ARCHITECTURE.md`와 해당 코드/테스트를 함께 확인합니다.

## 앱 셸·공통 기반

| 파일 | 현재 책임 | 주요 의존/연결 | 관련 검증 | 수정 경계 |
|---|---|---|---|---|
| `index.html` | 단일 페이지 셸, 화면 DOM, ID 및 `data-*` 이벤트 표식, 스크립트 순서 | `app.js` 위임 이벤트, 모든 화면별 DOM ID, CSS 선택자, `defer` 순서 | `test/ui-smoke.node.js`, `test/a11y-markup.test.js`, `test/ui-smoke.spec.js` | 요청 기능의 해당 section/표식만 변경. ID/action 이름이나 로드 순서는 검색·테스트 없이 바꾸지 않음 |
| `js/navigation.js` | 화면 전환(`view`), 문서 제목·초점 이동, 하단 네비 바인딩 | 모든 화면 DOM ID, `announceView`, admin/certAdmin 게이팅 | `test/a11y-markup.test.js`, `test/cert-admin-gate.test.js`, `test/ui-smoke.spec.js` | view()의 게이팅·초점·제목 계약 유지. 화면별 렌더는 해당 모듈에 위임 |
| `js/dialogs.js` | 알림·확인 대화상자(`appDialog`·`appAlert`·`appConfirm`) | `#appDialog` DOM, `window.confirm` 폴백 | `test/ui-smoke.spec.js` | 대화상자 DOM ID와 확인/취소 동작 유지 |
| `js/verse-selection.js` | 성경 구절 선택 모드·선택 바·절 토글 | `selectSel`/`selectMode`(notes.js 소유), `renderChapter` | `test/notes-workflow.test.js`, `test/ui-smoke.spec.js` | 선택 상태 소유는 notes.js. 선택 바 DOM ID 유지 |
| `js/verse-shelf.js` | 구절 보관함(책갈피·밑줄·메모) 저장·표시·삭제 | `verseShelf`/`persistVerseShelf`(plans-storage.js 소유) | `test/notes-workflow.test.js`, `test/regression-guards.test.js` | 보관 기록 포맷과 저장 키 유지 |
| `js/verse-note.js` | 구절 묵상 입력·저장(오늘의 묵상·구절 묵상), `saveNote` | `noteVerseTarget`/`noteVerseText` 상태, `addNote`, `view()` | `test/notes-workflow.test.js` | 묵상 입력 모달 DOM ID와 200자 카운터 유지 |
| `js/home.js` | 홈 화면(오늘 분량·계획 요약·이어 읽기) | `savedPlans`, `renderHomePlans`, `renderHomeTodayCta` | `test/ui-smoke.spec.js` | 홈 CTA와 계획 요약 렌더 계약 유지 |
| `js/read-preview.js` | 읽기 화면 미리보기(오늘·밀린 분량·통독 현황·일정) | `planProgress`, `checkBadgeAwards`, `readBookCertHtml` | `test/read-issue.test.js`, `test/vault-cleanup.test.js`, `test/schedule-range.test.js` | details 접힘 상태 보존 로직 유지. 통독 현황·인증서 버튼 클래스 유지 |
| `js/pwa-install.js` | PWA 앱 설치 프롬프트·안내 | `window.promptPwaInstall`, `window.togglePwaInstallHelp`, `#pwaInstallBtn` | `test/ui-smoke.spec.js` | 설치 버튼·상태 DOM ID 유지 |
| `js/app.js` | 최상위 초기화, ACTIONS 이벤트 위임(click/change/input), 첫 페인트, `safe`, `logosRehydrateFromStorage` | 거의 모든 모듈의 전역 함수, HTML ID/action 키 | `test/ui-smoke.node.js`, `test/settings-workflow.test.js`, `test/regression-guards.test.js`, `test/ui-smoke.spec.js` | 특정 기능의 도메인 로직을 여기에 복제하지 않음. ACTIONS 이름과 로드 순서(마지막) 유지 |
| `js/storage.js` | 안전한 localStorage 래퍼, JSON 읽기/손상 처리, 저장 이벤트 | 모든 클라이언트 모듈의 `store`, `jget`, storage event | `test/account-config.test.js`, `test/account-schema.test.js`, `test/ui-smoke.node.js` 및 사용하는 기능 테스트 | 저장 키 의미/직렬화/실패 동작 변경은 마이그레이션 영향 분석과 복원 테스트 필요. 환경 설정 UI는 소유하지 않음 |
| `js/data.js` | 가톨릭 성경 책 목록·인덱스·장 수·CBCK 코드, 시대/연대기 데이터 | `reader`, plans, badges, stats, worker, API 책 코드 | `test/extract-verses.test.js`, `test/badge-definitions.test.mjs`, 계획 테스트 | 권 순서/코드/장 수 변경 금지에 가깝게 취급. 데이터 변경은 계획 순서, 저장 키 및 배지 회귀를 확인 |
| `js/extract-verses.js` | 브라우저 및 Node 공용 성경 본문 절 파서 | 공식 CBCK 원문 HTML, reader/API fixture | `test/extract-verses.test.js`, `test/bible-handler.test.js` | 입력 HTML 변형과 텍스트 폴백을 fixture로 추가하고 양쪽 런타임 API 유지 |

## 기능별 클라이언트 모듈

| 기능 | 파일 | 현재 역할·주요 연결 | 관련 테스트 | 수정 가능한 경계와 주의점 |
|---|---|---|---|---|
| 성경 본문 콘텐츠 | `js/bible-content.js` | `/api/bible` 요청, IndexedDB(`logos-bible` v1 / `chapters`) 장 캐시 및 오프라인 fallback | `test/bible-content.test.js`, `test/bible-reader-workflow.test.js`, `test/bible-handler.test.js` | DB 이름·버전·store·`CBCK코드/장` 키·절 배열과 요청/파서 계약을 보존. DOM·읽음 상태를 소유하지 않음 |
| 성경 읽기 | `js/reader.js` | 책·장 선택, 본문 파서 어댑터·렌더링, 읽음 표시, 계획·기본 진도 분기 및 콘텐츠 모듈 호출 | `test/extract-verses.test.js`, `test/bible-reader-workflow.test.js`, `test/bible-handler.test.js`, `test/a11y-markup.test.js`, `test/ui-smoke.spec.js` | 콘텐츠 조회·캐시는 `bible-content.js`에 위임. 읽음 키, 계획 읽음 위임, 이동·선택기·본문 렌더와 `#read` DOM 계약 유지 |
| 설정 도메인 | `js/settings-domain.js` | 테마·글꼴·글자 크기·줄 간격의 허용값, 기본값, 정규화, 시스템 테마 해석 | `test/settings-domain.test.js`, `test/settings-workflow.test.js` | DOM·저장소 없이 규칙만 소유. 기존 설정 키와 HTML 옵션을 기준으로 호환성을 유지 |
| 설정 UI | `js/settings-ui.js` | 테마 적용, 설정값 초기화/저장, 성경 읽기 텍스트 스타일, 각주 표시 설정 및 툴바 글꼴 조절 | `test/settings-workflow.test.js`, 설정 시나리오 in `test/ui-smoke.spec.js` | 기존 `store` 키, 화면 ID/action 및 reader 본문 렌더 계약을 유지. 저장 계층과 성경 본문을 소유하지 않음 |
| 말씀의 길 도메인 | `js/plans-domain.js` | 계획 순서·일정·범위·진도·밀린 분량 계산 | `test/schedule-range.test.js`, `test/plan-completion-resilience.spec.js` | UI/저장을 복제하지 않고 계산 규칙을 이곳에서 소유. 현재 전역 입력 및 일부 부수효과를 확인하고 순수화는 별도 작업 |
| 말씀의 길 저장 | `js/plans-storage.js` | 계획/읽음/누적 진도 저장, migration, 완료 아카이브/복구 | `test/completed-plan-recovery.test.js`, `test/plan-completion-resilience.spec.js` | plan 객체 필드, 로드·복구 순서, 완료 중복 방지, 기존 키 호환 유지 |
| 말씀의 길 UI | `js/plans-ui.js` | 계획 생성/편집/삭제, 입력/미리보기/대시보드 렌더, 읽기 화면 연결 | `test/schedule-range.test.js`, `test/plan-completion-resilience.spec.js`, `test/ui-smoke.spec.js` | 일정 공식 재구현 금지. DOM ID, 계획 state, reader 진입 및 완료 콜백 계약을 유지 |
| 말씀 알림 | `js/calendar.js` | 계획 일정을 ICS로 변환, 다운로드/공유 | 계획 함수 및 `test/schedule-range.test.js`와 관련 UI smoke | 원래 일정과 진행 중 재배분 일정의 의미를 혼합하지 말 것. 날짜/시간대 경계 테스트 추가 |
| 묵상 도메인 | `js/notes-domain.js` | DOM/저장소 비의존 분류, 검색·필터·정렬, 최근 구절 묵상 추출; `notes.js`가 API를 호출 | `test/notes-domain.test.js`, `test/notes-workflow.test.js` | legacy `kind`/미분류 기록 규칙과 정렬 의미를 유지. 순수 계산만 소유하며 UI나 저장을 추가하지 않음 |
| 묵상·구절 보관 UI | `js/notes.js` | 구절 선택/복사, 노트 저장·편집·삭제, 도메인 API를 통한 목록 분류/검색/정렬, 보관함 렌더 | `test/notes-workflow.test.js`, `test/ui-smoke.spec.js` | 기존 `kind` 호환, 구절 참조·복사 형식, DOM selector 및 note 저장 필드 유지. `notes-domain.js`에만 의존 |
| 공유 카드 | `js/cards.js` | 말씀/묵상/진도 카드 정의, 모달·Canvas·이미지 내보내기/공유 | 공유 관련 UI smoke 및 `test/a11y-markup.test.js`; 전용 캔버스 테스트 보강 필요 | card data spec, 테마, Canvas 렌더, fallback 다운로드/공유 흐름을 분리해 검증 |
| 백업·복원 | `js/backup.js` | JSON 백업·가져오기, 동기화 코드, 사전 복구 스냅샷 | `test/account-schema.test.js`, 저장·화면 회귀 테스트; 전용 필드 호환 테스트 보강 필요 | 백업 버전/필드, 가져오기 확인, 실패 시 복구 스냅샷, 저장 순서/부수효과 유지 |
| 인증서 이미지 연결 | `js/certificate-assets.js`, `js/certificate-render.js`, `certificates/` | 증표 86개 ↔ WebP 86장 연결, 값 칸 규격(`CERT_IMAGE_LAYOUTS`), 표시값·글자 맞춤(순수), 이미지 위에 값 그리기(캔버스) | `test/certificate-assets.test.js`, `test/certificate-image.spec.js` | 규격이 없는 증표는 `null`을 돌려주고 `certificate-issue.js`가 기본 인증서로 대체. 증표 판정은 `badge-progress.js`, 발급 기록은 `certificate-issue.js`가 소유 |
| 증표 정의 | `js/badge-definitions.js` | 13개 범위 배지·73개 책 배지 정의(BADGE_DEFS·BOOK_BADGE_DEFS), 시대 탭(CERT_ERAS), 인증서 종류·표시 제목 | `test/badge-definitions.test.mjs`, `test/a11y-markup.test.js` | 정의는 순수 데이터·분류만. 저장·DOM·발급을 넣지 않음 |
| 증표 판정·수여 | `js/badge-progress.js` | 증표 상태(badgeAwards·certificateRecords·완독 스냅샷), 완독 판정(isBadgeComplete), 수여(checkBadgeAwards) | `test/vault-admin.test.js`, `test/certificate-issue.test.js` | 완료 snapshot/storage key/재수여 규칙 유지. 발급·보관함 UI는 소유하지 않음 |
| 인증서 발급 | `js/certificate-issue.js` | 인증번호(LOGOS-YYYY-NNNN)·발급 기록·미리보기·기본 인증서 캔버스(renderBadgeShareCanvas) | `test/certificate-number.test.js`, `test/certificate-issue.test.js`, `test/certificate-identity.test.js`, `test/read-issue.test.js` | 발급 규칙·번호 형식·저장 키 변경 금지. 중복 발급 잠금(issuingCertificate) 유지 |
| 인증서함·모달 | `js/certificate-vault.js` | 증표 모달, 인증서함 렌더, 삭제·다시 순례(게이팅)·상태 관리(무효·재발급) | `test/vault-admin.test.js`, `test/vault-cleanup.test.js`, `test/restart-guard.test.js` | 삭제·다시 순례 확인 절차와 게이팅 유지. 탭 전환 시 무한 재귀 방지(setRecognitionTab 가드) |
| 인증서 공유 | `js/certificate-share.js` | 인증서 공유·저장(공유 시트·다운로드·AbortError 무시) | `test/regression-guards.test.js`, `test/certificate-image.spec.js` | 공유·저장 합친 버튼 동작 유지. downloadBadgeCertificate 부활 금지 |
| 인증번호 관리 | `js/cert-admin.js` | 인증번호 관리 화면(관리자 전용): 목록·상태·무효·재발급 | `test/cert-admin-gate.test.js`, `test/vault-admin.test.js` | 관리자 전용(`user_roles` role='admin') 게이팅 유지. 이 기기에 저장된 발급 기록만 관리 |
| 통계 | `js/stats.js` | 진도/노트 집계, Chart.js 차트 생성·갱신 및 화면 렌더 | `test/a11y-markup.test.js`, `test/ui-smoke.spec.js`; 집계 단위 테스트 보강 필요 | 차트 인스턴스 재사용, Worker 결과와 fallback 구조, 표시된 DOM 요약을 유지 |
| Worker 작업 | `js/worker.js` | 통계·계획 순서 계산·백업 인코딩/디코딩 Worker, 동기 fallback | `test/plan-completion-resilience.spec.js` 등 간접 테스트; 메시지 프로토콜 테스트 보강 필요 | 메시지 타입/payload/result, timeout/큐, 전달 버퍼와 동기 대체 결과를 한 프로토콜로 관리 |
| 매일미사 | `js/missa.js` | `/api/missa` 조회, 날짜 이동·응답 경합 처리·본문 렌더 | `test/missa-parse.test.js`, `test/ui-smoke.spec.js` | 프런트 JSON 계약과 API 파서 필드 동기화. 요청 순번/오류/로딩 상태 보존 |
| 사용 안내 | `js/guide.js` | 정적 도움말 목록/상세·이전/다음·포커스·라우팅 | `test/guide.test.js`, `test/ui-smoke.spec.js` | 토픽 id, 목적지, focus/scroll, 키보드/reduced-motion 계약을 테스트와 함께 변경 |
| 계정·동기화 공유 기반 | `js/cloud-core.js` | 계정·동기화 공유 상태·상수(`SYNC_KEYS` allowlist)·저수준 도우미 | `test/modular-3-cloud-account.test.js`, `test/account-config.test.js`, `test/account-schema.test.js` | SYNC_KEYS allowlist와 공유 상태 의미를 바꾸지 않음. 모듈화 3차에서 `cloud-account.js`에서 분리 |
| 계정·동기화 | `js/cloud-sync.js` | Supabase 동기화: 수집·세 갈래 병합·적용·동기화·재시도·활동 기록 | `test/modular-3-cloud-account.test.js`, `test/account-config.test.js`, `test/account-schema.test.js` | Sync allowlist, 충돌 해결, 로그아웃/사용자 전환 시 데이터 격리, 게스트 동작 우선 보호 |
| 계정 인증 | `js/cloud-auth.js` | Supabase 인증: 세션·역할 확인·로그인·닉네임·비밀번호·회원 탈퇴 | `test/modular-3-cloud-account.test.js`, `test/account-config.test.js`, `test/server-routes.test.js` | 역할 확인(`refreshRole`)과 인증·마지막 관리자 보호 계약 유지 |
| 계정 관리자 | `js/cloud-admin.js` | 관리자 대시보드: 가입자 목록·오류 기록 | `test/modular-3-cloud-account.test.js`, `test/account-config.test.js` | 관리자 여부는 `cloudState.isAdmin`으로만 판단. 묵상 본문 노출 금지 |
| 계정 UI·조립 | `js/cloud-account.js` | 계정 UI·초기화·`window.cloudAccount` 공개 API | `test/modular-3-cloud-account.test.js`, `test/account-config.test.js`, `test/account-schema.test.js`, `test/server-routes.test.js`; 브라우저 상태 전이 테스트 보강 필요 | 공개 API 이름 유지. 동기화·인증·관리자 로직을 이 파일에 다시 넣지 않음 |

## API·실행/배포 파일

| 경로 | 책임 | 관련 테스트/점검 | 수정 경계 |
|---|---|---|---|
| `api/bible.js` | CBCK 성경 HTML 프록시, 입력 검증, 캐시·요청 제한 | `test/bible-handler.test.js`, `test/api-cache.test.js`, `test/server-routes.test.js` | 응답 HTML/상태/헤더, 요청 한도, 외부 사이트 정책을 보존 |
| `api/missa.js` | 매일미사 목록·본문 프록시/파싱 | `test/missa-parse.test.js`, `test/api-cache.test.js` | 파싱 fixture와 프런트의 JSON 계약을 함께 갱신 |
| `api/_cache.js` | 메모리 TTL cache, IP·rate-limit helpers | `test/api-cache.test.js`, `test/client-ip.test.js` | 현재 프로세스 로컬 한계를 분산 인프라 보장으로 오해하지 않음 |
| `api/config.js`, `api/account-delete.js` | 공개 Supabase 설정 및 검증된 계정 삭제 | `test/account-config.test.js`, `test/server-routes.test.js` | service-role secret 미노출, 인증·마지막 관리자 보호·method 제한 유지 |
| `server.js`, `vercel.json`, `Dockerfile` | 로컬 서버 및 배포 라우팅·보안 헤더 | `test/server-routes.test.js`, `npm run check:cache` | CSP·라우트·proxy 설정은 API/클라이언트 요구와 함께 확인 |
| `sw.js`, `manifest.webmanifest`, `scripts/check-cache.js` | PWA 캐시·설치·정적 자산 | `npm run check:cache`, UI/PWA E2E | 정적 자산 추가/삭제 시 cache 목록과 `CACHE_VERSION` 검사 |
| `.github/workflows/ci.yml`, `package.json`, `playwright.config.js` | CI 명령, 의존성, 테스트 탐색/서버 설정 | 전체 CI: `npm test`, lint, check-cache, E2E | 기존 전체 gate를 제거/완화하지 말 것. 신규 모듈 테스트를 CI에 연결 |
| `scripts/run-tests.js` | `npm test` 실행기: 48개 Node 테스트 목록(TEST_FILES)·순서·전체 실행·요약 | `test/settings-workflow.test.js`, `test/malssumgil-step2-reading.test.js`가 목록 연결을 검사 | 새 테스트 파일은 TEST_FILES에도 추가. 목록과 test/ 폴더가 다르면 실행기가 실패한다. Playwright `*.spec.js`는 여기서 돌리지 않고 `npm run test:e2e`가 돌린다 |
| `test/integration/rls.test.js` | Supabase RLS 통합 테스트: 실제 Postgres에 스키마 적용, 일반 사용자 2명·관리자 1명으로 정책 검증 | CI `rls-integration` 잡(Postgres 서비스) | DB가 필요해서 `npm test`에 포함되지 않음. `service_role` 키 사용 금지. 스키마 파일 자체는 이 테스트를 위해 바꾸지 않음 |

## 변경 시 모듈 영향도 확인

수정 전 다음 검색으로 실제 호출·표식이 더 있는지 확인합니다.

```bash
rg "functionName|DOM_ID|data-action=|data-change=" index.html js test
rg "storageKey|KEY_NAME|SYNC_KEYS" js test
```

해당 기능 외 영향이 불가피하면 이유를 `AI_RULES.md`에 정의된 변경 기록 또는 PR 본문에 적고, 영향 영역의 관련 테스트를 함께 실행합니다. 한 번의 PR에서는 독립된 기능 경계를 여러 개 동시에 옮기지 않습니다.
