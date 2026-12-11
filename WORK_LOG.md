# WORK_LOG — Logos.md 설계 적용 (v139 → v140)

기준 설계서: `~/workspace/user/files/Logos.md` (기준 v139, 커밋 `d9fd24e`,
`CACHE_VERSION=v139-design2-all-remaining`)
작업 위치: `~/workspace/logos-repo`
규칙: 원격 커밋/푸시 금지(로컬 작업만). 성경 본문·인용을 새로 작성/변경하지 않음.
변경 범위: `index.html`, `js/home.js`, `js/navigation.js`, `js/stats.js`, `sw.js` 및
검증 테스트. 그 외 파일은 의존성 확인 후 최소 변경만 한다.

## Step 0 — 기준선 (2026-12-07)

- `git log -1`: `d9fd24e 설계 2번 나머지 항목(1·2·3·4·6·7) 한꺼번에 적용 (v139)`
- `git status`: 깨끗함(작업 트리 변경 없음). `sw.js`의
  `CACHE_VERSION='v139-design2-all-remaining'` 확인.
- `npm test` 기준 결과: **55/55개 통과** (로그: `/tmp/baseline-npm-test.log`).
  Node v24.22.1, Linux, TZ 미지정(UTC). 이 환경에서는 Mac 로그의 두 실패가
  재현되지 않는다(아래 원인 확인 참조).
- `npm run lint` / `npm run test:e2e` 기준: 작업 시작 시 `node_modules`가 없어
  실행 불가였음. `npm ci`로 devDependencies 설치 후 각 단계 게이트에서 실행한다.

### 현재 동작 추적

- 홈 다음 분량 결정: `js/plans-ui.js`의 `todayPortionPick()`이 한곳에서 고른다
  (활성 계획 → 다른 진행 중 계획 순, 아직 안 읽은 오늘 배정만 본다).
  `renderHomeTodayCta()`와 `openTodayPortion()`/`openPlanReading(mode='todayPortion')`이
  같은 기준을 쓴다. 단, 히어로 버튼 문구는 `renderHomeHeroPlanBtn()`이
  계획 유무만 보고 '말씀의 길 걷기'/'순례 만들기'로 정하고, 이동은
  `goHomeHeroPlan()` → `openTodayPortion()`이다. 밀린 분량·오늘 완료 상태는
  버튼 문구에 반영되지 않는다(이번 작업의 Step 1 대상).
- 다음 읽기 분량 계산: `js/plans-domain.js`의 `todayItemsForPlan(p)`(오늘 배정),
  `backlogForPlan(p)`(밀린 분량), `planProgress(p)`(진도). `js/home.js`의
  `startItemsForPlan(p)`는 읽기 시작 순서(기본 밀린 분량부터)를 정한다.
- Chart.js: 로컬 벤더 파일 `/js/vendor/chart.umd.min.js`. `index.html:34`에서
  `<script src="/js/vendor/chart.umd.min.js" defer>`로 초기 로드한다.
  CDN이 아니고 `integrity`/`crossorigin`도 없다. `sw.js`는 설치 시
  `cache.put(CHART_URL, fetch(no-cors))`로 선요청하고, fetch 핸들러는
  동일 출처 정적 파일을 캐시 우선+백그라운드 갱신으로 제공한다.
  `js/stats.js`의 `stats()`는 `updateCharts()`를 먼저 부르고 숫자 요약을
  나중에 그린다. `updateCharts()`/`applyChartData()`는 `Chart`가 없으면
  조용히 반환한다.
- 읽기 진입 구분: 현재 구분이 없다. `view('read')`는 항상 계획 카드
  (`#readPlanBar`)와 책·장 선택 카드(`#readSelectCard`)를 보여주고 본문을
  아래에 둔다. 진입 경로:
  - 홈 이어 읽기: `openPlanReading(planId, 'today'|'todayPortion'|'last')`
    (`js/plans-ui.js`) → `view('read', planId)` 후 특정 책·장 선택.
  - 순례 지도: `openPilgrimBook(bi)` (`js/stats.js`) → `view('read', planId?)`
    후 특정 책·장 선택.
  - 직접 장 탐색: 계획 화면의 "말씀의 길 걷기" 버튼 등
    `data-action="view" data-arg="read"` → `view('read')` (planId 없음).
  - 구절 묵상 선택: `chooseVerseForNote()`/`chooseVerseForVerseMeditation()`
    (`js/verse-note.js`) → `view('read')` (planId 없음).
  - 특정 장 딥링크: `data-action="openReading"` (`js/app.js`) →
    `openReading(bi, ch[, planId])` (`js/reader.js`) → `view('read', planId||'')`.

### 알려진 두 실패 — 원인 확인 (기능과 분리, 코드 수정 없음)

두 테스트 모두 이 환경(Linux/UTC)에서는 통과한다. 원인은 환경 차이로 확인했다.

1. `certificate-assets.test.js` — 한글 파일명 비교 실패 (Mac)
   - 테스트가 `fs.readdirSync('certificates/…')`로 읽은 파일명과 JS 소스의
     NFC 문자열(`certificateImageKey()` 반환값)을 정렬 후 JSON 문자열로 비교한다.
   - macOS APFS는 `readdir` 결과를 NFD로 정규화해 반환하고, Linux(ext4)는
     커밋된 바이트(NFC)를 그대로 반환한다. 코드 어디에도 `.normalize()`가
     없어 Mac에서만 비교가 어긋난다.
   - 대응 방향(별도 이슈): 테스트나 `certificateImageKey()` 쪽에서 양쪽을
     `.normalize('NFC')`로 맞춘다. 이번 기능 작업에서는 건드리지 않는다.
2. `malssumgil-step10-plan-fixes.test.js` — 279일 vs 280일 (Mac)
   - `planComputedReadingDays()` (`js/plans-ui.js:376`)가 로컬 자정
     `new Date('YYYY-MM-DDT00:00:00')` 두 개를 빼고
     `Math.floor(diff/86400000)+1`로 양끝 포함 일수를 센다.
   - 재현: `TZ=America/Los_Angeles node`에서 2026-12-06 → 2027-09-11은
     2027-03-14 서머타임 전환(1시간 전진)을 지나므로 ms 차이가
     279일 − 1시간이 되고 `floor`는 278, +1 = **279일**이 된다.
     UTC에서는 정확히 279일이라 +1 = **280일**로 통과한다.
   - 대응 방향(별도 이슈): UTC 기준 날짜 차이로 바꾸거나 `Math.floor`를
     `Math.round`로 바꾼다. 이번 기능 작업에서는 건드리지 않는다.

### Step 1 설계 조정 — 기록 (의도적 변경, 확인 필요)

설계서 표는 "계획 없음 → 대표 버튼 '오늘의 말씀 보기', 순례 만들기는 보조"로
적혀 있다. 그런데 현재 홈에는 이미 날짜 바로 아래에 "오늘의 말씀 보기"
알약 버튼이 있고, v139의 2b 단계가 "큰 금색 '오늘의 말씀 보기' 버튼은
알약형과 중복이라 없애고" 남은 버튼 하나를 계획 유무로 '순례 만들기'/
'말씀의 길 걷기'로 정한 결정이 `test/malssumgil-step1-home.test.js`,
`test/malssumgil-step2b-home-button.test.js`, `test/ui-smoke.spec.js`에
고정돼 있다. 표를 글자 그대로 적용해 히어로를 "오늘의 말씀 보기"로
바꾸면서 알약을 그대로 두면 같은 문구 버튼이 두 개가 된다(2b가 없앤
바로 그 중복이다).
- 결정: 히어로 버튼을 네 상태 모두의 **대표 버튼**으로 하고, 알약 버튼을
  **보조 행동 슬롯**으로 쓴다. 보조 슬롯의 문구·이동은 상태에 따라 바뀐다.
  - 계획 없음: 대표 "오늘의 말씀 보기"(→매일미사), 보조 "순례 만들기"(→계획).
  - 읽을 분량 남음: 대표 "말씀의 길 이어 읽기"(→표시된 첫 장), 보조는 기본
    "오늘의 말씀 보기"(→매일미사).
  - 오늘 완료+밀린 분량: 대표 "남은 분량 이어 읽기"(→밀린 첫 분량), 보조는
    기본 "오늘의 말씀 보기".
  - 오늘 모두 완료: 대표 "오늘의 말씀 보기"(→매일미사), 보조
    "순례 지도 보기"(→순례 지도/통계).
  - 어느 상태에서든 "오늘의 말씀 보기"와 "순례 만들기"는 각각 최대 한 개만
    보인다. 정적 HTML(기본 문구)은 바꾸지 않으므로 정적 단언은 그대로
    통과하고, 런타임 동작을 고정한 `step2b` 테스트와 e2e 홈 테스트만
    새 동작에 맞게 고친다.
- 이 결정이 마음에 들지 않으면 알약 유지 방식을 바꿀 수 있다. 별도 승인 없이
  원격에 커밋/푸시하지 않는다.

## Step 1 — 홈 상태별 대표 행동

- 구현: `js/home.js`에 `homeNextAction()`(단일 계산 — `todayPortionPick()` /
  `todayItemsForPlan()` / `backlogForPlan()` 재사용, 진도 재계산 없음)과
  `applyHomeHeroAction()`(표시·이동을 같은 계산 결과로 적용, 목적지는 버튼
  dataset에 저장)을 추가. `index.html`에 부가 정보 자리 `#homeHeroSub`와
  보조 슬롯 `#homeSecondaryBtn`(기존 알약에 id 부여)을 추가.
  `js/plans-ui.js`의 `renderHomeHeroPlanBtn()`은 위임만 하고,
  `goHomeHeroPlan()`은 dataset 목적지를 따라간다(없으면 기존 동작으로 폴백).
- 상태: 계획 없음→대표 "오늘의 말씀 보기"(매일미사)+보조 "순례 만들기",
  오늘 분량 남음→"말씀의 길 이어 읽기"(계획 이름+실제 첫 장 표시),
  오늘 완료+밀린 분량→"남은 분량 이어 읽기"(밀린 첫 분량),
  오늘 모두 완료→"오늘의 말씀 보기"+보조 "순례 지도 보기".
  오늘 배정 없음+밀린 분량인 경우에도 "남은 분량 이어 읽기"이나
  "오늘 분량 완료"라고는 하지 않는다.
- 테스트: `test/logos-home-stats-read.test.js` 신설(4상태 단위 테스트,
  표시 첫 장 = 클릭 후 열린 장 검증, 단일 계산 공유 단언).
  의도적 변경으로 고친 테스트: `test/malssumgil-step2b-home-button.test.js`
  (문구 전환·동작 테스트를 새 동작에 맞게 수정).
- `CACHE_VERSION`을 `v140-logos-home-stats-read`로 올림(SHELL 파일 변경 때문).
  버전 숫자 패턴이 v120–v139까지만 허용하던 테스트 3개
  (`restart-guard`, `pilgrim-create`, `malssumgil-step2-reading`)의 패턴을
  `1[234]\d`(v120–v149)로 넓혔다.
- 게이트: `npm test` 56/56 통과, `npm run lint` 통과,
  `npm run check:cache` 통과(기록 갱신). e2e는 브라우저 미설치로 미실행
  (아래 Step 3 게이트 참조).

## Step 2 — Chart.js 지연 로딩

- 구현: `index.html:34`의 `<script src="/js/vendor/chart.umd.min.js" defer>` 제거.
  `sw.js` 설치 시 Chart.js 선요청(`cache.put(CHART_URL, fetch(no-cors))`) 제거.
  `js/stats.js`에 단일 로더 `loadChartJs()`(진행 중 Promise 재사용, 실패 시
  Promise 비워 재시도, 기존 로컬 벤더 파일 그대로 사용, 새 CDN 없음)와
  오류·재시도 UI(`#chartLoadError`/`#chartRetryBtn`), 숫자 요약 우선 렌더링
  (`renderStatsNumbers()`를 `stats()`에서 분리해 차트보다 먼저 그림)을 추가.
  오프라인이면 차트 요청을 하지 않고 안내만 띄운다. 이미 받아 둔 차트는
  기존 동일 출처 캐시 우선 정책으로 계속 제공된다.
- `CACHE_VERSION`을 `v141-logos-home-stats-read`로 올리고 20개 테스트 핀을 갱신.
- 게이트: `npm test` 56/56 통과, `npm run lint` 통과,
  `npm run check:cache` 통과(기록 갱신). e2e 미실행(아래 참조).
- e2e 환경: `npx playwright install chromium`은 정책상 차단됨(403).
  대신 샌드박스 Chromium(`/opt/hatch/bin/hatch-chromium-sandbox`)을
  `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`로 지정하면
  `playwright.config.js`가 그대로 실행한다. Step 3 게이트에서 시도한다.

## Step 3 — 이어 읽기 본문 우선

- 구현: `js/navigation.js`에 `view(id, planId, entry)` +
  `readEntryMode(planId, entry)`(명시 값 우선, 없으면 planId 있음→'continue',
  없음→'direct') + `applyReadEntry(entry)`(읽기 화면의 `#readPlanBar`,
  `#readSelectCard`, `#btnChangeBook` 표시 전환)를 추가. `index.html`에
  읽기 헤더 액션 `#btnChangeBook`("책·장 변경", 기본 숨김)을 추가.
  `js/reader.js` `openReading(bi, ch, planId, entry)`는 기본값 'continue'.
  `js/stats.js`의 `openPilgrimBook`은 'continue'를 명시 전달.
  새 URL 체계나 전역 플래그 없음. 이전·다음 장, 읽음, 구절 선택
  복사·공유·책갈피·묵상은 기존 경로 그대로 보존.
- 회귀 수정: `malssumgil-step2-reading.test.js`가 `navigation.js`에
  '순례 지도' 문자열이 없어야 한다고 단언하는데, 주석에 그 문자열을 써서
  실패 → 주석을 '지도에서 책 열기'로 고침(기능 변경 없음).
- `CACHE_VERSION`을 `v142-logos-home-stats-read`로 올리고 20개 테스트 핀 갱신.
  이후 `check:cache`가 실패했는데, 원인: v142 해시 기록(22:34:00) 이후에
  위 주석 수정(`js/navigation.js`, 22:34:16)이 들어가 SHELL 해시가 달라짐.
  규칙대로 `CACHE_VERSION`을 `v143-logos-home-stats-read`로 올리고
  20개 테스트 핀을 갱신한 뒤 `check:cache` 통과(기록 갱신).
- 게이트: `npm test` 56/56 통과, `npm run lint` 통과,
  `npm run check:cache` 통과(v143, 변경 없음).
- 테스트: `test/logos-home-stats-read.test.js`에 Step 3 단위 테스트 추가
  (진입 모드 표, `applyReadEntry` 가시성 행렬, 소스 단언, 이전·다음·읽음
  버튼 등 정적 구조 보존). `test/ui-smoke.spec.js`에 e2e 테스트 추가
  (Step 1 홈 문구·이동, Step 2 차트 요청 횟수·오프라인,
  Step 3 이어 읽기/직접 탐색) — 아래 이유로 미실행.

### e2e 미실행 사유 (실제 브라우저 검증 필요)

- `npx playwright install chromium`은 다운로드가 정책상 차단됨(403).
- 샌드박스 Chromium(`/opt/hatch/bin/hatch-chromium-sandbox`,
  bubblewrap `--unshare-net` + SOCKS5 프록시)은 로컬 개발 서버에 닿지 못함:
  `localhost:3000` → `ERR_CONNECTION_REFUSED`,
  VM IP `198.19.0.2:3000` → `ERR_INTERNET_DISCONNECTED`.
- 순수 Chrome(`/opt/meta-chromium/chrome`)은 webgl 허용 도메인 플래그로
  실행되나 `localhost`/`127.0.0.1`에 `ERR_BLOCKED_BY_LOCAL_NETWORK_ACCESS_CHECKS`.
  프록시 해제·LocalNetworkAccessChecks 관련 플래그 여러 조합으로도 해결 안 됨.
- 개발 서버(`PORT=3000 node server.js`) 자체는 정상 동작했고
  `curl http://localhost:3000/health` → 200 확인.

### jsdom DOM 검증 (e2e 대체, 26/26 통과)

- Playwright 대신 임시 스크립트 `dom-check-tmp.js`(사용 후 삭제)로 실제
  서버에서 받은 HTML+스크립트를 jsdom 31에서 실행해 DOM 동작 확인.
  `jsdom`과 `@napi-rs/canvas`는 `npm install --no-save`로만 설치해
  `package.json`은 untouched, `node_modules/`는 gitignore 대상.
- 결과(26개 전부 통과, 종료 코드 0):
  A. 계획 없음 홈: 대표 "오늘의 말씀 보기", 보조 "순례 만들기", 부가 정보
  표시, 초기 `Chart` 미정의, chart 스크립트 태그 없음, chart 요청 0회.
  B. 통계 첫 진입: 숫자 요약(`sDone`) 표시, `Chart` 정의됨, chart 요청 1회,
  재진입 추가 요청 없음(총 1회 유지).
  C. 계획 있음(유다서 1일 계획): 대표 "말씀의 길 이어 읽기",
  부가 정보 "유다 서간 1장부터 이어 읽습니다", 클릭 시 읽기 화면 표시 +
  계획 카드·책·장 선택 숨김 + "책·장 변경" 보임 + 본문 영역 보임,
  "책·장 변경" 클릭 시 선택 UI 복귀.
  D. 직접 탐색: 계획 화면 "말씀의 길 걷기" → 읽기 화면에서 계획 카드·
  책·장 선택이 처음부터 보임, "책·장 변경" 숨김.
- jsdom 한계(앱 결함 아님, 기록용): jsdom에는 캔버스·Worker가 없어
  Chart.js 렌더링이 `Canvas is already in use` 등의 예외를 던진다.
  검증 스크립트는 이를 unhandledRejection으로 기록만 하고 계속 진행했으며,
  숫자 요약·Chart 정의·요청 횟수·가시성 단언에는 영향을 주지 않았다.
  실제 차트 픽셀 렌더링은 실제 브라우저에서만 확인 가능하다.
  검증 중 검사 스크립트 자체의 기대 문자열 오류 1건 수정
  ('유다서' → 앱 표기 '유다 서간 1장'; 앱 동작은 올바름).

### 아직 확인 못한 것

- 실제 브라우저 e2e(`test/ui-smoke.spec.js`, `npm run test:e2e`) 전체.
- 320px 수평 넘침, 큰 글자, 키보드 초점, 모바일 하단 버튼 가림.
- 빈 캐시 홈 Chart.js 요청 횟수·매일미사 진입 후 본문 표시 시간의
  실제 브라우저 측정(72kB는 참고 수치).
- Mac 전용 실패 2건은 Step 0에서 확인한 대로 별도 이슈로 남음
  (certificate-assets NFC/NFD 파일명 비교, malssumgil-step10 279일 vs 280일
  DST 문제 — 코드 수정 없음).

## v144 — DST 달력 일수 패치 적용 (2026-12-07, 사용자 승인: 전체 패치 6곳)

- 패치: `~/workspace/logos-feasibility/dst-fix-v144.patch`를 `git apply`로 로컬 적용. `git apply --check` 통과 후 적용.
- 내용: `Date.UTC` 기준 `calendarDaysInclusive(a,b)` 헬퍼를 `js/plans-ui.js`와 `js/plans-domain.js`에 각각 추가, 6곳 교체 — plans-ui `:241 syncPeriodFromAuto()`, `:406 planComputedReadingDays()`, plans-domain `:45 elapsedCalendarDays`(미사용 코드, 일관성용), `:104 rawPlanReadingDay()`, `:181 dailyRange()`, `:197 rawDayIndex()`. `CACHE_VERSION` v143-logos-home-stats-read → v144-dst-calendar-days. 신규 테스트 `test/dst-calendar-days.test.js` 추가, `scripts/run-tests.js` 등록, 테스트 핀 19개 갱신.
- 검증 (실제 저장소에서 직접 재확인): TZ=UTC `npm test` 57/57 통과, TZ=America/Los_Angeles `npm test` 57/57 통과 (적용 전 PST 55/56, step10 279일 vs 280일 실패), `npm run lint` 통과, `npm run check:cache` 통과 (`CACHE_VERSION=v144-dst-calendar-days (변경 없음)`).
- 커밋/푸시 없음. 로컬 미커밋 상태 유지.
- 남은 것: 실제 브라우저 e2e, 320px/큰 글자, 인증서 NFC/NFD Mac 이슈는 여전히 별도.

## 커밋 전 확인 (2026-12-07, e2e 시도 + 원격 확인) — 커밋 보류

- 사용자 지시: GitHub 파일 확인 후 e2e 이상 없으면 커밋. 결과: **커밋하지 않음.** 이유 2가지.
- e2e: `npm run test:e2e` 45개 전부 실패, 앱 결함이 아니라 환경 문제. (1) Playwright Chromium 바이너리 없음, `npx playwright install`은 정책상 403으로 다운로드 차단. (2) 시스템 Chrome(`/opt/meta-chromium/chrome`)은 "Hatch WebGL domain policy is required"로 종료 코드 13. (3) 샌드박스 Chromium(`/opt/hatch/bin/hatch-chromium-sandbox`)은 실행되지만 `localhost:3000`/`127.0.0.1:3000` 모두 `ERR_CONNECTION_REFUSED` — 샌드박스에서 루프백에 닿지 않음. 개발 서버 자체는 `curl /health` 200으로 정상 동작 확인. 따라서 이 환경에서는 e2e 통과를 확인할 수 없어 커밋 조건이 충족되지 않음. e2e는 Mac 실브라우저에서 필요.
- 원격 발산: `git fetch` 후 원격 `origin/main`은 `8b830a8`로, 로컬 기준 `d9fd24e`보다 4개 커밋 앞섬. `7c273c5`/`c764f80` 설계 3-1번 홈 대표 버튼(v141, `js/plans-ui.js` 중심 + 신규 테스트 `test/design3-step1-home-button.test.js`), `5a51bc2`/`8b830a8` CI 수정(RLS insert 403 등). 로컬 Step 1(`js/home.js`의 `homeNextAction()`)과 원격 v141 홈 버튼 작업이 겹칠 수 있어, 낡은 베이스에 커밋하면 발산·충돌 위험. 커밋 전에 `origin/main`으로 리베이스하고 겹침을 해소해야 함.
- 그 외 검증은 유지: TZ=UTC/PST `npm test` 57/57, lint, check:cache 통과. `test-results/`는 정리했고 개발 서버 정지 확인.

## 리베이스 — origin/main 8b830a8으로 이동 + v145 (2026-12-07, 사용자 승인)

- 목표: 로컬 미커밋 작업(v143+v144)을 원격 최신 베이스로 옮긴다. 커밋·푸시 없음.
- 백업: `~/workspace/logos-feasibility/local-v144-backup.patch` (1940줄, 37개 파일,
  `git add -A` 후 `git diff --cached`로 생성, untracked 포함). 별도 worktree(d9fd24e)에서
  `git apply --check` 통과 확인 후 stash/reset을 진행했다.
- 이동: `git stash push -u -m "logos v143+v144 WIP"` → `git fetch origin` →
  `git reset --hard origin/main` (로컬 커밋이 없어 fast-forward와 동등).
  전: d9fd24e (v139), 후: 8b830a8 (원격 4개 커밋: 7c273c5/c764f80 설계 3-1번 홈 대표 버튼
  v141, 5a51bc2/8b830a8 CI 수정 RLS insert 403 등). `git stash pop` 후 stash는
  적용·검증이 끝나고 drop했다 (백업 패치가 남아 있다).
- 충돌 29개 (29개 파일): 대부분 CACHE_VERSION 핀 1줄짜리. 해소 내역:
  - Step 1 홈 버튼 — 두 구현 병합 (가장 큰 판단): 원격 v141의 `homeHeroState()`
    (js/plans-ui.js)를 정식으로 채택하고, 로컬 v143의 `homeNextAction()`/
    `applyHomeHeroAction()`(js/home.js)은 제거했다. 이유: 원격은 저장소 소유자가
    origin/main에 이미 합친 구현으로, 자체 테스트(test/design3-step1-home-button.test.js
    + test/malssumgil-step2b-home-button.test.js)가 있고, 표시·이동이 한곳의 판정을
    공유한다는 Step 1 불변 조건을 이미 만족한다 (renderHomeTodayCta의 계획 이름·첫 장과
    goHomeHeroPlan의 openTodayPortion/readBacklog가 같은 todayPortionPick/backlogForPlan
    결과에서 나온다). 로컬 구현을 그대로 두면 렌더·이동 경로가 두 개가 된다.
    plans-ui.js 충돌부는 원격 renderHomeHeroPlanBtn/goHomeHeroPlan/goHomeHeroSub을
    그대로 썼고, index.html은 원격 구조(보조 버튼 #homeHeroSubBtn)를 쓰고 로컬의
    #homeHeroSub <p>와 알약 id는 없앴다 (계획 이름·첫 장 표시는 오늘의 순례 블록이
    이미 한다). js/home.js에는 정식 구현 위치를 적는 주석만 남겼다.
    test/logos-home-stats-read.test.js의 Step 1 절을 다시 썼다: 병합 불변 조건
    (제2의 결정 함수 없음, 표시 첫 장 = 열리는 분량, 네 상태 목적지)을 고정하고,
    문구·보조 버튼 동작의 상세 고정은 design3 테스트에 맡긴다.
    step2b 테스트는 원격판을 그대로 쓰고, ui-smoke.spec.js는 원격 3개 충돌부만
    원격으로 하고 로컬 Step 2/3 e2e 테스트는 유지했다.
  - Step 2 (Chart.js 지연 로딩), Step 3 (본문 우선), v144 DST 패치
    (calendarDaysInclusive 6곳)는 원격에 없어 그대로 유지됐다. 원격 CI 수정
    (supabase, server-routes)은 건드리지 않았다.
  - scripts/run-tests.js: design3 + logos-home-stats-read + dst-calendar-days 3개 모두 연결.
  - eslint.globals.json: 양쪽 전역("sub", "book")을 합쳤고, 이후 lint 재생성에서
    제거된 함수 관련 전역(homeNextAction 등)이 정리됐다.
  - CACHE_VERSION: v145-rebase-home-stats-dst로 올렸다. 병합 트리가 v141·v144 어느
    쪽과도 달라 check:cache 규칙상 새 버전이 필요하기 때문이다. 핀 20곳을 v145로
    맞추고 `npm run check:cache`로 .shell-hash.json을 갱신했다.
- 검증 (충돌 해소 후, e2e는 시도하지 않음 — 이 환경에서 실행 불가):
  TZ=UTC `npm test` 58/58 통과, TZ=America/Los_Angeles `npm test` 58/58 통과
  (57→58: 원격 design3 테스트 1개 추가분), `npm run lint` 통과 (globals 1320),
  `npm run check:cache` 통과 (v145-rebase-home-stats-dst, 변경 없음).
  `git diff origin/main --stat`: 35개 파일, Step 2/Step 3/DST/테스트가 순증가분이고
  js/home.js의 origin/main 대비 diff는 설명 주석뿐이다.
- 상태: 커밋 없음, 푸시 없음. 미커밋 35개 항목 (staged). 남은 이슈: e2e 미실행
  (Mac 실브라우저 필요), 인증서 NFC/NFD Mac 이슈 별도.

## e2e 45/48 — Mac 실브라우저 결과와 수정 (2026-12-07, v146)
- Mac에서 실Chrome으로 `npm run test:e2e` 실행: 45개 통과, 3개 실패.
  실패 2개는 앱이 아니라 리베이스 뒤 남은 로컬 테스트 기대값이 원격 v141 동작과
  어긋난 것이다. 실패 1개는 인증서 공유 분기의 데스크톱 동작 문제다.
  - ui-smoke 74행: 알약 버튼 기대값을 로컬 Step 1 시절의 "순례 만들기"로
    바꿔 두었으나, 원격 v141 정식 동작은 알약 = "오늘의 말씀 보기"(매일미사행),
    대표 버튼 = "오늘의 말씀 보기", 보조 버튼 = "순례 만들기"다.
    기대값을 "오늘의 말씀 보기"로 되돌렸다.
  - ui-smoke Step 3 직접 탐색: 알약 클릭으로 계획 화면을 기대했으나 알약은
    매일미사로 간다. 직접 탐색 진입은 계획 화면의 "말씀의 길 걷기"이며, 계획이
    없을 때 계획 화면으로 가는 길은 홈 보조 버튼 "순례 만들기"
    (#homeHeroSubBtn → view('plan'))다. 클릭 대상을 보조 버튼으로 바꿨다.
  - certificate-image PNG 저장: 미리보기(800×800)는 됐으나 공유·저장 클릭 뒤
    30초간 download 이벤트가 없었다. shareBadge()가 데스크톱 Chrome에서도
    navigator.share()를 먼저 불렀기 때문이다. 데스크톱에서는 공유 시트가 열려
    다운로드가 안 되고, 헤드리스에서는 공유 창이 뜨지 않아 멈춘다.
    saveBlobFile()과 같은 기준(모바일만 공유 시트)으로 고쳤다:
    `typeof isMobileLike==='function' && isMobileLike() && navigator.canShare…`.
    모바일 동작은 그대로, 데스크톱은 앵커 다운로드로 간다.
    (certificate-share.js는 우리 변경분이 아니고, 인증서 코드는 건드리지 않았다.
    이 분기만 고쳤다.)
- CACHE_VERSION: v146-e2e-home-cert로 올렸다 (앱 파일 변경분 때문). 핀 20곳을
  v146으로 맞추고 `npm run check:cache`로 .shell-hash.json을 갱신했다.
- 검증 (이 환경): TZ=UTC `npm test` 58/58 통과, TZ=America/Los_Angeles
  `npm test` 58/58 통과, `npm run lint` 통과, `npm run check:cache` 통과
  (v146-e2e-home-cert, 기록 갱신). e2e는 이 환경에서 실행 불가하므로 Mac에서
  다시 돌려 48/48을 확인해야 한다.
- 상태: 커밋 없음, 푸시 없음. Mac e2e 재실행 후 깨끗하면 커밋(사용자 조건부 승인).

## v146 완료 기록 (2026-12-07~08)
- Mac 실Chrome e2e 재실행: 48/48 통과. 위 섹션의 조건부 승인 조건이 충족됐다.
- 커밋·푸시 완료: 원격 `origin/main` `538724d`
  "설계 3 단계 1·2·3 + DST 달력 일수 수정 + e2e 수정 (v146)".
  `CACHE_VERSION=v146-e2e-home-cert`.
- GitHub Actions v146: `test`, `supabase-auth-postgrest`, `rls-integration`
  모두 성공.
- 로컬 작업 폴더는 `~/Projects/bible`로 정리됐다(폴더명만 bible, 프로젝트
  이름은 말씀의 길). logos는 통합 사목 플랫폼 이름이며, 플랫폼 문서는
  마이 브레인(MY-AI-BRAIN)에서 관리한다.
- 이후 작업 설계는 "말씀의 길 v146 이후 설계도"(2026-12-08)를 따른다:
  묶음 1 문서 정합성·Node 고정·작은 정리, 묶음 2 오늘의 말씀 로딩 수정,
  묶음 3 실기기 검증, 묶음 4 결정 대기 항목.

## 묶음 2 — 오늘의 말씀 로딩 수정 (2026-12-08, v147)
- 설계: "말씀의 길 v146 이후 설계도" 묶음 2. 날짜 정책(기기 날짜 우선,
  KST 폴백)과 본문 경로는 바꾸지 않았다.
- `api/missa.js`: 목록 조회와 오늘 날짜 확인 병렬화(폴백 경로 3단 → 2단),
  `today=1` 응답에 KST 자정까지(최대 300초) 엣지 캐시 +
  stale-while-revalidate=60, 목록·날짜·본문 동시 요청 중복 제거.
- 화면: 본문이 오기 전 로딩 스켈레톤 표시(`#missaSkeleton`,
  `css/missa.css`, `js/missa.js`). 오류 시 기존 안내·재시도 유지.
- 셸 파일 변경으로 `CACHE_VERSION=v147-missa-loading`, 테스트 핀 갱신.
  자정 경계·스켈레톤 연결 테스트를 `test/missa-parse.test.js`에 추가.

## 2026-12-08 묶음 4 결정 (v148)
- 인증서함 미발급 슬롯: 현 상태 유지(미발급 범위 자리+안내 표시).
- 나의 성경 통독 현황 화면: 순례 지도로 이미 이전됨, 별도 화면 없이 현 상태로 확정.
- 낡은 종류의 기존 계획: 실기기 확인 후 나중에 다시 작업.
- 기간 선택 시 주일 제외: setPlanDuration이 주일 제외를 끄지 않도록 수정, 설정 유지. CACHE_VERSION=v149-screen-cleanup.

## 2026-12-08 화면 정리 A·B·C (v149)
- A: 순례 지도 백업 상태 카드 제거, 상단에 백업 없음/오래됨일 때만 짧은 안내+환경 설정 링크. 환경 설정 백업 영역을 상태/이 기기 백업/기기 간 동기화로 구분. "완료한 통독 기록" → "완료한 말씀의 길 기록", 최신 3개 + 이전 기록 접이식, 기록별 상세·삭제.
- B: 걷기 계획 카드 축소형을 미리보기 형식(제 N일차/M일 · 총 T개 분량, 부제, 진행 막대, 재배분 행)으로 재구성. 편집 버튼 문구 "수정". 계획 1개 정책·삭제 위치(순례 만들기) 유지.
- C: 말씀의 길 안내를 한 화면(소개·여정 5단계 타임라인·자주 묻는 것 4개)으로 재설계, 상세 페이지·캡처 자리 표시 제거.
- CACHE_VERSION=v149-screen-cleanup.

## 2026-12-08 화면 다듬기 (v150)
- 홈 오늘의 말씀 알약 버튼 삭제(중복). 이어 읽기·밀림 상태에서는 보조 버튼이
  "오늘의 말씀 보기"가 되어 매일미사 진입을 유지한다.
- 환경 설정 백업·동기화를 "백업"과 "동기화" 두 항목으로 단순화(상태 표시 유지,
  하단 중복 설명 흡수). 기존 id·data-action 유지.
- 안내 상단 세로 엠블럼을 가로형 웹 시그니처(icons/malssumgil-signature.webp)로 교체.
  옛 엠블럼 파일은 남기고 참조만 교체, sw.js 프리캐시 갱신.
- 순례 지도 섹션 번호 1~4 순서대로 정리, 스크롤 고정 스티키 목차 바 추가
  (누르면 해당 섹션으로 이동). 진행 중 카드에서 "계획마다 독립된 진도",
  오늘·밀림 행, 날짜 고정/자동 재배분 행, 성경 읽기·지도에서 보기 버튼,
  오늘 목록을 감춤(읽기 화면 축소형은 유지).
- 증표·인증서 섹션 "안내" 카드 삭제(사용자가 나중에 다시 작성 예정).
- CACHE_VERSION=v150-screen-tidy.

## v151 읽기 계획 카드 정리 (2026-12-08)
- '책·장 변경' → '계획 보기'로 이름 변경, 홈으로 다음으로 이동, 항상 표시.
- '계획으로' 버튼 삭제, '수정'을 계획 카드 오른쪽 위로 이동하고 왼쪽에 '닫기' 추가(카드 숨김, 계획 보기로 다시 열기).
- 계획 요약 안 중복 수정 버튼 삭제.
- 밀린 분량의 '남은 기간에 다시 배분' 중복 버튼 삭제, 재배분 토글은 재배분 행 한 곳에서 상태 표시와 함께 켜기/날짜 고정으로 전환.
- CACHE_VERSION=v151-read-plan-tidy.

## v152 환경 설정 정리·메인 시그니처 (2026-12-08)
- 순례 만들기 '편집 취소' 버튼 삭제(내부 취소 함수는 유지).
- 이번 주 말씀의 길 요약에서 계획 선택, '남은 기간에 다시 배분' 버튼,
  '이번 주 일정 기준으로 계산합니다' 문구 삭제.
- 앱 설치: 자동 설치 창은 브라우저 정책상 1회성이라 버튼을 비활성화하지 않고
  '설치 방법 보기'로 바꿔 기기별 수동 안내로 이어지게 함. manifest에 id 추가.
- 환경 설정 번호 1~6(나의 정보·앱 설치·화면 테마·성경 읽기·백업·동기화),
  백업과 동기화를 별도 카드로 분리하고 설명을 한 줄로 줄임. 상태 표시도 분리.
- 메인 화면 상단을 '말씀의 길' 캘리그라피 시그니처 이미지(남색 배경·금빛,
  시편 119,105 문장 포함, icons/malssumgil-main-signature.webp)로 교체하고
  배너 이미지 삭제. 캘리그라피 시안은 2·3·5·6·7번만 보관, 6번 채택.
- 나의 증표함 '범위' 칩 삭제(저장된 범위 보기는 전체로 되돌림).
- 창 제목을 'Logos - 말씀의 길'로 변경(title·og:title·manifest name).
- CACHE_VERSION=v153-main-calligraphy (시그니처 교체로 버전 올림).
- v154: 시그니처 이미지에 '시편 119,105' 출처를 넣고 메인 본문에서는
  시편 문구를 지워 날짜만 남김. 히어로 배경을 이미지 남색(#14223B~#18243D)
  그라데이션으로 맞추고 날짜·보조 글자를 금빛 톤으로 조화.
  CACHE_VERSION=v154-main-harmony.
- v155: 성경 구절을 이미지에서 분리해 실제 글자로 넣고 크게 키움
  (clamp 24~30px), 시그니처 이미지는 글자·금빛 길만 남기고 표시 크기를
  480px로 줄임. CACHE_VERSION=v155-verse-text.

## v164-plan-card (2026-12-09)
- 하단 메뉴 노트 → 걷기(말씀의 길 걷기). 계획 보기 자동 초점 제거(폰 책 목록 창 방지). 메인 이어 읽기 대표 버튼 숨김. 메인 구절 20px·칸 94px로 축소. 순례 일기 구절 선택 시 선택 모드 켜고 선택 완료 적용. 본문 위 구절 선택 버튼 추가.

## v164-plan-card (2026-12-09)
- 홈: 계획 진행 중 대표 버튼 말씀의 길 이어 읽기, 계획 없음·오늘 완료 오늘의 말씀 보기, 진행 중 보조 오늘의 말씀 숨김.
- 선택 바 복사→공유(기기 공유 창, 실패 시 클립보드 복사). 순례 일기 오늘의 묵상 제목→오늘의 순례 일기. 일기 구절 선택 시 선택 완료·닫기만 표시.
- 걷기 계획 카드 접힌 요약(이름·정보·진행 n%·계획 보기) 진입, 계획 보기로 상세 펼침, 닫기로 접힘 복귀, 수정은 계획 수정 화면. 밀린 분량 안에 재배분 켜기/날짜 고정으로 토글 추가.

## v164-plan-card (2026-12-09)
- 걷기 계획 상세 통합 카드: 상태 한 줄 + 대표 버튼 하나(이어 읽기/밀린 분량부터 읽기) + 작은 버튼 줄(밀린 분량 건너뛰기·자동 재배분 켜기/끄기) + 분량 목록 보기(오늘·밀린 칩 하나로 합침). 축소형 요약의 재배분 행 제거.

## v164-plan-card (2026-12-09)
- 순례 일기 오늘 중심: 오늘의 순례 일기 카드 + 기록 확인 탭(오늘의 순례 일기/구절 묵상 각각 확인, 검색·정렬 탭 안 동작). 구절 묵상 별도 카드 제거.

## v164-plan-card (2026-12-09)
- 걷기 제목 아래 장 문구·홈으로 버튼 삭제. 저장된 말씀의 길 목록 삭제, 삭제 버튼은 걷기 카드 닫기·수정·삭제 순.
- 기본 계획 카드 READING PLAN(이름·%·기한·상태·일차·막대·구약/신약·제N일차) + 연대순 시대/전체통독 범위 색 띠.
- 밀린 분량: 밀린 분량 읽기·남은 기간에 다시 배분·건너뛰기(확인 창)·밀리면 자동 재배분 켜기/끄기(켜짐 배지·토스트)·건너뛴 n개 되돌리기·날짜대로 읽기로 돌아가기.

- v165-guide-first (2026-12-09): 처음 사용자 검토 반영 — 안내 시작 설명·순례 일기 단계 추가(여섯 단계), 걷기 계획 카드 설명, 설치 FAQ 연결 수정과 여러 번 설치 안내, 옛 노트 명칭 정리, 설치 카드 문구 수정.

- v166-guide-start: 안내 시작하기 항목 분리, 계획표 카드 안 계획 보기 중복 삭제(위쪽 버튼 유지).

## v167-sync-improve (2026-12-10)
- 첫 로그인 시 게스트 기록 보호(병합), 계정 전환 시 삭제 범위 동기화 키로 축소.
- 증표·인증서·카드 테마 키 SYNC_KEYS 추가.
- updated_at 낙관적 잠금(쓰기 전 재확인, 재병합 재시도 최대 3회).
- 환경 설정 6. 동기화에 계정 자동 동기화 상태·로그인 진입과 동기화 코드 구분 안내.

## v168-start-window (2026-12-10)
- 시작하기 창(A안): 걷기 계획이 없을 때(homeHeroState noPlan)만 메인 진입 시
  카드형 창으로 표시. 안내 시작하기 3항목 재사용, 안내 화면 항목 유지.
- X 닫기는 이번 접속만, 「오늘 하루 보지 않기」는 기기 날짜
  (startWindowHiddenDate_v1) 저장해 오늘 하루 숨김. 배경 클릭으로 닫히지
  않음, Esc·포커스 이동/복귀·모바일 하단 카드 대응.
- 단위 테스트 start-window.test.js 추가(59개), e2e 기본 상태 숨김 심기와
  전용 검사 추가. CACHE_VERSION=v168-start-window.
- 맥 e2e 48/49: E2E-10(저장소 차단)은 숨김 날짜를 읽을 수 없어 시작하기
  창이 안내 버튼 클릭을 막음. 앱 동작은 A안대로 두고, 검사에서 창 표시와
  X 닫기를 확인한 뒤 안내로 이동하도록 수정.

## v169-beta-fixes (2026-12-10)
- 사이드바 브랜드 교체: 아이콘+Logos/말씀의 길 글자를 통합 시안 오른쪽
  말씀의 길 이미지(icons/malssumgil-sidebar.webp, 크림 둥근 카드, 가운데
  정렬)로 교체. Logos 글자는 남기지 않음(Johannes 결정).
- 베타 전 점검 9개 전부: ① 계획 저장 후 「오늘 분량 읽기」로 걷기 이동
  ② 기기 뒤로가기 모든 주요 화면으로 일반화(history 기록·복원, 메인에서
  종료 허용) ③ 하단 메뉴 라벨 축약(홈·안내)과 11px ④ .small 13px
  ⑤ 안내 제목 중복 제거·guide-start 스타일 공유 ⑥ 터치 높이 상향
  (compact-sm·칩 36px, 시작하기 창 × 40px) ⑦ appDialog·증표 창
  Esc·초점 이동/복원·Tab 순환 ⑧ 이름 통일 결정: 화면 이름은
  '증표·인증서'(하단 메뉴만 공간상 '인증' 유지), 설정은 '환경 설정'
  (하단 '설정'), READING PLAN→'말씀의 길 계획' ⑨ 중복 class 7곳 수정.
- CACHE_VERSION=v169-beta-fixes. 단위 테스트 beta-fixes-v169.test.js 추가.
- 커밋·푸시 완료 a5dcede(2026-12-10), 운영 sw.js v169-beta-fixes 배포 확인(14:41 PST), 폰 확인 완료(2026-12-10, 확인 항목 전부 작동). 맥 단위 60/60·e2e 49/49.

## v170-read-entry-toggle (2026-12-10)
- 1-1. 계획 보기/계획 닫기 토글: 상단 버튼 하나로 통합. 펼치면 '계획 닫기'가
  되고, 누르면 카드 안 닫기와 같은 효과(접힌 요약으로 복귀). 카드 안 닫기
  버튼 삭제, 수정·삭제만 남김. 토글 문구는 펼침 상태로 동기화.
- 1-2. 걷기 진입 시 본문 우선: 메뉴(사이드·하단)에서 걷기를 누르면
  홈 대표 버튼과 같은 곳으로 간다(읽을 분량 남음 → 오늘의 순례 분량 첫 장,
  오늘 완료+밀림 → 밀린 분량 첫 장, 오늘 모두 끝남 → 마지막 읽은 곳).
  그 밖의 view('read') 진입도 저장된 계획이 있으면 본문 우선(continue),
  계획이 없으면 직접 장 탐색(direct)을 유지한다. 명시한 진입(지도에서
  계획 밖 책 열기)은 활성 계획으로 바꾸지 않는다.
- 2. 폰 상단 헤더 스크롤 숨김(B안): 읽기 화면에서 아래로 스크롤하면
  말씀의 길 이미지·동기화 버튼이 있는 상단 헤더가 위로 밀려 숨고, 위로
  올리면 다시 보인다. 모바일(760px 이하)·읽기 화면에서만 적용하고,
  움직임 줄이기 설정에서는 전환을 끈다. 화면을 벗어나면 헤더를 되돌린다.
- CACHE_VERSION=v170-read-entry-toggle. 단위 테스트 read-entry-v170.test.js
  추가(61개), e2e 걷기 메뉴 진입 검사를 본문 우선·토글 흐름으로 수정.
- 커밋·푸시 완료 52c6933(2026-12-10 15:25 PST, 33파일, 부모 a5dcede), 운영 sw.js v170-read-entry-toggle 배포 확인, 폰 확인 완료(2026-12-10 15:31 PST, 세 가지 모두 정상). 맥 단위 61/61·e2e 49/49.

## v171-verse-select (2026-12-10)
- 1. 폰 글자체 선택 삭제: 760px 이하에서는 글꼴 바 명조·고딕 버튼과
  구분선, 환경 설정 4. 글꼴 선택을 숨긴다(CSS만, DOM·웹 동작은 그대로).
  글자 크기·줄 간격은 폰에서도 조절할 수 있다. 참고: Noto Serif/Sans KR
  웹글꼴이 앱에 없어 아이폰에서는 명조·고딕이 한글에서 똑같이 보였다.
  계정 동기화를 쓰면 글꼴 설정이 기기 간에 따라갈 수 있다.
- 2. 구절 선택 버튼 이동: 장 제목 옆에서 하단 장 이동 막대로 옮겼다.
  순서 이전 장 · 이 장 완료 · 다음 장 · 구절 선택.
- 3. 구절 선택 설명 고정: #selectHint를 sticky(top:0, z-index:6)로 두어
  구절 선택 모드에서 스크롤해도 화면 위쪽에 남는다.
- CACHE_VERSION=v171-verse-select. 단위 테스트 verse-select-v171.test.js
  추가(62개), e2e 글꼴 바 검사에 폰 글자체 버튼 숨김·구절 선택 위치·
  설명 고정을 추가.
- 커밋·푸시 완료 2ae0da4(2026-12-10 16:01 PST, 30파일, 부모 52c6933), 운영 sw.js v171-verse-select 배포 확인, 폰 확인 완료(2026-12-10 16:03 PST, 세 가지 모두 정상). 맥 단위 62/62·e2e 49/49.

## v172-post-beta-polish (2026-12-10)
- 베타배포전-최종점검-v168.md 3절의 베타 후 항목 11개를 v172 범위로 진행(Johannes 승인, v172 번호 유지).
- 1. 색상 토큰(CSS만): base.css :root에 --gold-bright #C9A227, --gold-soft #e6d3a7, --gold-light #E6CF8F, --gold-pale #C9B98A, --navy-deep #16233C, --navy-muted #9AA8C0, --navy-hero-top/bottom, --paper-cream #FDFBF5을 정의하고 home/missa/overlays/theme/cert-map/utilities의 금·남·종이빛 하드코딩을 토큰으로 교체. JS 증표·카드 색상은 건드리지 않음. 예외(의도적 유지): .brand-card의 #fdfbf5(테스트 핀), var(--gold, #C9A227) 폴백 3곳, 시대 색(.era-dot.era-gospels), 주석·그라데이션 시작색.
- 2. 모서리 반경: 카드 14px, 작은 카드 12px, 버튼·입력 9px, 칩·알약 999px, 원 50%, 히어로 16px. 7·8·10px을 규칙에 맞게 정리(알림·구절 행은 작은 카드 12px, 스켈레톤·버튼류는 9px).
- 3. 글자 크기: 11·12·13·14·16·18·20·22·26·30·36px 스케일. 8·9·10·15·17px 제거(하단 라벨 10→11px, 15→16px, 17→18px). main h3에 18px 명시.
- 4. 큰 글씨: applyTextStyle()이 body에 data-text-size와 --text-delta(-2~+6px, 기본 18px에서 0px)를 두고, theme.css 덮어쓰기 규칙이 .small·메뉴·버튼·칩·히어로 보조 버튼·미사 라벨 글자를 같은 단계만큼 키운다. 기본값 화면은 그대로.
- 5. 증표 아이콘: badge-definitions.js의 이모지 13종과 권별 아이콘 배열을 SVG 키로 교체(def.icon은 BADGE_SVG 키). 렌더링은 이미 SVG를 그리던 badgeIconHtml()을 그대로 쓴다.
- 6. 다크 시그니처: html[data-theme="dark"] .guide-signature에만 filter:brightness(.8) saturate(.85). 메인 히어로 시그니처는 그대로.
- 7. 순례 만들기 폼: 4번 설정의 방식·기간·주일 제외·진행 방식·읽기 순서를 <details id="planAdvancedDetails"><summary>자세히 설정</summary> 접힘으로 감춤. 기본값·저장 동작 그대로.
- 8. 순례 만들기 메뉴: 사이드 메뉴에 #planNavBtn(data-v="plan") 추가. enterPlanFromMenu()가 계획이 있으면 editSavedPlan(활성 계획)으로, 없으면 view('plan')으로 간다. 하단 메뉴는 보이는 항목 6개 유지.
- 9. 버튼 type: 환경 설정 백업·동기화 버튼 5곳(exportData/openAccount/syncNow/copySyncCode/applySyncCode)에 type="button" 추가.
- 10. 회원 탈퇴: deleteAccount()의 window.confirm·window.prompt를 appConfirm·appPrompt로 교체. appDialog에 입력란 옵션(input)을 추가해 '탈퇴' 입력 확인을 대화상자 안에서 한다(Esc·초점 이동/복원·Tab 순환은 appDialog 패턴 그대로). 서버 삭제 호출(/api/account-delete)은 그대로.
- 11. 홈 히어로: 순례 일기·안내 버튼을 main .home-hero button.alt.home-guide-btn 규칙으로 40px·13px로 한 단계 작게. 대표 버튼은 52px·18px 그대로.
- CACHE_VERSION=v172-post-beta-polish. 단위 테스트 post-beta-v172.test.js 추가(63개), pilgrim-create.test.js의 순례 만들기 문구 개수 2→3개로 갱신(메뉴 진입점 추가), CSS SHA-256 핀을 b817e66d…8986320으로 갱신.
- 검증(이곳): TZ=UTC npm test 63/63, TZ=America/Los_Angeles npm test 63/63, npm run lint 통과, npm run check:cache 통과(기록 갱신). e2e는 이 환경에서 실행 불가, 맥에서 확인 필요.
- 맥 e2e 수정(2026-12-10, 48/49에서 1건 실패 후 수정): '오늘 분량은 접기/펼치기이며 진도 라벨이 본문 선택 제목 크기다' 검사가 진도 요약 18.72px vs H3 18px으로 실패. 원인: v172에서 H3를 18px로 명시했는데 진도 요약(.read-plan-meta)은 1.17em(18.72px)으로 남아 있었음. utilities.css의 진도 요약 글자를 18px로 맞추고, CSS SHA-256 핀을 cd32d1f6…a706으로 갱신, post-beta-v172.test.js에 1.17em 잔존 금지 단언 추가. 수정 후 이곳 단위 63/63(UTC·PST)·lint·캐시 재통과. 맥 e2e 재실행 필요.
