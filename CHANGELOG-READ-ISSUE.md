# 통독 화면 발급 + 증표 모달 정리 (2026-12-04)

## A. 통독 화면에서 인증서 발급 (스크린샷 1~5번 설계)

- 읽기 화면(`view('read')`) 상단의 계획 미리보기(`renderReadPlanPreview`, `js/app.js`)에
  **나의 성경 통독 현황** 섹션을 추가했다. 기존 "책별 진도"를 확장한 것으로,
  책별 진도 계산(`pr.seq` + `planChapterDone`)은 그대로 재사용한다.
- 각 권마다 권명, 완료 장수/전체 장수, 진행률 바, %를 보여준다. 완료된 권에는
  **통독 완료** 배지를 붙인다.
- 완료된 권에는 인증서 상태가 따라붙는다 (`readBookCertHtml`, `js/badges.js`).
  - 아직 발급 안 됨: **발급 가능** 배지 + **인증서 발급하기** 버튼
    (`data-action="issueCertificateFromRead"`, 바로 `issueCertificateFromBadge`로 발급).
  - 이미 발급됨: **발급 완료 · 발급일** + **인증서 보기** 버튼 (최신 기록 열기).
  - 미완료 권: 버튼 없음.
- 통독 화면을 그릴 때 `checkBadgeAwards()`를 먼저 불러, 완료된 권의 증표가
  수여된 뒤에야 발급 버튼이 동작하게 한다.
- 이름이 설정에 없으면 발급하지 않고 토스트로 안내한 뒤 환경 설정으로 이동한다.
  통독 화면에는 이름 입력란을 만들지 않았다.
- 발급 후에는 기존 동작대로 인증서 미리보기 모달(공유·저장·삭제·닫기)이 뜨고,
  인증서함에 자동 저장된다.

### 구현 중 잡은 빈틈: 계획 완료 기록이 전역 통독 기록에 안 남았다
- "오늘 완료"(`completePlanToday`)로 장을 완료하면 계획 상태에만 남고 전역
  `chapterRead_v1`에는 안 남았다. 그런데 증표·인증서 발급 판정(`isBadgeComplete`)은
  전역 기록을 기준으로 하므로, 계획으로만 완료한 권은 발급 버튼을 눌러도
  "모두 읽은 뒤에 발급할 수 있습니다"가 떴다.
- `setPlanChapterDone`(`js/plans-storage.js`)에 미러를 넣었다
  (`mirrorChapterDoneGlobal`): 계획으로 장을 완료하면 전역 `chapterRead`/
  `verseRead`에도 함께 기록하고 저장한다. `togglePlanVerse`로 장이 완료될 때도
  같다. 해제는 전역 기록을 지우지 않는다 (기존 동작 유지).

## B. 증표 상세 모달 정리 (마지막 스크린샷)

- 증표 상세 모달(증표 모드)에서 제거했다: 디자인 이미지(`#badgeModalDesign`),
  이름 입력란(`#badgeIssueName`, `#badgeIssueBaptism`) 및 안내 문구(`#badgeIssueNotice`).
- **모달 입력란 방식은 폐기한다.** 이름 입력은 환경 설정 '나의 정보'로 일원화한다
  (직전 패키지에서 설정 입력란을 만들었고, 이번에 모달 입력란을 없앴다).
- 발급 버튼(`#badgeIssueCertBtn`)은 유지한다. 설정에 저장된 이름으로 발급하고,
  이름이 없으면 발급하지 않고 토스트로 안내한 뒤 설정 화면으로 이동한다.
- 발급 후 미리보기 패널(`#badgeModalCertPanel`, 공유·저장·삭제·닫기)은 유지한다.
  이것은 발급 결과 화면이다.
- `updateVaultCertificateIdentity()`/`storedCertificateIdentity()`/
  `badgeCertificateMeta()`에서 모달 입력란 참조를 제거했다. 이름의 출처는 이제
  환경 설정 입력란과 저장소뿐이다. 빈 입력이 저장된 이름을 지우지 않는 보호는 유지한다.
- 설정 화면 안내 문구도 고쳤다: "이름이 비어 있으면 인증서를 발급할 수 없습니다.
  먼저 여기에 성명을 입력해 주세요."

## 테스트
- 신규 `test/read-issue.test.js`: 미완료 권 버튼 없음, 완료 권 발급 가능/발급하기,
  발급됨 권 발급 완료·발급일 + 인증서 보기, 이름 없으면 발급 안 됨 + 설정 안내,
  이름 있으면 바로 발급, 통독 미완료면 발급 안 됨, 계획 완료 미러 정적 확인,
  통독 화면 현황 섹션 정적 확인, 모달 디자인 이미지·이름 입력란 없음 정적 확인.
  두 새 테스트 모두 수정 전 코드에서 실패함을 확인했다 (stash 후 실행).
- `test/certificate-identity.test.js`를 새 모델에 맞게 다시 썼다 (설정만 입력,
  모달·보관함 입력란 없음 정적 확인 포함).
- E2E `test/certificate-image.spec.js` 1번 테스트에서 디자인 이미지 확인
  (`#badgeModalDesign`)을 뺐다. 발급·미리보기·저장·삭제 흐름 검사는 그대로다.
- `npm test` 31개 스위트 전수 통과, `npm run lint`, `npm run check:cache` 통과.
- `sw.js` CACHE_VERSION → `v101-read-issue` (대비 테스트가 글자색 `--gold`를
  금지해서 `--gold-text`로 고친 뒤 해시가 달라져 한 번 더 올렸다).

## 검증 안 된 것
- **E2E는 로컬에서 실행하지 않았다** (사용자가 Chromium 설치를 거절했음).
  GitHub Actions CI에서 확인해야 한다. 특히 통독 화면 발급 버튼과
  모달 입력란 제거 후의 발급 흐름이 CI에서 그대로 동작하는지 확인해야 한다.
