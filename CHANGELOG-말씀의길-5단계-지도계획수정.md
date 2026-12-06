# 말씀의 길 UI 변경 5단계 — 순례 지도·순례 계획 카드 수정 (v121)

기준 커밋: d17c6ee (v120, 4단계 보관함까지 푸시됨)
CACHE_VERSION: v121-malssumgil-step5-map-plan-fix

## 배경

사용자 지적 (2026-12-05): "패치 적용은 잘되었지만, 이 순례 지도는 너무 마음에 안들어.
그리고 순례의 길 계획 카드는 삭제가 안되고, 계속 자동 생성됨. 왜이렇지?"

## 1. 순례 지도 — 점이 세로 타원

### 원인

v119에서 `.pilgrim-dot`에 `aspect-ratio:1/1`과 `box-sizing:border-box`를 넣었는데도
점이 세로 타원(가로 32px·세로 40px)으로 보였다. 원인은 `css/app.css`의 전역 버튼
규칙이었다.

```css
main button:not(.alt):not(.chip){min-height:40px;padding:10px 14px;...}
```

이 규칙의 명시도는 (0,2,2)로, `.pilgrim-dot`(0,1,0)을 이긴다. 그래서
`min-height:40px`이 `height:20px`을 덮어쓰고, `padding:10px 14px`이 더해져
실제 크기가 32×40이 됐다. aspect-ratio는 높이·너비가 이미 정해진 뒤에는
타원을 원으로 되돌리지 못한다. v119의 aspect-ratio 추가는 이 버그에 대해
아무 효과가 없었다.

구버전 서비스 워커 캐시가 아니다. 배포된 `sw.js`의 `CACHE_VERSION`은 v120이었고,
현재 d17c6ee 코드로 Chromium 실측에서도 점이 32×40으로 나왔다.

### 고친 것

- `css/app.css`: 점 규칙을 `main .pilgrim-map button.pilgrim-dot`으로 바꿨다.
  같은 명시도(0,2,2)에 뒤에 두어 동점에서 이기고, `min-width:0;min-height:0;
  padding:0;`을 못 박아 진짜 원(20×20)으로 만든다. 전역 `main button` 규칙은
  그대로 둔다. 점은 HTML 버튼 그대로 둔다(SVG 원으로 바꾸지 않음).

## 2. 순례 지도 — 직선 행·직각 꺾임·긴 대각선

### 원인

- 직선 행: v119의 Catmull-Rom 곡선(`pilgrimMapPath`)은 실제로 적용돼 있었다.
  그러나 Catmull-Rom은 일직선 점들 사이에서는 직선이 되므로, 한 줄의 점들이
  모두 같은 y에 있으면 행 자체가 직선 점선으로 보인다.
- 긴 대각선: 뱀 방향을 줄 홀짝(`ri%2`)으로 정했다. 한 권짜리 줄(사도행전·
  요한 묵시록)은 방향을 바꾸지 않으므로, 복음서(LTR, 오른쪽 끝) 다음
  사도행전(오른쪽 끝)은 맞았지만, 그 다음 서간이 홀짝으로 LTR이 돼 왼쪽에서
  시작하면서 지도 전체를 가로지르는 긴 대각선이 생겼다. v119 주석의 "한 권짜리
  줄을 들어오는 쪽 끝에 두면 대각선이 안 생긴다"는 설명은 틀렸다. 다음 줄의
  방향이 홀짝으로 정해지기 때문이다.

### 고친 것

- `js/stats.js` `pilgrimMapPositions()`: 뱀 방향을 줄 홀짝이 아니라 앞 줄이
  끝난 쪽으로 잇는다. 방향은 여러 권짜리 줄이 끝난 뒤에만 바뀐다. 이제
  서간은 오른쪽에서 시작하고 요한 묵시록은 왼쪽 끝에 앉아, 모든 행 연결이
  짧은 수직 곡선이 된다.
- 줄마다 완만한 물결(진폭 6, 줄 양끝에서는 0)을 줘 행이 직선으로 보이지 않게
  했다. 줄 양끝에서 물결이 0이라 행과 행 사이는 짧은 곡선으로 이어진다.
- 설계도 5쪽의 목업은 굽이치는 곡선 하나에 점 몇 개만 그린 구성안이고, 실제
  지도는 73권을 여덟 줄로 펼쳐야 한다는 제약을 인정한다. 그래서 목업과 똑같이
  만들 수는 없다. 한 줄로 73권을 세우면 글자가 안 보이고, 줄을 나누면 행과 행
  사이의 연결이 남는다. 이 단계에서는 점·행·연결을 최대한 다듬는 데까지 했다.
  행 연결이 여전히 직각에 가까운 짧은 꺾임으로 보이는 점은 뱀 구조상 남는다.

### 바뀐 기하 (테스트로 고정)

- 요한 묵시록: x=332 → x=28 (서간 줄이 끝나는 왼쪽 끝). 금선은 `28 458`에서 끝난다.
- 서간 시작(로마서): x=332 (사도행전과 같은 오른쪽).
- 이웃한 점 사이 가로 이동 최대 32 (이전 긴 대각선 약 304).
- 점 y는 자기 줄 기준선 ±6 안.

## 3. 순례 계획 카드 — 삭제가 안 되고 계속 자동 생성

### 원인

구버전 단일 계획 이관(`js/plans-storage.js` 16–28행)이 매 로드마다 발동했다.
`savedPlans`가 비었고 `store.planType`·`store.start`가 있으면 새 id로 계획을
다시 만들었는데, 원인 키를 지우지 않았다. 그리고 `js/plans-ui.js` 저장(527행)이
저장할 때마다 `store.days·store.start·store.planType`을 다시 썼고,
`js/backup.js` 복원(210행)도 마찬가지였다.

삭제 버튼(`deleteSavedPlan`, plans-ui.js)은 `savedPlans`에서 계획을 지우고
저장하는 일을 제대로 했다. 그러나 다음 로드에 이관이 발동해 같은 계획을 새
id로 다시 만들었다. 그래서 "삭제가 안 된다"로 보였다.

처음 한 번의 온보딩/시작 흐름이 의도적으로 계획을 만드는 것은 아니다. 홈은
계획이 없으면 빈 상태를 보여주고, 계획은 "순례 만들기"에서 저장할 때만
생긴다. 이관은 구버전(v1 이전 단일 계획) 데이터를 한 번 옮기기 위한 것으로,
매 로드 발동하는 것이 의도된 동작이 아니다.

클라우드 동기화는 이 삭제를 되돌리지 않는다. `js/cloud-account.js`의 세 갈래
병합(`mergeThreeWay`)은 로컬이 MISSING이면 MISSING을 돌려줘 로컬 삭제를
이긴다. 다만 삭제가 아직 동기화되기 전에 다른 기기에서 온 오래된 클라우드
값이 덮어쓸 수는 있다. 그 경우는 동기화가 한 번 돌면 정리된다.

### 고친 것

- `js/plans-storage.js`: 이관 원인 키(`planType`·`start`)를 매 로드마다 치운다.
  이관 조건은 `savedPlans`가 비었을 때만 보므로, 이관을 안 한 로드(계획이 남아
  있을 때)에 키가 남아 있으면 마지막 계획을 삭제한 뒤 다시 들어올 때 이관이
  다시 발동한다. 그래서 이관 여부와 상관없이 매 로드 치운다.
  `planType` 폼 기본값은 이 시점에 이미 in-memory 변수에 읽혀 있고,
  `reader.js`의 `days`·`start` 폴백은 365일·오늘이다.
- `js/plans-ui.js` `savePlan()`: 낡은 단일 계획 키(`days`·`start`·`planType`)를
  저장하지 않는다. 계획 자체는 `savedPlans`에 있다.
- `js/backup.js` 복원: 낡은 단일 계획 키를 복원 시 저장하지 않는다.
  in-memory 값은 그대로 둔다.
- 저장 키 변경 없음. `data.js` 건드리지 않음. `deleteSavedPlan` 자체는
  건드리지 않았다(이미 제대로 지우고 있었다).

## 변경 파일

- `css/app.css` — 점 규칙 선택자·min/padding 고정
- `js/stats.js` — 뱀 방향 이어가기·줄 물결
- `js/plans-storage.js` — 이관 원인 키 매 로드 제거
- `js/plans-ui.js` — 저장 시 낡은 키 다시 쓰지 않음
- `js/backup.js` — 복원 시 낡은 키 다시 쓰지 않음
- `sw.js` — CACHE_VERSION v121-malssumgil-step5-map-plan-fix
- `package.json` — 신규 테스트를 npm test 체인에 연결
- `test/malssumgil-step5-map-plan-fix.test.js` — 신규 (점 CSS·뱀+물결 기하·계획 삭제 지속 동작 테스트)
- `test/malssumgil-step3-map.test.js` — y 단조 증가 단언을 줄 밴드 단언으로, CACHE_VERSION v121
- `test/malssumgil-step3b-map-polish.test.js` — 점 규칙 단언 강화, 요한 묵시록 x=28·서간 시작 x=332·이웃 가로 이동 ≤32, y 밴드 단언, CACHE_VERSION v121
- `test/malssumgil-step2b-home-button.test.js` — CACHE_VERSION v121
- `test/malssumgil-step4-vaults.test.js` — CACHE_VERSION v121

## 검증

- 작업 클론과 깨끗한 d17c6ee 클론 양쪽에서 `npm run lint`, `npm run check:cache`,
  관련 테스트(신규 5단계·3단계·3b·4단계·계획 테스트)가 통과해야 한다.
- `npm test` 전체는 `test/certificate-assets.test.js`의 한글 NFD/NFC 기존 문제로
  Mac에서 실패할 수 있다. 그 파일만 실패하는지 확인하고, CI에서 확인한다.
- E2E는 로컬에서 실행하지 않는다(Chromium 미설치). CI에서 확인한다.
- Chromium 실측으로 점 20×20을 다시 확인한다(작업 클론 렌더 기준).

## 다음 단계

- CI Actions green 확인 (전체 npm test + E2E).
- Vercel 재배포 확인 (`/certificates/index.json` 200).
- 모듈화 3차(계정·동기화 분리) 또는 4차(CSS 분리). 두 작업은 같은 기준·같은
  CACHE_VERSION 변경이라 함께 못 한다. 하나씩.
