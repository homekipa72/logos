# CHANGELOG — 증표·인증서 분리 (1차 모듈화)

기준: origin/main `9d55494` (chapterCache 정리). `js/badges.js`(1492줄)를 기능별 5개 파일로 나눴다.
동작 변경 없음. ID·data-action·저장 키·인증번호 형식·발급 규칙은 그대로다.

## 분리 표

| 옛 `js/badges.js` | 새 파일 | 책임 |
|---|---|---|
| 정의·분류 (BADGE_SVG, BADGE_DEFS, BOOK_BADGE_DEFS, CERT_ERAS, defEraId, badgeCertificateKind, certificateDisplayTitle, pilgrimageLabel 등) | `js/badge-definitions.js` (272줄) | 순수 정의·분류. `books`(data.js)만 의존 |
| 상태·판정·수여 (badgeAwards·certificateRecords·recognitionTab 등 상태, ensureBadgeState, isBadgeComplete, badgeProgress, awardBadge, checkBadgeAwards) | `js/badge-progress.js` (213줄) | 증표 상태·완독 판정·수여 |
| 인증번호·발급·미리보기 (makeBadgeCertificateNo, parseCertificateNo, issueCertificateFromBadge, renderBadgeCertificatePreview, renderBadgeShareCanvas 등) | `js/certificate-issue.js` (486줄) | 인증번호·발급·미리보기·기본 인증서 캔버스 |
| 모달·보관함·삭제·다시 순례·상태 관리 (showBadgeModal, renderBadges, renderCertificateVault, 삭제·다시 순례 확인, 무효·재발급) | `js/certificate-vault.js` (550줄) | 증표 모달·인증서함·삭제·다시 순례·상태 관리 |
| 공유·저장 (shareBadge, buildBadgeShareText) | `js/certificate-share.js` (68줄) | 인증서 공유·저장 |

- classic script + 전역 스코일 방식 유지 (ES Modules 전환 아님). 로드 순서: `badge-definitions → badge-progress → certificate-issue → certificate-vault → certificate-share` (`certificate-render.js` 뒤, `cert-admin.js` 앞).
- 각 파일 끝에 자기 파일의 함수를 `window`에 노출하는 try/catch 블록을 뒀다 (기존 `badges.js` 마지막 블록을 나눈 것). 클릭 위임(`data-action="openBadgeDetail"`)은 `certificate-vault.js`로 옮겼다.
- `certificateCategoryCode`·`certificateScopeCode`·`saveCertificateRecord`은 구 형식 잔재·미사용 코드지만 삭제하지 않고 그대로 옮겼다.
- `scripts/split-badges.py`는 이 분리를 만든 스크립트다 (원본을 그대로 잘라 5개 파일로 조립, 코드 재작성 없음).

## 유지된 가드 (건드리지 않음)

- `setRecognitionTab`의 무한 재귀 방지 (탭이 바뀔 때만 다시 그리기).
- `restartPilgrimage` 게이팅 (인증서 미발급 시 읽기 기록 삭제 금지).
- `issuingCertificate` 중복 발급 잠금 (try/finally).
- 추가 발급 없음 (이미 발급된 증표는 기존 인증서를 연다).
- 공유·저장 합친 버튼 (모바일 공유 시트, 데스크톱 다운로드, AbortError 무시).

## 바뀐 참조

- `index.html`: `badges.js` 스크립트 태그 1개 → 5개.
- `server.js` allowlist, `sw.js` SHELL: `badges.js` 항목 → 5개.
- `MODULES.md`: 인증·인증서 행을 5개 파일 행으로 나눔. 인증서 이미지 행의 소유자 표기도 바꿈.
- `AI_RULES.md`, `ARCHITECTURE.md`(파일 트리·스크립트 순서·증표 계산 문장), `README.md`(파일 트리·표), `CERTIFICATE-IMPLEMENTATION.md`, `js/missa.js` 주석, `js/certificate-render.js` 주석.
- `docs/CERTIFICATE-SYSTEM.md`, `docs/CERTIFICATE-IMAGES.md`, `docs/CERTIFICATE-NUMBERING.md`에는 `badges.js` 언급이 없어서 바꿀 것이 없었다.
- 테스트 10개 파일: vm 로드 목록의 `js/badges.js`를 5개 파일로 교체. `badgesSrc` 정적 검사는 5개 파일을 합친 문자열로, `restart-guard`는 `certificate-vault.js`로 읽도록 바꿨다. 단언·동작은 바꾸지 않았다.

## 검증

- `npm test` 33개 스위트 전부 통과, `npm run lint` 통과, `npm run check:cache` 통과.
- `sw.js` CACHE_VERSION `v109-badge-split`. `test/restart-guard.test.js`의 버전 단언을 v109로 업데이트했다.
- 패치는 깨끗한 `9d55494` 클론에 `git apply --check` 통과, 그 클론에서도 `npm test` + `check:cache` 통과.
- E2E는 로컬에서 실행하지 않았다 (Chromium 설치 거부됨). GitHub Actions에서 확인해야 한다.
