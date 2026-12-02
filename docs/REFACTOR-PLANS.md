# plans.js 리팩터링 계획 — 도메인 / UI·저장 분리

현재 `js/plans.js`(~951줄)는 **통독 도메인 계산**, **localStorage 영속화**, **DOM 렌더링**이 한 파일에 섞여 있습니다.
기능 결함은 아니나, 변경 비용·회귀 위험을 줄이려면 아래 순서로 책임을 나누는 것을 권장합니다.

## 목표

| 레이어 | 책임 | 금지 |
|--------|------|------|
| **도메인** | 일정·진도·분량 계산, 순수 입력→출력 | `document`, `$`, `innerHTML`, `store` 직접 접근 |
| **저장** | `savedPlans` / `planReadingState` / 완료 이력 직렬화 | 진도 공식, DOM |
| **UI** | 카드·미리보기·버튼 HTML, `data-action` 연동 | 일정 공식 재구현 |

classic script 전역 공유를 당분간 유지하되, **호출 방향은 UI → 도메인 → 저장** 한 방향으로만 둡니다.

## 제안 모듈 구조

```
js/plans-domain.js   # 순수 계산
js/plans-storage.js  # persist / load / migrate / archive
js/plans-ui.js       # render* / 폼·버튼 핸들러
```

`app.js` / `reader.js` / `worker.js`는 도메인 API만 호출하고, UI 함수는 `data-action`과 화면 진입점에서만 호출합니다.

## 함수 분류 (현 plans.js 기준)

### A. 도메인 (순수에 가깝게)

- `buildSeqForPlan`, `rebuildPlanSeq` (전역 `planSeq` 갱신은 어댑터로)
- `planProgress`, `planOtNtProgress`, `planChapterDone`, `planVerseMarks`, `planState` (상태는 인자로)
- `dayIndexForPlan`, `chapterRangeForDay`, `todayItemsForPlan`, `rawPlanReadingDay`
- `countNonSundays`, `countReadingDaysElapsed`, `flexibleScheduleState`, `adjustFlexiblePlan`
- `backlogForPlan`, `followItemsForPlan`, `rawDayIndex`, `ymdLocal`
- `totalChapters`, `flatChapter`, `dailyRange`, `effectiveDays`
- `planPaceMode`, `planTypeLabel` (표시 문자열은 UI로 옮겨도 됨)

**핵심:** `planProgress(p)`가 전역 `planReadingState`를 읽지 않고
`planProgress(p, readingState)`처럼 상태를 인자로 받게 바꾸면 테스트가 쉬워집니다.

### B. 저장

- `persistPlans`, `persistCompletedPlans`, `persistLastRead`, `savePlanReadingState`
- `persistCumulativeReading`, `recordCumulative`, `backfillCumulative`
- `persistVerseShelf` (구절 보관함은 shelf 모듈로 옮겨도 됨)
- `archiveIfComplete`, `recoverCompletedPlans`, `archivePlan`
- 구버전 단일 계획 → `savedPlans[]` 마이그레이션

### C. UI

- `renderSavedPlans`, `renderHomePlans`, `renderHomeTodayCta`, `renderCompletedPlans`
- `renderRangePreview`, `renderPlanCardPreview`, `renderPeriodChecks`, `renderBookChecks`
- `renderPlanItemProgress`, `renderWeeklySummary`, `catchUpHtml`
- `editSavedPlan`, `cancelPlanEdit`, `deleteSavedPlan`, `savePlan`
- `openPlanReading`, `openTodayPortion`, `completePlanToday`, `completeToday`
- `onPlanTypeChange`, `onDaysChange`, `onAutoModeChange`, `toggleSundaySkip`, `autoPlanPreset`, `setPlanDaysUI`
- `preview`, `readBacklog`, `skipBacklog`, `unskipPlan`, `setCatchUp`, `rebalanceRemainingPlan`

## 단계별 이행 순서

### 1단계 — 경계만 긋기 (동작 동일, 위험 낮음) ✅

1. A군을 `plans-domain.js`로 이동 (전역 상태 읽기는 유지).
2. 소스 경로를 참조하는 단위 테스트 경로 수정.
3. `npm test` + 스모크 통과.

### 2단계 — 저장 계층 추출 ✅

1. `plans-storage.js`에 상태 + persist* / recover* / archive* / setPlanChapterDone 이동.
2. `archiveIfComplete`를 판정(도메인)과 커밋(저장)으로 분리.
3. `setPlanChapterDone` 순서를 「상태 갱신 → persist → archive → UI 콜백」으로 명시.

### 3단계 — UI 추출 ✅

1. 모든 `render*` / 폼 핸들러를 `plans-ui.js`로 이동.
2. `plans.js`는 호환 주석 엔트리만 유지 (HTML은 `plans-ui.js` 로드).

### 4단계 — 순수화·테스트 (선택)

1. `planProgress(p, state)`, `buildSeqForPlan(p, books, chronoRanges)` 시그니처.
2. DOM 없는 Node 진도·일정 테스트 확대.
3. 장기적으로 ES module + 명시적 import.

## 의존 관계 (목표)

```
reader.js / worker.js / stats.js
        │
        ▼
 plans-domain.js  ◄── plans-ui.js
        │
        ▼
 plans-storage.js ──► store (localStorage)
```

## 회귀 체크리스트

- [ ] 계획 저장·편집·삭제 (최대 4개)
- [ ] 오늘 분량 / 밀린 분량 / 건너뛰기
- [ ] 장 완료 시 즉시 아카이브 + 새로고침 복원
- [ ] 주일 제외·유연 일정
- [ ] 백업 복원 (계획·진도·완료 이력)
- [ ] `npm test` / `npm run test:e2e` / 캐시 버전

## 비목표

- Supabase 스키마 변경, UI 디자인 변경, Worker 알고리즘 변경
