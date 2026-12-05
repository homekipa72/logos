# CHANGELOG — 앱 공통 분리 (2차 모듈화)

기준: origin/main `b94eb2e` (증표·인증서 분리). `js/app.js`(776줄)를 기능별 10개 파일로 나눴다.
동작 변경 없음. ID·data-action·data-change·data-input·저장 키는 그대로다.

## 분리 표

| 옛 `js/app.js` | 새 파일 | 책임 |
|---|---|---|
| 화면 전환·제목·초점·하단 네비 (`view`, `announceView`) | `js/navigation.js` (49줄) | 화면 전환. admin/certAdmin 게이팅 유지 |
| 대화상자 (`appDialog`, `appAlert`, `appConfirm`) | `js/dialogs.js` (24줄) | 알림·확인 대화상자 |
| 환영 안내 (`ONBOARD_HIDE_KEY`~`hideOnboardForDay`, DOMContentLoaded) | `js/onboarding.js` (89줄) | 첫 시작 안내·오늘 하루 닫기·ESC·Tab·포커스 복귀 |
| 구절 선택 (`clearSelectMode`~`toggleVerse`) | `js/verse-selection.js` (21줄) | 구절 선택 모드·선택 바. 선택 상태는 notes.js 소유 |
| 구절 보관함 (`addVerseShelf`~`deleteShelfRecord`) | `js/verse-shelf.js` (13줄) | 책갈피·밑줄·메모 저장·표시. 보관 기록은 plans-storage.js 소유 |
| 구절 묵상 (`openVerseNote`~`saveVerseNote`, `saveNote`) | `js/verse-note.js` (69줄) | 구절 묵상 입력·저장. `noteVerseTarget`·`noteVerseText` 상태 소유 |
| 홈 (`startItemsForPlan`, `dashboard`, `resumeLastRead`) | `js/home.js` (35줄) | 홈 화면 |
| 읽기 미리보기 (`renderReadPlanPreview`, `renderPlanSchedulePreview`) | `js/read-preview.js` (109줄) | 읽기 화면 미리보기. details 접힘 상태 보존 유지 |
| PWA 설치 (`setupPwaInstall` IIFE) | `js/pwa-install.js` (63줄) | PWA 설치 프롬프트·안내 |
| 남은 조정자 (최상위 초기화·ACTIONS 위임·첫 페인트·`safe`·`logosRehydrateFromStorage`) | `js/app.js` (372줄, 얇게 유지) | 초기화 조정자. 로드 순서 마지막 유지 |

- classic script + 전역 스코일 방식 유지 (ES Modules 전환 아님). 로드 순서: `navigation → dialogs → onboarding → verse-selection → verse-shelf → verse-note → home → read-preview → pwa-install → app.js` (`guide.js` 뒤, 마지막).
- `view()`가 읽는 `noteVerseTarget`은 `verse-note.js` 소유다. `view()`는 런타임에만 호출되므로 로드 순서에 영향이 없다.
- `focusMode`는 얇은 `app.js`에 둔다 (`reader.js`의 `toggleFocusMode`가 런타임에 읽는다).
- `safe()`는 얇은 `app.js`에 둔다 (마지막 로드라 기존과 같은 전역 `safe`가 된다).
- `scripts/split-app.py`는 이 분리를 만든 스크립트다 (원본을 그대로 잘라 10개 파일로 조립, 코드 재작성 없음).

## 유지된 계약 (건드리지 않음)

- `view()`의 admin/certAdmin 게이팅 (토스트 + home 리다이렉트).
- `setRecognitionTab` 무한 재귀 방지, `restartPilgrimage` 게이팅, `issuingCertificate` 중복 발급 잠금.
- `renderReadPlanPreview`의 details 접힘 상태 보존 (오늘·밀린 분량·통독 현황).
- ACTIONS 이름과 data-action/data-change/data-input 연결. `openBadgeDetail`의 window 폴백.
- 온보딩 자정 숨김 키(`onboardHideUntil_v1`)와 영구 닫기 플래그 미사용.

## 바뀐 참조

- `index.html`: `app.js` 한 줄을 10개 파일로 교체 (defer 순서 유지, `app.js` 마지막).
- `server.js` allowlist, `sw.js` SHELL 목록을 같은 10개로 교체. `CACHE_VERSION` → `v110-app-split`.
- 테스트 11개 파일의 app.js 참조를 새 파일에 맞게 교체 (단언·동작은 그대로).
  `test/onboarding.test.js`, `test/ui-smoke.node.js`, `test/a11y-markup.test.js`,
  `test/notes-workflow.test.js`, `test/completed-plan-recovery.test.js`,
  `test/schedule-range.test.js`, `test/cert-admin-gate.test.js`,
  `test/regression-guards.test.js`, `test/read-issue.test.js`,
  `test/vault-cleanup.test.js`, `test/ui-smoke.spec.js`(E2E 스크립트 목록).
  `test/settings-workflow.test.js`는 변경 없음 (`app.js`가 여전히 마지막이고 `initSettingsControls()` 호출 유지).
- `MODULES.md`(app.js 행을 10개 행으로), `AI_RULES.md`, `ARCHITECTURE.md`,
  `README.md`, `docs/LOGOS_GUIDE_FRONTEND_API_TESTS.md`,
  `docs/LOGOS_GUIDE_IMPLEMENTATION.md` 업데이트.
