# 보관함 검색 삭제 + 통독 현황 처음 닫힘 + 다시 순례하기 (2026-12-04)

## 1. 두 보관함의 검색 기능을 둘 다 삭제 — 직전 패키지의 되돌림
- 직전 패키지(2026-12-04, v105)에서 넣은 검색 기능을 삭제했다. 사용자의 요청으로
  증표함·인증서함 모두 검색창·상태 드롭다운이 없어졌다. 시대 탭(전체/모세오경/…)은
  그대로 남는다.
- 삭제한 것:
  - `index.html`: `#badgeBookFilters` div(`#badgeBookSearch` + `#badgeBookStatus`),
    인증서함 필터 div(`#certVaultSearch` + `#certVaultStatus`).
  - `js/badges.js`: `filterBookBadges()`, `filterCertRecords()`,
    `setCertVaultSearch()` + `certVaultSearchTimer`, `window` 내보내기 3종.
    `renderBadges()`는 `bookList=bookFull`로, `renderCertificateVault()`는
    `rows=filterCertRecords(rows)` 호출 없이 그린다. 요약 문구·빈 그리드 문구의
    검색·필터 분기도 단순한 형태로 정리했다.
  - `js/app.js`: `ACTIONS`의 `renderBadges` 항목과 `setCertVaultSearch` 항목을
    삭제했다. `renderBadges()` 함수 자체와 직접 호출(`app.js:158` 등)은 그대로다.
    다른 곳에서 `data-action="renderBadges"`나 `data-input="renderBadges"`를
    참조하는 곳은 없었다 (삭제되는 검색 입력란에만 있었다).
- 삭제 후 `badgeBookSearch`, `certVaultSearch`, `certVaultStatus`,
  `badgeBookStatus`, `setCertVaultSearch`, `filterCertRecords`,
  `filterBookBadges` 문자열이 `index.html`·`js/`·`css/`에 남지 않음을 grep으로 확인했다.
  (새 테스트 파일에는 "없음"을 단언하는 검사 문자열만 있다.)
- 테스트: `test/vault-search.test.js`를 삭제하고, 그 안의 검색과 무관한 유효 단언
  (버튼 클래스, 모달 보기 버튼 형태, 현황 접힘 유지, 닫기 화면 유지)은
  새 `test/vault-cleanup.test.js`로 옮겼다. 검색 단언은 삭제했다.
  `package.json`의 `test` 스크립트 목록도 함께 고쳤다.

## 2. 성경 읽기 버튼 클릭 시 통독 현황은 닫힌 상태로
- `js/app.js` `renderReadPlanPreview()`에서 현황 섹션의 처음 상태 기본값을
  `true`에서 `false`로 바꿨다 (`wasOpen('.read-books-details',false)`).
  처음 그릴 때는 닫혀 있고, 사용자가 연 뒤에는 다시 그려도 열린 상태가 유지된다
  (직전 패키지의 상태 복원 로직 그대로). 오늘 분량·밀린 분량의 기본값(`false`)은
  그대로다. "이 장 완료" 동작은 건드리지 않았다.

## 3. 통독 현황의 인증서 보기 버튼 — 통독 완료 배지와 같은 클래스
- `js/badges.js` `readBookCertHtml()`에서 "인증서 보기" 버튼의 `chip` 클래스를 뺐다.
  이제 버튼은 옆의 "발급 완료" 배지와 정확히 같은 클래스
  (`badge-cert-chip read-cert-done`)이고, 통독 완료 배지
  (`<span class="badge-cert-chip read-cert-done">통독 완료</span>`, `js/app.js`)와도
  같은 클래스다.
- "인증서 발급하기" 버튼은 이미 "발급 가능" 배지와 정확히 같은 클래스
  (`badge-cert-chip read-cert-ready`)라서 건드리지 않았다. 코드로 확인했다.
- 참고: 배포 화면에서 발급하기 버튼이 파랗게 보이는 것은 `button.badge-cert-chip`
  투명 배경 규칙(`css/app.css`, 이미 있음)이 낡은 서비스 워커 CSS 캐시 때문에
  안 먹힌 것이다. 이번 버전(v106)으로 캐시가 갱신되면 해결된다. 그래도 파랗게
  보이면 브라우저에서 Cmd+Shift+R(하드 새로고침).

## 4. 증표 카드의 "인증서 ×N" 알약 삭제
- `js/badges.js` `renderBadges()`의 카드 HTML에서
  `<span class="badge-cert-chip">인증서 ×N</span>` 행을 삭제했다. 더 이상 쓰지 않는
  `issuedN` 지역 변수도 함께 삭제했다.
- `certificateIssueCount()` 함수 자체와 모달에서의 사용(모달 메타의
  '인증서 N회 발급')은 그대로 유지한다. 발급 기록은 증표 상세 모달과 관리자 화면에서
  계속 확인할 수 있다.

## 5. ×1이 안 늘어나는 원인 + 다시 순례하기 (새 기능)
### 원인 (검증된 진단)
- `checkBadgeAwards()`는 `badgeCompleteSnap[def.id]`가 false→true로 바뀔 때만
  `awardBadge()`를 호출해 횟수를 올린다.
- 그런데 `isBadgeComplete()`가 보는 누적 전역 기록 `chapterRead_v1`은 완료되면 다시
  미완료로 돌아가는 일이 없다. 계획을 해제해도 `mirrorChapterDoneGlobal()`은 전역
  기록에 더하기만 하고 지우지 않는다. 다시 순례할 방법이 아예 없어서 횟수는 ×1에서
  영원히 멈춘다. 이것이 원인이다.

### 다시 순례하기
- 완독한 권(책)에 한해 증표 상세 모달에 "다시 순례하기" 버튼(`#badgeRestartBtn`,
  `class="alt"`, `data-action="requestRestartPilgrimage"`)을 추가했다.
  범위/전체/계획 증표에는 넣지 않는다. 모달을 열 때 완독했고 증표가 있는 권일 때만
  보이고, 그 외에는 숨긴다.
- 삭제 확인(`#badgeDeleteConfirm`)과 같은 패턴의 확인 박스(`#badgeRestartConfirm`,
  기본 hidden)를 만들었다. 확인 버튼(`#badgeRestartConfirmBtn`,
  `data-action="confirmRestartPilgrimage"`), 취소 버튼(`#badgeRestartCancelBtn`,
  `data-action="cancelRestartPilgrimage"`). 확인 문구:
  "다시 순례를 시작하면 이 권의 읽기 기록이 초기화되고 진도가 0%로 돌아갑니다.
  증표 횟수와 발급된 인증서는 그대로 남습니다."
  모달을 열 때마다 확인 박스는 숨긴 상태로 초기화한다.
- `js/app.js` `ACTIONS`에 3종 액션을 추가했고, `js/badges.js`의 `window.*`
  내보내기에도 3종 + `restartPilgrimage`를 추가했다 (삭제 확인 3종과 같은 패턴).
- 새 함수 `restartPilgrimage(defId)` (`js/badges.js`):
  1. 해당 권의 모든 장에 대해 전역 기록 `chapterRead[bi:ch]`와 `verseRead[bi:ch]`를
     지우고 `saveVerseData()`로 저장한다.
  2. 저장된 모든 계획의 `planState(p.id)`에서 해당 키의 `chapters`/`verses`를
     지우고, 바뀐 계획이 있으면 `savePlanReadingState()`를 호출한다.
     `cumulativeReading`의 해당 항목(`planId|key` 형식)도 지우고
     `persistCumulativeReading()`을 호출한다 (통계 일관성용).
     `planState`는 `js/plans-domain.js`에 정의된 전역 함수라 `badges.js`에서
     접근 가능하다 (스크립트 로드 순서와 무관하게 실행 시점에 호출된다).
  3. `badgeCompleteSnap[def.id]=false`로 두고 `saveBadgeState()`를 호출한다.
     증표 횟수(`badgeAwards[def.id].count`)는 그대로 두고, 발급된 인증서 기록은
     건드리지 않는다.
  4. 모달을 닫고 증표함과 읽기 화면을 다시 그린 뒤 토스트로
     "다시 순례를 시작합니다. 처음부터 다시 읽어 주세요."를 보여준다.
  5. 이후 이 권을 다시 끝까지 읽으면 `checkBadgeAwards()`가 false→true 전이를 보고
     `awardBadge()`로 횟수를 1 올린다.
- 참고: 책 한 권을 다시 걸으면 그 책이 속한 범위도 다시 완독 상태가 되어, 범위 증표
  횟수도 함께 오를 수 있다. 이것은 기존 스냅샷 로직의 자연스러운 결과다.
  (읽기 화면을 다시 그릴 때 `checkBadgeAwards()`가 범위 스냅샷을 false로 되돌리고,
  다시 완독되면 false→true 전이로 범위 횟수가 오른다.)

## 6. "N번째 순례" 표시
- `pilgrimageLabel(count)`을 단순한 형태로 바꿨다: 1→'첫번째 순례', 2→'두번째 순례',
  3→'세번째 순례', 4 이상→`count+'번째 순례'`. 기존의 '첫 순례', '두 번째 순례',
  '· 꾸준한 발걸음', '· 인내의 길', '· 오랜 동행' 접미사는 없앴다. 이 함수는 카드
  상태 문구, 모달 메타 등 여러 곳에서 쓰이므로 한 번에 통일된다.
- 카드 오른쪽 위 표시를 바꿨다: `renderBadges()`에서
  `countLabel=has?('×'+award.count):''`를 `pilgrimageLabel(award.count)`로 바꿨다.
  `<span class="badge-count">` 클래스는 그대로 둔다 (`css/app.css`, min-width라 긴
  글자도 들어간다).

## 테스트
- 새 `test/vault-cleanup.test.js`: 두 보관함에 검색 UI가 없음(정적 검사), 현황 섹션
  처음 상태가 닫힘, 인증서 보기 버튼이 통독 완료 배지와 같은 클래스임, 발급하기 버튼이
  발급 가능 배지와 같은 클래스임, 증표 카드에 인증서 ×N 알약이 없음, 횟수 표시가
  "N번째 순례" 형태임, `restartPilgrimage` 후 다시 완독하면 획득 횟수가 증가함
  (스텁 환경에서 chapterRead·스냅샷·awardBadge 흐름을 직접 검증),
  `pilgrimageLabel` 형태. 수정 전 코드에서 새 테스트가 실패함을 확인했다
  (소스만 stash하는 방식으로).
- `test/read-issue.test.js`의 보기 버튼 클래스 단언을 새 클래스에 맞게 고쳤다
  (`class="chip badge-cert-chip read-cert-done"` → `class="badge-cert-chip read-cert-done"`).
- E2E는 로컬에서 실행하지 않았다(Chromium 설치 거절됨). 푸시 후 GitHub Actions에서 확인할 것.

## 버전
- `sw.js` CACHE_VERSION을 `v106-vault-cleanup`으로 올렸다.
