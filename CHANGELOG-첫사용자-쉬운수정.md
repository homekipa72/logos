# CHANGELOG — 첫 사용자 쉬운 수정 (환영 모달·네비·홈 한 줄·알림 제목)

기준 커밋: 56bbb14 "앱 공통 분리: app.js를 기능별 10개 파일로 나눔"
버전: sw.js CACHE_VERSION v111-onboard-easy

## 배경

2026-12-05 처음 사용하는 사람 입장에서 실제 앱(데스크톱)을 열어본 결과 다섯 가지
아쉬운 점이 나왔다. 그중 텍스트·버튼만으로 고칠 수 있는 쉬운 네 가지를 한 묶음으로
고친다. 어려운 두 가지(오늘의 말씀 로딩 15~20초, 계획 만들기 첫 화면 복잡함)는
이번 묶음에 넣지 않고 따로 본다.

사용자가 나눈 얘기를 반영한 결정:
- Logos는 플랫폼이고 말씀의 길은 그 안의 성경 통독 프로그램 중 하나다.
- 말씀의 길은 "성경 통독을 하면서 말씀과 함께 순례의 길을 걷는다"는 뜻이다.
- 오늘의 말씀은 매일 복음을 읽을 수 있도록 하기 위한 것이다.
- "말씀의 길"만 적힌 섹션은 말씀의 길 만들기(계획 생성)이다.

## 바꾼 것

1. 환영 모달에 X 닫기 버튼
   - `index.html` 모달 첫 자식으로 `×` 버튼 추가
     (`data-action="closeOnboardModal"`, `aria-label="닫기"`).
   - `js/app.js` ACTIONS에 `closeOnboardModal` 한 줄 추가 → `closeOnboardModal(true)`
     (ESC와 똑같이 닫기만 하고, 자정 숨김은 저장하지 않음).
   - `css/app.css`: `.modal-box`에 `position:relative` 추가, `.modal-close` 스타일 추가.
     주의: 415번 줄 `#onboardModal .modal-box button{width:100%}` 때문에 X 버튼은
     `width:auto`로 따로 풀어야 한다.
   - "오늘 하루 창 닫기" 문구를 **"오늘은 다시 보지 않기"**로 변경. X(닫기만)와 역할 구분.
2. 환영 모달 부제 한 줄 추가
   - 제목 아래: "Logos의 성경 통독 프로그램 — 말씀과 함께 순례의 길을 걷습니다."
     처음 온 사람이 이게 플랫폼 안의 통독 프로그램이라는 걸 첫 화면에서 알 수 있게 한다.
3. 사이드 네비 레이블 단축 (`index.html` 35~37번 줄)
   - "말씀의 길 노트" → **"노트"**, "말씀의 길 인증" → **"증표·인증서"**,
     "말씀의 길 통계" → **"통계"**.
   - 화면 제목(h1)과 사용방법 글은 그대로 둔다. 프로그램 이름을 자기 구역 안에서
     반복하는 것을 뗀 것이고, 프로그램 이름 자체는 홈 제목과 환영 모달에 남는다.
4. 홈에 통독 한 줄 설명 (`index.html` h1 바로 아래, 정적 HTML만 추가)
   - "말씀의 길은 성경 73권을 처음부터 끝까지 읽으며 말씀과 함께 순례의 길을 걷는
     통독 프로그램입니다."
5. 설정 알림 제목 (`index.html` 258번 줄)
   - "말씀의 길 알림 (캘린더로 내보내기)" → **"캘린더 알림 (.ics 내보내기)"**.
     앱 푸시 알림으로 오해하지 않게 한다. 아래 설명문은 그대로 둔다.

## 바꾸지 않은 것

- 모달 재등장 규칙: "오늘은 다시 보지 않기"는 자정까지만 숨기고, 영구 숨김은 만들지 않는다.
- "인증" 화면 제목·설명: 이미 증표와 인증서를 설명하고 있다.
- ID, data-action(기존), 저장 키 변경 없음. 새로 추가된 data-action은 `closeOnboardModal` 하나뿐이다.
- 오늘의 말씀 로딩, 계획 만들기 화면은 이번 묶음 범위 밖이다.

## 테스트 변경 (설계 당시 "변경 없음 예상"은 틀렸음 — 확인 결과)

- `test/ui-smoke.spec.js`: 환영 모달 버튼 목록 단언에 X(`×`)를 첫 항목으로 추가하고
  마지막 항목을 "오늘은 다시 보지 않기"로 변경. 테스트 이름 "네 버튼" → "다섯 버튼",
  "오늘 하루 창 닫기" 테스트 이름도 새 문구로 변경.
- X 닫기 E2E 테스트를 새로 추가: X를 누르면 모달만 닫히고 `onboardHideUntil_v1`이
  저장되지 않으며, 새로고침하면 모달이 다시 보인다.
- `test/restart-guard.test.js`: CACHE_VERSION 단언 v110 → v111로 변경.
- `test/onboarding.test.js`: 주석의 옛 문구만 새 문구로 변경 (동작 테스트 변경 없음).

## 검증

- `npm test`: 34개 OK 라인, exit 0 (E2E는 로컬에서 실행하지 않음 — Chromium 미설치.
  CI에서 확인해야 함, 특히 새 X 닫기 E2E 테스트).
- `npm run lint`: 통과.
- `npm run check:cache`: 통과 (CACHE_VERSION=v111-onboard-easy, 기록 갱신).
- 패치: 깨끗한 56bbb14 클론에 적용 확인 (아래 README 참조).

## 변경 파일 (10개)

- index.html, css/app.css, js/app.js, js/onboarding.js, sw.js,
  test/onboarding.test.js, test/restart-guard.test.js, test/ui-smoke.spec.js,
  .shell-hash.json (check:cache 기록), CHANGELOG-첫사용자-쉬운수정.md (신규)
