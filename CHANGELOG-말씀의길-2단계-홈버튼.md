# 말씀의 길 UI 변경 2단계b — 홈 버튼 단일화 (v117)

기준: main `a6a3f5c` (v116, 말씀의 길 UI 2단계: 읽기 확정) · CACHE_VERSION `v117-malssumgil-step2b-home-button`

## 바꾼 것

### 홈 히어로 하단 버튼 하나 (index.html, css/app.css, js/plans-ui.js, js/home.js, js/app.js)
- 홈 히어로 하단의 버튼 자리를 하나로 통일했다. 큰 금색 `오늘의 말씀 보기` 버튼은
  알약형 버튼과 같은 매일미사 화면으로 가는 중복이라 없앤다. `오늘의 말씀 보기` 버튼은
  알약형 하나만 남기고, 오늘의 말씀 보기 화면은 건드리지 않았다.
- 남은 버튼 하나(`#homeHeroPlanBtn`, 큰 금색, `data-action="homeHeroPlan"`)는 계획이
  없으면 `순례 만들기`, 계획이 있으면 `순례의 길 걷기`로 문구가 바뀐다. 만들기는 처음
  한 번만 보이고, 그다음부터는 바로 오늘 분량으로 이어지므로 홈이 항상 다음 할 일을
  보여준다.
- 문구는 `renderHomeHeroPlanBtn()`이 바꾸고 `dashboard()`가 부르므로, 계획을 만들거나
  삭제하면 문구가 바로 바뀐다. 계획이 삭제되면 다시 `순례 만들기`로 돌아간다.
- 쓰지 않게 된 `.home-plan-create-btn` CSS 규칙도 지웠다.

### 걷기는 오늘의 순례 분량과 같은 곳으로 (js/plans-ui.js)
- `오늘의 순례` 블록과 걷기 버튼이 같은 분량을 가리키도록, 분량 고르는 기준을
  `todayPortionPick()` 한곳에 모았다. 활성 계획을 먼저 보고, 활성 계획에 아직 안 읽은
  오늘 분량이 없으면 다른 진행 중 계획을 본다. `renderHomeTodayCta()`도 이 함수를 쓴다.
  완료된 계획은 `archiveIfComplete`가 `savedPlans`에서 빼므로 활성으로 잡히지 않는다.
- `openPlanReading`에 `todayPortion` 모드를 더했다. 아직 안 읽은 오늘 배정의 첫 분량으로
  간다. 밀린 분량부터 가는 기존 `today` 모드와 다르다.
- 이미 있던 `openTodayPortion()`은 아무 버튼에도 연결돼 있지 않은 채 `today` 모드를 쓰고
  있었다. 이제 `todayPortionPick()`으로 고른 계획·분량으로 가게 고쳤다.
- 활성 판정은 기존 `getActivePlan()`을 그대로 쓴다. 새 판정 로직은 만들지 않았다.

### 경계 경우
- 활성 계획은 있는데 오늘 분량이 없는 경우(오늘 분량을 이미 다 읽은 날, 오늘 배정 없음,
  주일 제외 계획의 일요일 등): `openTodayPortion()`이 `resumeLastRead()`로 이어읽기에
  들어간다. `openPlanReading`의 `todayPortion` 모드도 같은 순서로 떨어진다
  (마지막 읽은 곳 → 시작 분량). 이 순서는 `test/malssumgil-step2b-home-button.test.js`의
  동작 테스트로 고정했다.
- 기간이 지난 미완료 계획은 `savedPlans`에 남아 있어 버튼은 `순례의 길 걷기`로 보인다.
  오늘 분량(마지막 날 범위)이 남아 있으면 그 분량으로, 다 읽었으면 이어읽기로 간다.
- 계획이 여러 개면 활성 계획의 오늘 분량이 우선이고, 없으면 다른 계획의 오늘 분량으로 간다.

## 바꾸지 않은 것
- 3단계(순례 지도)는 건드리지 않았다. 알약형 `오늘의 말씀 보기` 버튼과 오늘의 말씀 보기
  전용 화면, 글꼴 바, 통독 현황, 증표·인증서, 저장 키, `data.js`는 그대로다.
- `home.js`는 오늘의 말씀 보기를 만지지 않는다(2단계 테스트 계약 유지).

## 검증
- `npm test` 통과 (신규 `test/malssumgil-step2b-home-button.test.js` 포함, 전체 36개)
- `npm run lint` 통과
- `npm run check:cache` 통과 (CACHE_VERSION v117, 기록 갱신)
- E2E(`test/ui-smoke.spec.js` 홈 버튼 테스트)는 로컬에서 돌리지 않았다. CI(GitHub Actions)에서 확인한다.
  특히 계획이 없을 때 히어로 버튼이 `순례 만들기`로 보이고 눌러서 계획 화면으로 가는지 봐야 한다.
