# 변경 사항 — 말씀의 길 증표 · 인증서 연결 (2026-12-03)

올려주신 `logos-certificates-fixed.zip`과 동일한 코드(104개 파일, 내용 동일)에
말씀의 길 증표가 발급되면 오늘 제작한 말씀의 길 완료 인증서를 받을 수 있도록 연결했습니다.
인증서는 보관함에 저장되고 PNG 저장·공유할 수 있습니다.

## 흐름

1. 말씀의 길 계획 100% 완료 → `plans` 증표 자동 수여 (기존 동작 유지)
2. 증표 모달에서 「말씀의 길 완료 인증 발급」 버튼 → 성명 입력 후 발급
   - 또는 말씀의 길 완료 기록의 「인증서 받기」 버튼 → 발급 모달로 이동
   - 이미 발급한 인증서가 있으면 버튼이 「인증서 보기」로 바뀌어 보관함 기록을 연다
3. 발급 후 인증서 패널에서 미리보기 → 「저장」(PNG 다운로드) 또는 「이미지 공유」(모바일 공유)

## 바뀐 파일

- `js/badges.js`
  - 계획 완료 시 `badgeAwards.plans.lastPlanId`에 완료한 계획 id 저장
  - `certificateDisplayTitle`: 계획 인증서 제목을 확정된 `말씀의 길 완료 인증`으로 수정
    (이전에는 `말씀의 길 완료 완독 인증`으로 나왔다)
  - `renderPlanCertificateCanvas` 추가: 오늘 확정한 네이비·골드 디자인(1080×1080 정사각형)으로
    계획 인증서만 따로 그린다. 제목이 가장 크고, 그 아래 말씀의 길 이름이 별도 금색 칸,
    아래 2×2 칸에 회원 이름(세례명 포함) / 순례 완료 날짜 / 인증번호 / 순례 기간.
    구절은 시편 119,105. 권별·범위 인증서 캔버스는 그대로이다.
  - 발급 기록에 `planId`·`planName`·`planStart` 저장 (`pathCertificates_v1`)
  - `openPlanCertificate(planId)`, `certificateForPlan(planId)`,
    `resolvePlanForCertificate(planId)`, `pilgrimagePeriodText(plan)` 추가
  - 증표 모달의 발급 버튼 문구를 계획에 맞게 표시, 공유 문장에 계획 이름·순례 기간 포함
  - 범위 인증서함에 계획 인증서 카드에 계획 이름 표시
  - 날짜만 있는 순례 기간은 기기 현지 날짜로 해석 (UTC 자정 해석 시 시차로 하루 밀림 방지)
- `js/plans-ui.js`: 완료 기록마다 `인증서 받기` / `인증서 보기` 버튼 추가
- `js/app.js`: `openPlanCertificate` 액션 추가
- `sw.js`: `CACHE_VERSION`을 `v90-plan-certificate-link`로 올림
- `docs/CERTIFICATE-SYSTEM.md`: 연결 방식·인증서 이미지·보관/공유 설명 추가,
  인증번호 형식과 PNG 크기(1080×1080 정사각형) 정정
- `test/badge-definitions.test.mjs`: 제목·계획 연결·순례 기간·캔버스 필드 테스트 추가

## 검증

- `node --check js/badges.js js/plans-ui.js js/app.js` — 통과
- `npm test` — 26개 테스트 모두 통과 (새 테스트 포함)
- `npm run check:cache` — 통과 (`CACHE_VERSION=v90-plan-certificate-link`)

## 확인 방법

1. `npm start`로 앱을 실행하고 말씀의 길 계획을 끝까지 읽어 100%를 만든다.
2. 증표 모달에서 「말씀의 길 완료 인증 발급」을 누른다.
   (또는 말씀의 길 화면의 완료 기록에서 「인증서 받기」)
3. 성명을 입력하고 발급하면 네이비·골드 인증서 미리보기가 나온다.
4. 「저장」으로 PNG를 받고, 「이미지 공유」로 공유한다.
5. 인증(인증서함) 범위 탭에서 발급한 인증서를 다시 열 수 있다.

## 참고

- 발급된 인증서는 수정되지 않으며, 같은 계획으로 다시 받으면 회차가 올라간 새 인증서가 발급된다.
- 인증서 이미지는 앱 안에서 캔버스로 그려진다. 오늘 제작한 정적 PNG 86장은 별도이며,
  정적 이미지로 쓰려면 `/certificates/` 아래에 두고 `<picture>`로 연결하는 방식이
  `logos-integrated-certificates-webp.zip`의 적용 안내에 있다.
