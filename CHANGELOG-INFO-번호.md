# 나의 정보·인증번호 간소화 (2026-12-04)

기준 커밋: `72b2945` (E2E 통과 — GitHub Actions 초록불).

## 1. E2E 확인 — 완료 (별도 작업 없음)

GitHub Actions run 47473584191 (72b2945) completed success. E2E를 포함한 전체 워크플로가 통과했다.

## 2. 나의 정보는 환경 설정에서 입력 + 안내

- 환경 설정 화면에 **나의 정보** 카드를 추가했다 (`index.html`, `#settingsMember`).
  성명 + 세례명 입력란, 안내 문구 포함: "발급되는 인증서에 표시되는 이름입니다. 언제든
  바꿀 수 있으며, 바꿔도 이미 발급된 인증서는 바뀌지 않습니다." / "인증서 발급 시 이
  정보로 인증서가 발급됩니다. 이름이 비어 있으면 발급할 때 입력해야 합니다."
- 저장 위치는 기존 키(`badgeCertificateName` / `badgeCertificateBaptismName`) 그대로라
  발급 흐름이 그대로 동작한다. 설정 입력란은 기존 `data-input` 메커니즘으로 저장소를
  업데이트한다. 설정 화면을 열 때 저장된 이름이 채워진다 (`syncSettingsIdentity()`).

## 3. 인증서 발급 희망 시 정보 입력 + "발급됨" 안내

- 증표 상세 모달의 이름 입력란은 그대로 둔다 — 여기가 발급 시점의 입력 장소다.
- 모달에 안내를 넣었다 (`#badgeIssueNotice`): 이름이 있으면 "이 정보로 인증서가
  발급됩니다: {이름} {세례명}", 없으면 입력하라는 안내와 함께 환경 설정의 '나의 정보'에서도
  입력할 수 있다고 알려준다.
- 이름이 없으면 발급되지 않는 동작은 그대로 유지한다 (발급 버튼은 증표가 있을 때만
  활성화되고, 이름이 없으면 발급 시 안내 토스트와 함께 멈춘다).

## 4. 증표 및 인증서에서는 정보를 입력하지 않음

- 인증서함 패널의 이름 입력란(`#vaultCertificateName`, `#vaultCertificateBaptismName`,
  `#certificateIdentityCard`)을 `index.html`에서 제거했다. 보관함은 보기만 하는 화면이다.
- `updateVaultCertificateIdentity()` / `storedCertificateIdentity()` /
  `badgeCertificateMeta()` / `renderCertificateVault()`에서 보관함 입력란을 읽고 쓰는
  부분을 제거했다. 이름의 출처는 이제 환경 설정 입력란과 모달 입력란, 그리고 저장소뿐이다.
- 빈 입력란이 저장된 이름을 지우지 않는 보호는 그대로 유지한다.

## 5. 인증번호 간소화

- 새로 발급되는 인증번호 형식: **`LOGOS-{YYYY}-{NNNN}`** (예: `LOGOS-2026-0001`).
  연도 + 전역 순번 0 채움 4자리. 순번은 기존의 영속 카운터(`certificateSeq_v1`, 기기
  단조 증가)를 재사용한다. 이미 발급 이력이 있는 기기에서는 카운터가 이어지므로 첫 새
  형식 번호가 `0001`이 아닐 수 있다.
- 기존 긴 형식(`LOG-B-GN-20261203-0007-A3F2-K`)은 새로 만들지 않는다. 기존 기록의
  번호는 그대로 둔다 (마이그레이션 없음).
- `parseCertificateNo`는 새 형식과 구 형식 둘 다 유효로 인정한다. 구 형식은 체크
  문자 검증을 유지한다.
- 인증서에 출력되는 번호(캔버스 + 이미지 합성)는 기록의 번호를 그대로 쓰므로 새 발급분부터
  새 형식이 출력된다. 새 번호는 짧아 한 줄에 들어간다 (구 형식은 길어서 두 줄로 나눴다).
- 관련 문서 업데이트: `docs/CERTIFICATE-NUMBERING.md` (형식 전면 개정),
  `docs/CERTIFICATE-IMAGES.md`, `docs/CERTIFICATE-SYSTEM.md`.

## 테스트

- `test/certificate-number.test.js`를 실제 `badges.js`를 vm으로 로드하는 방식으로
  바꿨다 (기존의 재현 구현은 새 형식과 어긋날 수 있어 실제 코드를 직접 검증한다).
  새 형식 발급·파싱, 구 형식 호환, 체크 문자 불일치, 형식 오류를 검사한다.
- `test/certificate-identity.test.js`를 새 모델에 맞게 다시 썼다: 설정 입력·모달 입력이
  저장소를 업데이트하고, 빈 입력이 저장된 이름을 지우지 않으며, 보관함에는 입력란이
  없다는 것을 검사한다 (정적 확인 포함).
- 두 새 테스트 모두 수정 전 코드에서 실패함을 확인했다.
- `npm test` 전수 통과, `npm run lint`, `npm run check:cache` 통과.
  `sw.js` CACHE_VERSION → `v99-info-and-number`.

## 검증 안 된 것

- E2E는 로컬에서 실행하지 않았다 (Chromium 설치 거절됨). 푸시 후 GitHub Actions에서
  확인해야 한다. 특히 인증번호 형식이 바뀐 뒤의 발급·재발급 흐름과 설정 화면의 이름 입력이
  CI에서 그대로 동작하는지 확인해야 한다.
