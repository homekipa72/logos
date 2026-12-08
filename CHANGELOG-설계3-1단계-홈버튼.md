# 설계 3-1단계 — 홈 상태별 대표 버튼 (v141)

기준: d9fd24e (v139)

## 변경 내용

홈 히어로 하단의 대표 버튼 하나가 계획 상태에 따라 다음 행동을 표시한다.
표시(문구·부가 정보)와 이동(클릭 목적지)은 `homeHeroState()`(js/plans-ui.js) 한곳의
판정을 공유한다. 새 전역 상태나 중복 진도 계산은 만들지 않았고, 이미 있는
`todayPortionPick()`·`todayItemsForPlan()`·`backlogForPlan()`만 재사용한다.

| 상태 | 대표 버튼 | 보조 버튼 | 클릭 목적지 |
|---|---|---|---|
| 계획 없음 | 오늘의 말씀 보기 | 순례 만들기 | 매일미사 / 순례 만들기 |
| 읽을 분량이 남음 | 말씀의 길 이어 읽기 | 숨김 | 오늘 분량 첫 장 |
| 오늘 분량 완료 + 밀린 분량 있음 | 남은 분량 이어 읽기 | 숨김 | 밀린 분량 첫 장 (`readBacklog`) |
| 오늘 읽을 분량이 모두 끝남 | 오늘의 말씀 보기 | 순례 지도 보기 | 매일미사 / 순례 지도 |

- "오늘의 순례" 블록: 오늘 분량이 남으면 계획 이름을 함께 보인다.
  오늘 분량이 없어도 밀린 분량이 있으면 "오늘 분량 완료 · 밀린 분량 N개"와
  밀린 분량 첫 장을 함께 보인다.
- "오늘 배정 없음 + 밀린 분량 있음"도 backlog 상태로 본다(완료와는 구분한다).
- 320px에서 계획 이름이 들어간 오늘의 순례 줄이 넘치지 않게
  `.home-today-row`에 `flex-wrap`을 넣었다.

## 설계도 정정 사항 (단계 0 보고서 반영)

- 단계 1의 변경 중심은 설계도가 적은 `js/home.js`가 아니라 `js/plans-ui.js`이다.
  결정·렌더링 로직(`todayPortionPick`, `renderHomeTodayCta`,
  `renderHomeHeroPlanBtn`, `goHomeHeroPlan`)이 모두 plans-ui.js에 있다.
- "오늘 완료 + 밀린 분량" 판정은 새로 추가했다. 기존 홈은 이 상태를 구분하지 않았다.

## 검증

- `npm run lint` 통과 (globals 1304, 경고 0)
- `npm run check:cache` 통과 (v141)
- `TZ=UTC npm test` 56/56 통과 (신규 test/design3-step1-home-button.test.js 포함)
- `CI=true` E2E 43/44 통과 — 실패 1개는 기존 로컬 문제
  (test/certificate-image.spec.js, headless 다운로드 파일명; Ubuntu CI에서는 통과)
- Playwright 눈 확인 320px·390px: 네 상태 모두 가로 넘침 0, 초점 표시(금색 2px
  outline) 확인, 하단 버튼 가림 없음. 320px 이어 읽기 상태에서 계획 이름이
  긴 경우 줄이 넘어가던 것을 flex-wrap으로 고쳤다.
