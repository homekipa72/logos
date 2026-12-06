# 모듈화 3차 — 계정·동기화 분리 (v127)

## 기준
- 저장소: https://github.com/homekipa72/logos
- 기준 커밋: **690c7bb** (10단계 v126 + E2E 1줄 수정)
- CACHE_VERSION: **v127-modular-3-cloud-account**

## 왜 나누나
- `js/cloud-account.js` 1,297줄이 Supabase 로그인·세션·동기화·병합·관리자 도구를 한 IIFE에 다 들고 있었다.
- 1차(badges.js → 5개 파일), 2차(app.js → 10개 파일)와 같은 classic script 패턴으로 나눈다. 동작 변경이 아니라 파일 이동이다.

## 분리 설계
- 공유 상태는 IIFE 지역 변수에서 **`cloud-core.js`의 `cloudState` 객체 하나**로 모았다. 5개 파일이 모두 같은 객체를 읽고 쓴다.
  - 필드: `client`, `currentUser`, `isAdmin`, `ready`, `syncing`, `applyingCloud`, `syncTimer`, `retryTimer`, `retryAttempt`, `lastEventAt`, `syncMessage`
  - `$`는 다시 선언하지 않았다. `js/data.js` 전역과 같은 구현이라, 중복 선언하면 SyntaxError가 난다.
- `js/cloud-core.js` (73줄) — 공유 상태·상수·저수준 도우미
  - `SYNC_KEYS`(26개, 그대로), `SYNC_BASE_KEY`, `LAST_SYNC_KEY`, `LAST_USER_KEY`, `EVENT_COOLDOWN_MS`, `SYNC_RETRY_DELAYS`, `cloudState`
  - `safeStorageGet/Set/Remove`, `escapeHtml`, `formatDate`, `setMessage`
- `js/cloud-sync.js` (416줄) — Supabase 동기화
  - `parseRaw`, `collectLocalData`, `clearLocalSyncData`, `loadCloudOnlyForCurrentUser`
  - `sameValue`, `itemIdentity`, `mergeThreeWay`, `readSyncBase`, `mergePayload`, `applyPayload`
  - `scheduleSyncRetry`, `recordClientError`, `syncNow`, `queueSync`, `trackEvent`
- `js/cloud-auth.js` (384줄) — Supabase 인증
  - `loadSupabaseLibrary`, `refreshRole`, `onSessionChanged`
  - `accountEmailValue`, `validAccountEmail`, `signInWithPassword`, `sendMagicLink`, `signInWithKakao`
  - `saveAccountNickname`, `saveAccountPassword`, `sendPasswordReset`, `signOut`, `deleteAccount`
- `js/cloud-admin.js` (183줄) — 관리자 대시보드
  - `bindAdminFilters`, `renderAdminUserList`, `renderAdminErrors`, `renderAdmin`
- `js/cloud-account.js` (257줄) — 계정 UI·초기화·공개 API (얇아짐)
  - `ensureNicknameEditor`, `updateAccountUI`, `openAccount`, `closeAccount`, `initialize`
  - `window.cloudAccount` 공개 API와 `online`·`DOMContentLoaded` 연결

## 바꾸지 않은 것
- 공개 이름 그대로: `window.cloudAccount` 메서드·getter(`user`, `isAdmin`, `configured`), 함수 이름, DOM ID, `data-action` 이름, `app.js` ACTIONS.
- 저장 키 변경 없음: `SYNC_KEYS` 26개 그대로, `SYNC_BASE_KEY`·`LAST_SYNC_KEY`·`LAST_USER_KEY` 그대로, 직렬화 방식 그대로.
- 세 갈래 병합 규칙 그대로: 로컬 삭제가 이기고, 클라우드 삭제가 이기고, 둘 다 바꾼 스칼라는 클라우드가 이긴다 (5단계 회귀 포함).
- `data.js` 변경 없음. 다른 기능(읽기·증표·인증서·계획·지도) 동작 변경 없음.
- 스크립트 로드 순서: 기존 `cloud-account.js` 자리(설정 뒤·`data.js` 앞)에 5개를 core → sync → auth → admin → account 순서로 넣었다. `app.js`는 여전히 마지막이다.

## 테스트 변경
- 새로 추가: `test/modular-3-cloud-account.test.js` — vm에 5개 파일을 순서대로 올리고 확인한다.
  - SYNC_KEYS allowlist 26개·공유 상태 초기값
  - `collectLocalData`는 allowlist 키만 모음
  - `applyPayload`는 allowlist 문자열만 쓰고, 없는 키는 지우고, 나머지는 무시
  - 세 갈래 병합: 로컬 삭제 승리·클라우드 삭제 승리·배열 id 병합·객체 키 병합
  - `clearLocalSyncData`: 동기화 키는 지우고 인증 토큰·마지막 사용자 키는 남김
  - `queueSync` 가드: 게스트·미준비·허용 외 키·적용 중에는 예약 안 함
  - 게스트 동작: `syncNow`·`trackEvent` false, `refreshRole` 무동작, `signOut` 무예외
  - `refreshRole`: admin 행이 있으면 관리자, 없으면 일반
  - 사용자 전환: 다른 계정이면 로컬 동기화 데이터 비우고 클라우드만 불러오고 재수화
  - 관리자 목록 필터, `window.cloudAccount` 공개 API
- 분리 때문에 고친 기존 테스트(동작 변경 없음):
  - `test/account-schema.test.js`: 5개 파일을 합쳐서 검사 (signInWithOtp·user_app_data·activity_events·service-role 미노출)
  - `test/regression-guards.test.js`: CDN·vendor 로더 검사를 `cloud-auth.js`로 이동
  - `test/malssumgil-step5-map-plan-fix.test.js`: 병합 규칙 검사를 `cloud-sync.js`로 이동
  - `test/ui-smoke.node.js`: 자산 200 확인 목록에 새 파일 5개 추가
  - `test/cert-admin-gate.test.js`: 변경 없음 (`updateAccountUI`가 `cloud-account.js`에 그대로 있음)
- `test/account-config.test.js`: 변경 없음 (`/api/config`만 본다)

## 검증
- 작업 클론: `npm run lint` 통과, `npm run check:cache` 통과(v127), 전체 `npm test` 통과.
- 깨끗한 690c7bb 클론: 패치 `git apply --check` 통과, 실제 적용 후 `npm run lint`·`npm run check:cache`·전체 `npm test` 통과.
- E2E: 3000번 포트에 떠 있는 서버가 없는지 먼저 확인한 뒤 `CI=true npm run test:e2e` 전체 실행. A11Y-01만 따로 돌리지 않았다.
  - 결과: **32 통과 / 1 실패 / 1 건너뜀** (34개 테스트).
  - 실패 1개는 `test/certificate-image.spec.js`의 '증표 상세에서 발급한 인증서가 PNG로 저장된다'로, 로컬 headless Chromium에서 다운로드 파일명이 `logos-*.png`가 아니라 `download`로 떨어지는 기존 문제다. 3차 변경과 무관하다. **CI(Ubuntu)에서 다시 확인한다.** 참고로 run 135에서는 이 테스트가 CI에서 통과했다.
  - A11Y-01(320px 가로 넘침)은 통과했다.

## 주의
- `cloudState`는 전역 어휘 환경의 `const` 객체다. `data.js`의 `$`처럼 다른 classic script 파일에서 같은 이름으로 다시 선언하면 안 된다.
- `test-results/`에 예전에 잘못 들어간 파일은 이번 패치에 포함하지 않았다. `.gitignore` 정리는 별도 작업으로 남아 있다.
