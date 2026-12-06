# CHANGELOG — 말씀의 길 6단계: 폰·지도·만들기

기준: `d461c14` (v121, 말씀의 길 UI 5단계) · CACHE_VERSION `v122-malssumgil-step6-phone-map-create`

## 1. 읽기 화면 폰 표시 수정

- 원인: `main button.alt` 규칙(명시도 0,2,2)이 글꼴 바·읽기 도구 버튼 규칙(0,2,0)을 이겨 14px 글자·좌우 14px 여백·최소 높이 40px을 입혔고, 한 줄에 5~6개를 우겨넣어 글자가 넘치거나 말줄임이 됐다. Chromium 390px 실측으로 확인했다.
- 글자 바(A−/보통/A+/명조/고딕/숨기기): 한 줄을 유지한다. 같은 명시도(0,2,2)를 뒤에 두어 이기고 13px·여백 8px 10px·내용 크기대로 나눠 갖는다. 6개 합이 390px 안에 들어간다.
- 두 줄로 나누지 않은 이유: 두 줄이면 바가 100px가 돼 아래 고정 읽기 독과 겹쳐 2행째 버튼이 독 뒤에 가려진다(실측 확인). 한 줄이 들어가므로 한 줄을 유지한다.
- 고정 읽기 독(이전·완료·다음): 본문을 읽으러 아래로 스크롤했을 때만 보인다(`read-dock-on`, 140px 기준). 맨 위에서는 독을 숨기고 흐름 안의 이전·완료·다음 줄을 쓴다. 읽기 화면 진입 시 독을 끄고, 스크롤 처리에서 켜고 끈다.
- 읽기 도구 버튼(다시 불러오기·이 책 내려받기·안 읽은 장으로·본문 집중·구절 선택): 두 줄(3+2)로 풀고 말줄임을 없앴다. 같은 명시도(0,2,2)를 뒤에 두어 이긴다.
- 본문: `.bible-verse .words`에 `word-break:keep-all; overflow-wrap:anywhere`를 더하고, 본문 그리드의 빈 세 번째 `auto` 열을 없애고(`36px minmax(0,1fr)`), `.bible-text`/`.bible-verse`에 `min-width:0`을 뒀다.
- 실측(390px, Chromium, 실제 창세기 1장 31절): 글자 바 6개 버튼 잘림·겹침 없음, 전부 탭 가능(hit-test), 도구 버튼 5개 잘림 없음, 본문 18px·22px 모두 오른쪽 잘림 0줄, 가로 스크롤 없음(scrollWidth 390).
- 솔직한 기록: 본문 오른쪽 잘림은 Chromium 390px 실측에서 재현되지 않았다(18px·22px 모두 잘림 0줄). 글자 바·도구 버튼 뭉침·잘림이 사용자에게 "본문이 잘린다"로 보였을 가능성이 크다. 잘림 방지책은 강화로 넣었다. iPhone Safari 고유 동작은 로컬에서 확인하지 못했다.

## 2. 안 쓰는 기능 정리

- 구절 선택 바(`#selectBar`): 카드·책갈피·밑줄·메모 버튼을 뺐다. 전체·복사·구절 묵상·닫기만 남는다. `#selectHint` 문구에서 "공유"를 뺐다.
- 구절 보관함 섹션(`#verseShelfSection`)을 화면에서 없앴다. `js/verse-shelf.js`의 저장 함수(`addVerseShelf`, `persistVerseShelf` 등)는 그대로 두고, 표시 함수 `renderVerseShelf`만 화면이 없어졌음을 적는 no-op으로 바꿨다(호출부 이름 유지, a11y ghost-ID 검사 통과). `verseShelf_v1` 데이터는 건드리지 않았다.
- 관련 테스트(`test/notes-workflow.test.js`, `test/ui-smoke.spec.js` E2E)를 함께 고쳤다.

## 3. 순례 지도 → 범위별 진도 방식

- 한 줄 뱀 구조를 없앴다. `pilgrimMapPositions`·`pilgrimMapPath`와 뱀 SVG CSS(`.pilgrim-svg`·`.pilgrim-route`·`.pilgrim-traveled`·`.pilgrim-range`)를 지웠다. SVG·절대 위치·긴 대각선이 없다.
- 범위 8개(모세오경·역사서·시서와 지혜서·예언서·복음서·사도행전·서간·요한 묵시록)마다 카드: 범위 이름 + 시대 색 점 + 진행 막대 + "n/m권 읽음 · 다음 책" + 그 범위 책 점들을 한 줄에 나열. 읽은 책은 시대 색으로 채우고, 현재 읽는 책은 금색 테두리, 안 읽은 책은 옅게 보인다.
- 점은 `button.pilgrim-dot` 20×20 원 그대로(흐름 안 배치). 점을 누르면 상세 카드·이어서 읽기로 간다(기존 동작 유지).
- 전체 이정표 문구("다음 이정표 · …")는 전체 기준 그대로 둔다. 진도 계산은 기존 `pilgrimBookDone`·`pilgrimBookState`·`chapterRead`를 쓴다(새 계산 로직 없음).

## 4. 홈 하단 순례 계획 제거

- `#homeHint`와 `#homePlanList`를 없앴다. `renderHomePlans()`와 `catchUpHtml()`을 지웠다(따라잡기 동작 `readBacklog`·`setCatchUp`·`skipBacklog`·`unskipPlan`은 읽기 화면에서 쓰므로 남겼다).
- 히어로 버튼("순례의 길 걷기"/계획 없을 때 "순례 만들기"), 홈 한 줄 순례 문구, 오늘의 순례, 진행선은 그대로 둔다. 계획 데이터·계획 관리 기능(`renderSavedPlans`·`savePlan`·`deleteSavedPlan`)은 건드리지 않았다.

## 5. 순례 만들기 단순화

- 범위/순서 선택은 전체통독(`all`)과 연대순 통독(`chrono`) 두 가지만 남겼다. `ot`·`nt`·`psalms`·`gospels`·`custom`·`customBooks`는 만들기 화면 select에서 뺐다.
- 단, 이미 저장된 그 종류 계획이 그대로 보이고 읽히도록 `js/worker.js`의 분량 생성과 `js/plans-domain.js`·`js/plans-storage.js`의 라벨 맵은 건드리지 않았다. `custom`·`customBooks` 계획은 select에 숨은 옵션으로 남아 있어, 기존 계획을 열어 고칠 때 종류가 조용히 바뀌지 않는다.
- 시대 선택(12시대 체크박스, `#customPeriods`)은 만들기 화면에서 기본 숨김이다. 기존 `custom` 계획을 고칠 때만 보인다.
- 연대순 안내(`#chronoInfoCard`, "연대기별은 아래 12시대 핵심 본문만 포함합니다. 전체 73권이 아닙니다")는 기본 숨김, `chrono`·`custom` 선택 시에만 보인다. 연대순 동작(12시대 핵심 본문만, 전체 73권 아님)은 바꾸지 않았다.
- 기간 설정: "주일 제외" 버튼 오른쪽에 **기간 버튼**을 뒀다. 누르면 아래로 펼쳐지는 메뉴(아코디언)에 100일·40주간·1년·2년만 있다. 선택하면 `autoMode='days'`·`autoDays`가 그 값으로 들어가고(40주간=280일, 1년=365일, 2년=730일), 메뉴가 닫히고 선택값이 버튼에 보인다("기간 · 40주간"). 다른 일수 값이면 "기간 · N일", 일수 방식이 아니면 "기간"으로 보인다.
- 진행 방식·읽기 순서 버튼은 다음 줄로 내렸다.

## 6. 계획 종류별 지도

- 활성 계획의 종류에 따라 지도가 바뀐다(`pilgrimMapMode()`). `chrono`·`custom` 계획이면 연대순 지도, 그 외(`all`·`ot`·`nt`·없음 등)이면 범위별 지도(기본값)이다.
- 연대순 지도: `js/data.js`의 `periods`·`chronoRanges`를 그대로 써서 12시대를 순서대로 나열한다. 시대마다 시대 색 점 + 진행 막대 + "done/total장 읽음" + 시대 범위 라벨(예: "창세기 1–11장") + "다음 본문: 창세기 12장"과 이어서 읽기 버튼을 보여준다. `custom` 계획도 연대순 지도를 본다(판단 기록: 아래 참고).
- 연대순 진도는 누적 읽기 기록(`chapterRead`) 기준이다. 계획별 진도가 아니라 전체 읽기 기록을 쓴다(판단 기록: 아래 참고).
- 부제와 범례가 모드에 따라 바뀐다("73권 · 여덟 범위" / "12시대 · 핵심 본문"). `data.js`는 건드리지 않았다.

## 판단이 필요했던 부분

- `custom`(연대기별) 계획도 연대순 지도를 본다. `custom`은 12시대 중 고른 시대의 핵심 본문으로 읽는 방식이라 범위별 지도(73권 기준)보다 연대순 지도가 맞다고 봤다.
- 연대순 지도 진도는 계획별 진도가 아니라 누적 읽기 기록 기준이다. 기존 진도 함수(`chapterRead`)를 재사용하라는 경계(Logos.md)를 지켜서 새로 계산 로직을 만들지 않았다. 계획에 속한 본문만 따로 세는 방식이 필요하면 다음 단계에서 정해야 한다.
- 기존 `custom`·`customBooks` 계획을 고칠 때 종류 select에 숨은 옵션이 남아 있다. 종류를 바꾸지 않고 그대로 저장할 수 있게 한 것이고, 새로 만드는 계획은 `all`·`chrono`만 고를 수 있다.

## 바꾼 파일

- `index.html`, `css/app.css`
- `js/app.js`, `js/home.js`, `js/navigation.js`, `js/plans-ui.js`, `js/reader.js`, `js/stats.js`, `js/verse-shelf.js`
- `sw.js` (CACHE_VERSION v122), `.shell-hash.json`, `eslint.globals.json`, `package.json` (테스트 체인)
- 테스트: `test/malssumgil-step6-phone-map-create.test.js` (신규), `test/notes-workflow.test.js`, `test/malssumgil-step3-map.test.js`, `test/malssumgil-step3b-map-polish.test.js`, `test/malssumgil-step5-map-plan-fix.test.js`, `test/pilgrim-create.test.js`, `test/malssumgil-step2b-home-button.test.js`, `test/malssumgil-step4-vaults.test.js`, `test/ui-smoke.spec.js`
- 바꾸지 않은 것: `js/data.js`, `js/worker.js`, `js/plans-domain.js`, `js/plans-storage.js`, 저장 키, `verseShelf_v1` 데이터

## 검증

- `npm run lint` 통과, `npm run check:cache` 통과, 전체 `npm test` 통과(이 Linux VM에서는 `certificate-assets.test.js` 포함 전부 통과. Mac에서는 한글 NFD/NFC 기존 문제로 그 파일만 실패할 수 있으니 CI에서 확인해야 한다).
- Chromium 390px 실측 36개 검사 전부 통과(읽기·선택 바·범위 지도·연대순 지도·만들기·홈).
- E2E는 로컬에서 실행하지 않았다. CI에서 확인해야 한다(보관함 E2E·지도 E2E 포함).
