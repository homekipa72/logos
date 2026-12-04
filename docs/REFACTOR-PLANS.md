# plans.js 리팩터링 완료 기록

이 문서는 `js/plans.js`를 도메인·저장·UI로 분리한 작업의 완료 기록입니다. 분리 전 파일은 약 951줄이었고, 도메인 계산·localStorage 영속화·DOM 렌더링이 한 파일에 섞여 있었습니다.

2026-12-01 기준으로 `js/plans.js`는 삭제되었습니다. 앱은 아래 세 모듈만 사용합니다.

## 현재 구조

| 파일 | 책임 | 금지 |
|---|---|---|
| `js/plans-domain.js` | 일정·진도·분량 계산, 순수 입력→출력 | `document`, `innerHTML`, `store` 직접 접근 |
| `js/plans-storage.js` | `savedPlans`, `planReadingState`, 완료 이력 직렬화 | 진도 공식, DOM |
| `js/plans-ui.js` | 카드·미리보기·버튼 HTML, `data-action` 연동 | 일정 공식 재구현 |

classic script 전역 공유를 유지하되, 호출 방향은 UI → 도메인 → 저장 한 방향으로 둡니다.

```text
reader.js / worker.js / stats.js
        │
        ▼
 plans-domain.js  ◄── plans-ui.js
        │
        ▼
 plans-storage.js ──► store (localStorage)
```

`index.html`은 `plans-domain.js`, `plans-storage.js`, `plans-ui.js`를 로드하며 `plans.js`를 로드하지 않습니다. `sw.js`, 테스트, 패키지 스크립트에도 `plans.js` 참조가 없습니다.

## 완료한 단계

### 1단계 — 경계 긋기

- [x] 도메인 계산을 `plans-domain.js`로 이동
- [x] 소스 경로를 참조하는 단위 테스트 경로 수정
- [x] `npm test`와 정적 스모크 통과

### 2단계 — 저장 계층 추출

- [x] 상태와 `persist*`, `recover*`, `archive*`, `setPlanChapterDone`을 `plans-storage.js`로 이동
- [x] `archiveIfComplete`를 판정과 커밋으로 분리
- [x] 상태 갱신 → persist → archive → UI 콜백 순서 명시

### 3단계 — UI 추출과 레거시 제거

- [x] 모든 `render*`와 폼·버튼 핸들러를 `plans-ui.js`로 이동
- [x] `index.html`이 `plans-ui.js`를 로드하도록 변경
- [x] 사용되지 않는 `js/plans.js` 삭제

## 회귀 체크

2026-12-01 기준으로 다음 항목을 확인했습니다.

- [x] 계획 저장·편집·삭제(최대 4개)
- [x] 오늘 분량·밀린 분량·건너뛰기·재배분
- [x] 장 완료 시 즉시 아카이브 및 새로고침 복원
- [x] 주일 제외·유연 일정
- [x] 백업 복원(계획·진도·완료 이력·구절 보관함)
- [x] `npm test`, `npm run lint`, `npm run test:e2e`, `npm run check:cache`

## 남은 선택 작업

아래는 필수가 아닌 개선 항목입니다.

- [ ] `planProgress(p, state)`, `buildSeqForPlan(p, books, chronoRanges)`처럼 상태를 인자로 받는 순수 시그니처로 정리
- [ ] DOM 없는 Node 진도·일정 테스트 확대
- [ ] 장기적으로 ES module과 명시적 import로 전환

## 비목표

- Supabase 스키마 변경
- UI 디자인 변경
- Worker 알고리즘 변경
