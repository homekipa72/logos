# 말씀의 길 UI 변경 8단계 — 인증서 버튼 노란 알약·장 이동 플로팅 바·기간 버튼 순서·드롭다운 (v124)

기준 커밋: 45d3dc1 "잡파일 제거: .DS_Store를 .gitignore에 추가하고 추적 해제"
CACHE_VERSION: v124-malssumgil-step8-cert-yellow-nav

사용자가 7단계 적용본 스크린샷을 보고 다듬어달라고 한 3가지다.

## 1. 인증서 발급·인증서 보기 버튼을 '통독 완료' 배지와 같은 크기·형태로, 노란색으로

### 원인 — 7단계 규칙이 전역 버튼 규칙에 졌다
7단계는 `main button.badge-cert-chip` 규칙(명시도 0,1,2)을 "같은 명시도로 뒤에 둔다"고
적었지만, 실제로는 전역 규칙 `main button:not(.alt):not(.chip)`(명시도 0,2,2)보다
낮았다. 그래서 알약 버튼에 min-height:40px·padding:10px 14px가 그대로 먹혀,
금색 채움 알약이 초록 테두리 배지보다 크게 보였다. 5단계 점 타원과 같은 원인이다.

### 고친 것
- `css/app.css`: 알약 버튼 규칙을 `main button.badge-cert-chip:not(.alt)`로 바꿔
  명시도를 0,2,2까지 올리고 뒤에 두어 전역 규칙을 이긴다. min-height:0·padding:1px 8px·
  font-size:.72rem·line-height:1.5 — 배지(`.badge-cert-chip`)와 같은 크기다.
- 색은 금색 채움(`background:var(--gold)`)에서 노란색 테두리 알약으로 바꿨다.
  `background:transparent;border-color:currentColor;color:var(--gold-text)`.
  '인증서 발급'(read-cert-ready)과 '인증서 보기'(read-cert-done) 두 버튼 모두 노란색이다.
- '통독 완료'·'발급 완료' span은 초록 테두리 그대로 둔다. 버튼 규칙은 span에 닿지 않는다.
- 증표 모달의 두 버튼도 같은 알약 클래스로 바꿨다. `#badgeIssueCertBtn`은
  `badge-share-primary`에서 `badge-cert-chip read-cert-ready`로, `#badgeViewCertBtn`은
  `alt`에서 `badge-cert-chip read-cert-done`으로. 모달 버튼 줄(`.badge-share-actions`)은
  버튼을 늘이므로 알약 버튼은 `flex:0 0 auto`로 내용 크기대로 둔다.
- 발급 기능·발급 조건·인증서 번호 로직은 건드리지 않았다.

### 참고
사용자가 직접 원한 형태다. 버튼이 상태 표시처럼 보여 누르는 건지 덜 드러날 수 있다.

## 2. 장 이동 버튼을 화면 하단 중앙에 떠 있는 막대로

### 바꾼 것
- 7단계에서는 고정 독을 없애고 버튼을 본문 아래로 옮겼는데, 사용자가 읽는 동안 계속
  보이게 해달라고 했다. 그래서 하단 중앙 플로팅 바로 되돌렸다. DOM 순서는 본문 뒤
  그대로 두고 CSS(`.read-nav-bottom`)만 `position:fixed;left:50%;transform:translateX(-50%)`로
  고정한다. 줄 id는 `readNavFloat`이다. 옛 고정 독 id(`readDock`)는 다시 쓰지 않는다.
- 모바일: `bottom:calc(72px + safe-area)` — 하단 네비(높이 ~64px)보다 위.
  데스크톱: `bottom:16px`.
- 글자 바가 플로팅 바와 겹치지 않게 글자 바의 sticky 위치를 올렸다. 데스크톱
  `bottom:80px`, 모바일 `bottom:calc(132px + safe-area)`.
- 본문 끝 내용이 플로팅 바에 가려지지 않게 읽기 화면 아래 여백 `#read{padding-bottom:56px}`을 뒀다.
- 이 장 완료 동작은 7단계 그대로: 완료 표시 후 다음 장으로 자동 이동 + 넘어간 본문 맨 위로
  스크롤. 마지막 장이면 제자리에 남는다.
- 안내문(js/guide.js)도 "화면 하단 중앙에 떠 있는 이전·이 장 완료·다음 장 버튼"으로 고쳤다.

## 3. 만들기 기간 설정: 기간 버튼 먼저 + 버튼 바로 아래 드롭다운

### 바꾼 것
- 순서 변경: [주일 제외] [기간·1년] → [기간 버튼] [주일 제외]. 기간 버튼이 먼저다.
- 기간 메뉴를 버튼에 붙은 드롭다운으로 바꿨다. 버튼과 메뉴를 `<span class="plan-duration-wrap">`
  으로 감싸고, 메뉴를 `position:absolute;top:calc(100% + 4px)`로 버튼 바로 아래에 둔다.
  6단계의 줄 아래 펼침 박스 형태에서 버튼 기준 드롭다운 형태로 바꾼 것이다.
- 버튼 라벨에 펼침 표시(▾)를 달았다. `기간 · 1년 ▾`, 하루 분량 방식이면 `기간 ▾`.
  (js/plans-ui.js syncPlanDurationBtn)
- 메뉴 항목은 그대로 100일·40주간(280일)·1년(365일)·2년(730일) 4개만 둔다.
  아래쪽 프리셋 줄(40일·100일·1년·2년·하루 3장·하루 5장)은 건드리지 않았다.

## 변경 파일
- css/app.css — 알약 버튼 명시도·노란 테두리, 플로팅 바, 글자 바 위치, 기간 드롭다운
- index.html — 모달 발급/보기 버튼 클래스, 장 이동 줄 id, 기간 버튼 순서·래퍼·메뉴 이동
- js/plans-ui.js — 기간 버튼 라벨 펼침 표시(▾)
- js/guide.js — 읽기 안내 문구(플로팅 막대)
- js/certificate-vault.js — 건드리지 않음 (버튼 클래스는 그대로, CSS만 바뀐다)
- sw.js — CACHE_VERSION v124-malssumgil-step8-cert-yellow-nav
- package.json — 신규 테스트를 npm test 체인에 연결
- .shell-hash.json — check:cache 기록 갱신 (v124)
- eslint.globals.json — lint가 새 전역을 기록하면 갱신
- test/malssumgil-step8-cert-yellow-nav.test.js — 신규
- test/malssumgil-step7-buttons-guide.test.js — 알약 규칙·플로팅 바·안내문 단언을 8단계에 맞게 수정, CACHE_VERSION v124
- test/malssumgil-step6-phone-map-create.test.js — 기간 버튼 순서·라벨(▾) 단언 수정, CACHE_VERSION v124
- test/malssumgil-step2b-home-button.test.js, test/malssumgil-step3-map.test.js, test/malssumgil-step3b-map-polish.test.js, test/malssumgil-step4-vaults.test.js, test/malssumgil-step5-map-plan-fix.test.js — CACHE_VERSION v124
- test/pilgrim-create.test.js — 인증서 버튼 단언 문구(노란색 테두리 알약)
- CHANGELOG-말씀의길-8단계-인증서노란알약-플로팅바.md — 신규 (이 파일)

## 검증
- 작업 클론 + 깨끗한 45d3dc1 클론 패치 적용, 양쪽에서 lint·check:cache·전체 npm test.
- 3000번 포트 빈 것 확인 후 CI=true 전체 E2E (A11Y-01 교훈: 낡은 서버 재사용 금지, A11Y-01만 따로 돌리지 않음).
- Chromium 실측: 데스크톱 폭에서 통독 완료 배지와 인증서 버튼 크기 비교, 390px에서 플로팅 바·기간 드롭다운 확인.

## 알려진 사항
- certificate-image E2E 테스트는 7단계 때부터 로컬 headless Chromium에서 파일명이
  떨어지는 기존 문제로 실패한다. CI(Ubuntu)에서 재확인해야 한다.
- 기간 선택 시 주일 제외가 꺼지는 기존 동작(setPlanDuration이 planSkipSundays=false로
  두는 것)은 이번 단계에서 건드리지 않았다.
