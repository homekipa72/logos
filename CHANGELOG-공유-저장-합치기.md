# 인증서 공유·저장 버튼 하나로 합치기 (2026-12-04)

## 변경
- 인증서 모달의 공유 버튼(`#badgeShareBtn` "이미지 공유")과 저장 버튼(`#badgeDownloadBtn` "저장")을 **공유·저장** 버튼 하나(`#badgeShareSaveBtn`)로 합쳤다. 모달 버튼은 이제 공유·저장, 삭제, 닫기 세 개다.
- 합친 버튼은 기존 `shareBadge`를 그대로 쓴다. 이 함수는 원래 공유가 안 되는 기기에서는 바로 저장으로 넘어가게 돼 있었다 (`navigator.share` 파일 공유 시도 → 안 되면 `saveBlobFile`로 PNG 다운로드 → 그래도 안 되면 문장 공유·복사).
- 저장 파일명은 기존 저장 버튼과 같다: `logos-{권명}-{인증번호}.png` (예: `logos-창세기-LOGOS-2026-0001.png`).
- `downloadBadgeCertificate` 함수는 삭제했다 (shareBadge가 저장을 포함한다). `js/app.js`의 액션과 `window` 노출도 함께 정리했다.
- 안내 문구도 바꿨다: "버튼 하나로 공유하거나 저장할 수 있습니다. 공유가 안 되는 기기에서는 바로 저장됩니다."

## 동작
- 모바일(파일 공유 가능): 공유창이 뜬다. 거기서 카카오톡·사진 저장 등으로 보낼 수 있다.
- 데스크톱·공유 불가 기기: PNG 파일이 바로 다운로드된다.
- 공유창을 닫으면(취소) 아무 일도 일어나지 않는다.

## 테스트
- E2E `test/certificate-image.spec.js`의 다운로드 검사가 합친 버튼을 클릭하도록 바뀌었다. 데스크톱 Chromium에서는 파일 공유가 안 돼 저장으로 넘어가므로 다운로드 검사가 그대로 동작한다.
- `test/regression-guards.test.js`에 가드를 넣었다: 모달에 `#badgeShareSaveBtn`이 있고, 옛 버튼 id와 `downloadBadgeCertificate` 함수가 없어야 한다.
- E2E는 로컬에서 실행하지 않았다(Chromium 설치 거절됨). 푸시 후 GitHub Actions에서 확인할 것.
