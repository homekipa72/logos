# E2E 인증서 발급 막힘 수정 (2026-12-04)

## 원인
`npm run test:e2e` 3건 실패 — 발급 버튼을 눌러도 인증서 미리보기 `src`가 비어 있고
인증서 모달 패널이 뜨지 않았다. 무한 재귀는 이미 고쳐진 상태였다.

- 발급(`issueCertificateFromBadge`)은 시작할 때 `updateVaultCertificateIdentity()`를
  부르고, 그 함수는 보관함 입력란(`#vaultCertificateName`) 값을 저장된 성명에
  덮어씌웠다.
- 그런데 보관함 입력란은 인증서함을 열지 않으면 비어 있다. E2E도 실제 사용도
  모달에서 발급을 누르기 전에 인증서함을 열지 않으므로, 입력란은 비어 있다.
- 그래서 저장된 이름(예: 김요한)이 빈 문자열로 지워졌고, 뒤이어
  `storedCertificateIdentity()`가 성명을 찾지 못해 발급이
  "성명을 입력해 주세요"에서 일찍 끝났다. 인증서가 만들어지지 않으니
  미리보기도, 인증서 패널도 뜨지 않았다.
- Node 재현으로 확인했다: 수정 전에는 `updateVaultCertificateIdentity()` 한 번에
  저장 이름이 ""이 되고, 수정 후에는 "김요한"이 유지된다.

## 수정 (js/badges.js, `updateVaultCertificateIdentity`)
- 빈 입력란은 저장된 성명을 지우지 않는다. 값이 있는 입력란을 쓰고
  (입력 중인 칸 우선, 그 다음 모달, 그 다음 보관함), 둘 다 비어 있으면
  저장값을 유지한다. 두 입력란 동기화(서로 같은 값 채우기)는 그대로 둔다.
- 보관함에서 입력해도, 모달에서 입력해도 저장값이 따라간다.

## 회귀 테스트 (test/certificate-identity.test.js, package.json에 연결)
- 보관함 입력란이 비어 있어도 저장된 이름이 유지되는지,
  보관함/모달에서 입력하면 저장값이 따라가는지 검사한다.
  수정 전 코드로는 같은 테스트가 실패함을 확인했다.

## 기타
- `sw.js` CACHE_VERSION → `v96-cert-name-wipe-fix` (check:cache 기록 갱신 포함).
- E2E는 로컬에서 실행하지 않았다(Chromium 설치 거절됨). 푸시 후 GitHub Actions에서
  `npm run test:e2e`가 통과하는지 확인할 것. 이미지 합성 단계(`data-source='image'`,
  800×800)까지 CI에서 확인해야 한다.
