# 설계 2-5단계: 이번 주 말씀의 길 요약이 안 보이던 버그 수정 (v138)

## 버그
- 순례 지도 화면의 "이번 주 말씀의 길 요약" 카드에 "기록을 계산하는 중입니다."만 계속 보였다.
- 원인: `renderWeeklySummary()`(js/plans-ui.js)를 부르는 곳이 없었다. 유일한 호출자는
  그 함수 자신이 만드는 계획 선택 상자(`data-change="weeklyPlan"`)의 변경 핸들러라,
  닭과 달걀이라 절대 실행되지 않았다. 주 계산 로직 자체는 맞았다.

## 수정
- `js/stats.js`의 `stats()`(순례 지도 화면 진입 시 실행)에 `renderWeeklySummary()` 호출
  한 줄을 추가했다. `renderPlanItemProgress()` 뒤에 둔다.
- 계획 선택 상자는 그대로 둔다. 계획이 1개뿐이라 선택지는 1개지만, 나중에 계획이
  여러 개가 되면 다시 쓸 수 있다.
- `CACHE_VERSION`을 `v138-design2-5-weekly-summary`로 올렸다(js/stats.js가 바뀌므로).

## 테스트
- 신규 `test/design2-5-weekly-summary.test.js`:
  - `stats()`가 `renderWeeklySummary()`를 부르는지 단언한다(소스 검사).
  - 동작 검사: 계획을 심고 장 몇 개를 읽음으로 표시하면 요약 HTML에
    "이번 주 완료 3 / 5"와 진행 막대 60%, 계획 선택 상자, 다시 배분 버튼이 보인다.
  - 계획이 없으면 "저장된 말씀의 길이 없습니다."가 보인다.
  - `scripts/run-tests.js`의 TEST_FILES에 새 테스트를 연결했다.
- E2E(`test/ui-smoke.spec.js`): 계획이 없을 때와 있을 때 모두 순례 지도 화면에서
  "기록을 계산하는 중입니다."가 사라지는지 단언한다.

## 검증
- `npm run lint`, `npm run check:cache`, 전체 `npm test` 통과.
- `CI=true` 전체 E2E 통과 (certificate-image만 기존 로컬 실패).
