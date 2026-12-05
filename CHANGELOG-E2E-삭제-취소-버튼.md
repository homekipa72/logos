# E2E 삭제 확인 테스트 타임아웃 수정 (2026-12-04)

## 원인
`npm run test:e2e` 1건 실패 — 삭제 확인 테스트가 30초 타임아웃으로 끝났다.
`#badgeDeleteCancelBtn` 클릭을 30초 동안 기다렸는데 버튼이 나타나지 않았다.

- 테스트(`test/certificate-image.spec.js:70`)는 취소 버튼을 `#badgeDeleteCancelBtn`으로 찾는다.
- 그런데 실제 취소 버튼(`index.html:874`)에는 `id`가 없었다.
  `data-action="cancelDeleteCertificateRecord"`만 있고 `id="badgeDeleteCancelBtn"`이
  빠져 있었다. (삭제 확인 버튼 `#badgeDeleteConfirmBtn`에는 id가 있었다.)
- 삭제 확인 박스 자체는 잘 떴고(69번 줄 통과), 취소·삭제 동작 함수도 정상이었다.
  버튼을 찾을 수 없어 클릭만 안 된 것이다.

## 수정 (index.html)
- 취소 버튼에 `id="badgeDeleteCancelBtn"`을 추가했다. 동작 코드는 바꾸지 않았다.

## 회귀 테스트 (test/regression-guards.test.js)
- `test/certificate-image.spec.js`가 `locator('#...')`로 참조하는 id가
  `index.html`에 `id="..."`로 존재하는지 검사한다.
  JS가 런타임에 만드는 id는 허용 목록(`dynamicIds`)에 둔다.
  (예: `guideTopics`는 js/guide.js가 만든다.)
- 수정 전 index.html로는 같은 테스트가 실패함을 확인했다.

## 기타
- `sw.js` CACHE_VERSION → `v97-delete-cancel-id` (index.html이 캐시 대상이라 올림,
  check:cache 기록 갱신 포함).
- E2E는 로컬에서 실행하지 않았다(Chromium 설치 거절됨). 푸시 후 GitHub Actions에서
  `npm run test:e2e`가 전부 통과하는지 확인할 것.
