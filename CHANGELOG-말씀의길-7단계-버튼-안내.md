# 말씀의 길 UI 변경 7단계 — 버튼 통일·읽기 화면 정리·홈 오늘의 말씀 숨기기·사용방법 안내 (v123)

기준 커밋: 9fe9bbc (v122, 6단계까지 푸시됨 + .DS_Store 추적 해제).

## 1) 버튼 이름 단순화 + 크기·색 통일

원인: `main button:not(.alt):not(.chip)`과 `main button.alt:not(.chip)` 규칙(명시도 0,2,2)이
최소 높이 40px·여백 10px 14px·14px를 입혀, 작은 버튼 규칙(명시도 0,1,0~0,1,1)을 이겼다.
그래서 같은 알약 클래스인데도 "발급 가능" span은 12px 알약이고 "인증서 발급하기" button은
40px 주 버튼 크기로 커졌다. 5단계 점 타원(전역 버튼 규칙이 점 규칙을 이김)과 같은 원인이다.

고친 것 (css/app.css, 같은 명시도로 뒤에 두어 이긴다):
- `main button.badge-cert-chip` — 알약 버튼이 배지와 같은 크기(최소 높이 0, 여백 1px 8px, .72rem)가 된다.
- 역할별 색: span(상태 표시)은 테두리만, button(동작)은 금색 채움으로 구분한다.
- `main button.btn-compact` / `-sm` / `-xs` — 작은 버튼이 32/30/28px 높이가 먹힌다.
- `main .note-actions button.note-btn` — 묵상 노트 버튼 36px·13px이 먹힌다.
- `main button.alt.pad-2-8-sm` — 작은 인라인 버튼 28px·12px이 먹힌다.
- `main button.alt.danger-border` — 위험 버튼 빨간색이 먹힌다. 회원 탈퇴 버튼의
  class 속성 중복(`class="alt" ... class="danger-border"`)도 하나로 합쳤다.
- 선택 바 버튼 글자를 주 버튼과 같은 14px로 맞췄다.
- 글자 바(6개 버튼 한 줄)는 한 줄에 들어가야 해서 13px 작은 버튼 역할을 그대로 둔다.

이름 단순화 (라벨만 바꾸고 ID·action 이름은 그대로 둔다):
- 읽기 화면 뒤로 가기 두 개가 똑같이 "말씀의 길"이던 것을 "홈으로" / "계획으로"로 바꿨다.
- "인증서 발급하기" → "인증서 발급". "발급 가능" 상태 표시는 없애고 동작 버튼 하나만 둔다.
- 버튼 역할: 주 버튼(남색 배경·흰 글자), 보조 버튼(연한 배경·남색 글자, `.alt`),
  위험 버튼(빨간 글자·테두리), 상태 표시(테두리만 있는 알약, 금색·초록색 글자),
  알약 동작 버튼(금색 채움·남색 글자). 같은 역할은 같은 크기다.

## 2) 읽기 화면 버튼 정리 + 장 이동 버튼 본문 아래로

- 도구 버튼 5개를 없앴다: 다시 불러오기(loadChapter), 이 책 내려받기(prefetchBook),
  안 읽은 장으로(jumpToFirstUnread), 본문 집중(toggleFocusMode), 구절 선택(toggleSelectMode).
  본문 집중 종료 버튼과 고정 읽기 독(#readDock)도 함께 없앴다.
  action 핸들러도 정리했다. 단, 구절 선택 함수(toggleSelectMode)는
  E2E(test/ui-smoke.spec.js)가 복사 기능을 직접 구동할 때 쓰므로 둔다.
- 이전 장·이 장 완료·다음 장 버튼을 본문 텍스트 아래쪽으로 옮겼다. 본문과 같이
  스크롤되고, 고정 독은 없다. 버튼 ID·action은 그대로 둔다.
- 이 장 완료를 누르면 완료 표시 후 자동으로 다음 장으로 넘어가고, 넘어간 본문의
  가장 위로 이동한다. 마지막 장이면 제자리에 남는다.
- 이 책 내려받기를 없앤 결과: 새로 내려받기는 안 되고, 이미 받은 책·기기 저장본으로만
  오프라인에서 읽을 수 있다. 본문 집중과 구절 선택 진입점도 함께 없어졌다.
  구절 복사·구절 묵상은 선택 바에 남아 있지만, 구절 선택 진입점이 없어 화면에서는
  뜨지 않는다.

## 3) 홈 오늘의 말씀 섹션 숨기기

- 홈의 "오늘의 말씀 보기" 알약 버튼을 없앴다. 매일미사 화면(missa) 자체는 없애지 않고,
  말씀 탭(사이드·하단 네비)에서 들어갈 수 있다. 온보딩의 오늘의 말씀 버튼은 그대로 둔다.
- 히어로 하단 주 버튼("순례 만들기"/"순례의 길 걷기")은 그대로 둔다.

## 4) 메인 화면 사용방법 안내 버튼 + 안내문 검토·수정

- 홈 히어로 하단 주 버튼 아래에 "사용방법 안내" 보조 버튼을 달았다. 누르면
  사용방법 안내(guide) 화면으로 간다. 네비의 사용방법 탭도 그대로 둔다.
- js/guide.js 안내문을 지금 상황에 맞게 고쳤다 (8개 주제 구조는 유지):
  - 01 만들기: 범위 선택지는 전체통독·연대순 통독 두 가지만, 기간 펼침 버튼
    100일·40주간·1년·2년, 진행 방식·읽기 순서 확인, 연대순은 12시대 핵심 본문만.
  - 02 읽기: 장 이동 버튼은 본문 아래, 이 장 완료 시 다음 장 자동 이동.
  - 05 인증: 나의 증표함·나의 인증서함.
  - 06 지도: 범위별 카드 8개 + 연대순 12시대 카드 (뱀 지도 아님).
  - 08 설정: "읽기 화면의 글자 바" 문구.
  - 03 오늘의 말씀·04 노트·07 백업·동기화는 지금 상황과 맞아 그대로 둔다.

## 5) A11Y-01 회귀(6단계) — 320px 5px 오버플로

새로 확인된 사실: GitHub Actions run 128(d461c14, v121)은 success(초록불),
run 129(8ff0c08, 6단계)는 failure, run 130(9fe9bbc)은 failure. 즉 A11Y-01
320px 5px 오버플로는 **6단계에서 새로 생긴 회귀**이고, v121이 실패했다는
앞선 말은 오해였다. 6단계 때 "로컬 Playwright A11Y-01 통과(320px 0px)" 보고도
믿을 수 없게 됐다. `playwright.config.js`의
`webServer.reuseExistingServer: !process.env.CI` 때문에 로컬에서는 3000번
포트에 이미 떠 있던 낡은 서버(이전 단계 코드)를 재사용해 테스트했을 가능성이
크다. CI는 항상 새 서버를 띄운다.

고친 것:
- `test/ui-smoke.spec.js` A11Y-01을 진단 가능하게 고쳤다. 오버플로 단언 전에
  `#stats` 안의 모든 요소와 고정 요소(`.bottom-nav`, `.read-dock`, `.copybar`,
  `.toast`, `.modal`) 중 `getBoundingClientRect().right > clientWidth + 1`인
  것을 클래스·태그·좌표와 함께 실패 메시지에 담고, `scrollWidth`·
  `clientWidth`·`innerWidth`도 함께 찍는다.
- 방어 CSS(`css/app.css`): `.pilgrim-era-count{white-space:normal}` — 범위
  카드 머리줄의 유일한 nowrap 문자열이라 320px에서 줄바꿈이 막혀 오버플로를
  만들었을 수 있다. `.pilgrim-era-head > *{min-width:0}` — 머리줄 자식이
  flex 최소 크기에 갇히지 않게 한다. `main{overflow-x:clip}`은 범인을
  가리는 것이므로 넣지 않았다.
- `.github/workflows/ci.yml`에 실패 시 `test-results/` 아티팩트 업로드를
  추가했다. 다음 실패 때 error-context.md를 회수할 수 있다.
- 검증 방식: A11Y-01만 따로 돌리지 않고, 실행 전에 3000번 포트에 떠 있는
  서버가 없는지 확인한 뒤 `CI=true`로 전체 `npm run test:e2e`를 돌렸다.
  (E2E 로컬 실행은 사용자가 7단계에 대해 승인한 범위 안이다.)

## 검증 (작업 클론, 기준 9fe9bbc)

- `npm run lint` 통과 (globals 1288), `npm run check:cache` 통과 (v123, 기록 갱신).
- 전체 `npm test` 통과 (exit 0).
- `CI=true npm run test:e2e` 전체 E2E: 38개 중 36개 통과, 1개 실패, 1개 스킵.
  실패한 1개는 `certificate-image.spec.js` "증표 상세에서 발급한 인증서가
  PNG로 저장된다" — 다운로드 파일명이 `logos-*.png`가 아니라 `download`로
  온다. 깨끗한 9fe9bbc 클론(패치 없음)에서도 똑같이 실패하므로 7단계
  회귀가 아니라 기존 문제다. 로컬 headless Chromium의 공유·저장 경로
  차이로 보이며, CI(Ubuntu)에서 다시 확인한다. 7단계 범위를 벗어나므로
  여기서는 고치지 않는다.
- A11Y-01은 `CI=true` 전체 E2E 안에서 통과했고, 단독 재확인(`CI=true
  npx playwright test -g "A11Y-01"`, 새 서버)도 통과했다. 320px 오버플로
  회귀는 방어 CSS로 해소됐다.
- 390px Chromium 실측: 홈 오늘의 말씀 숨김·사용방법 안내 버튼 있음·히어로
  "순례 만들기", 읽기 화면 장 이동 줄이 본문 아래, 이 장 완료 클릭 시
  창세기 1장→2장 이동 + 제목이 화면 위쪽(y=72)에 옴, 홈 390px 오버플로 0.
- E2E는 로컬 Chromium으로 돌렸고, 최종 확인은 CI에서 한다.

## 변경 파일

- `index.html` — 홈 오늘의 말씀 버튼 제거·사용방법 안내 버튼 추가, 읽기 도구 버튼 5개 제거,
  장 이동 줄 본문 아래로 이동, 고정 독·본문 집중 종료 버튼 제거, 뒤로 가기 라벨,
  회원 탈퇴 버튼 class 중복 수정
- `css/app.css` — 버튼 역할별 명시도 수정(알약·작은 버튼·노트 버튼·인라인 버튼·위험 버튼),
  선택 바 글자 14px, 홈 알약 버튼·읽기 독·본문 집중·도구줄 CSS 제거, 사용방법 안내 버튼 CSS,
  본문 아래 장 이동 줄 여백, A11Y-01 방어 CSS(범위 카드 개수 줄바꿈·머리줄 min-width:0)
- `.github/workflows/ci.yml` — 실패 시 test-results/ 아티팩트 업로드 추가
- `js/reader.js` — jumpToFirstUnread·prefetchBook·toggleFocusMode 제거, 읽기 독 로직 제거,
  moveChapter 이동 여부 반환 + 본문 맨 위 이동, markChapter 완료 시 다음 장 자동 이동
- `js/app.js` — 삭제된 action 5개 제거, focusMode 변수 제거
- `js/navigation.js` — 읽기 독 로직 제거
- `js/verse-selection.js` — 구절 선택 함수 유지 사유 주석 (E2E 복사 테스트용)
- `js/certificate-vault.js` — 발급 가능 상태 표시 제거, "인증서 발급" 라벨
- `js/guide.js` — 안내문 01·02·05·06·08 수정
- `sw.js` — CACHE_VERSION v123-malssumgil-step7-buttons-guide
- `package.json` — 신규 테스트를 npm test 체인에 연결
- `.shell-hash.json` — check:cache 기록 갱신 (v123)
- `eslint.globals.json` — lint가 새 전역을 기록
- `test/malssumgil-step7-buttons-guide.test.js` — 신규 (A11Y-01 방어 CSS·CI 아티팩트 업로드·진단 테스트 정적 가드 포함)
- `test/malssumgil-step1-home.test.js` — 홈 히어로 순서·오늘의 말씀 버튼 없음·사용방법 버튼
- `test/malssumgil-step2-reading.test.js` — 도구 버튼 5개 없음
- `test/malssumgil-step2b-home-button.test.js` — 오늘의 말씀 버튼 없음·CACHE_VERSION v123
- `test/malssumgil-step3-map.test.js`, `test/malssumgil-step3b-map-polish.test.js`, `test/malssumgil-step4-vaults.test.js`, `test/malssumgil-step5-map-plan-fix.test.js` — CACHE_VERSION 고정값을 v123으로 올림 (이전 단계 테스트가 v122를 고정하고 있어 7단계 버전과 충돌)
- `test/malssumgil-step6-phone-map-create.test.js` — 읽기 독·도구줄 없음
- `test/vault-cleanup.test.js` — 발급 가능 상태 표시 없음·인증서 발급 라벨
- `test/read-issue.test.js` — 발급 가능 상태 표시 없음·인증서 발급 라벨
- `test/pilgrim-create.test.js` — 인증서 발급 라벨
- `test/ui-smoke.spec.js` — 홈 오늘의 말씀은 말씀 탭에서, 도구 버튼 없음, 장 이동 줄 본문 아래, A11Y-01 진단 강화
- `CHANGELOG-말씀의길-7단계-버튼-안내.md` — 신규 (이 파일)

바꾸지 않은 것: `js/data.js`, 저장 키, 진도·발급 계산 로직, 매일미사 화면,
온보딩의 오늘의 말씀 버튼, 구절 선택 함수(E2E 복사 테스트용).
