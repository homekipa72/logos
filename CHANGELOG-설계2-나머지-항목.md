# CHANGELOG — 설계 2-나머지 항목 (1·2·3·4·6·7번 한꺼번에)

- **기준 커밋:** `374a1b0` (v138, 설계 2-5번 버그 수정)
- **새 캐시 버전:** `v139-design2-all-remaining`
- **설계 문서:** `logos-malssumgil-design-2-7-items.md` (7개 항목 마스터 설계도),
  `logos-malssumgil-design-2-1-plan-create.md` (1번 상세 실시 설계도)
- **범위:** 5번은 v138에 이미 있어 건드리지 않는다. 오늘의 말씀 로딩 속도
  진단·수정은 별도 건이라 포함하지 않는다.

## 1번 — 순례 만들기 범위 통합 (상세 설계도 기준)

- 1-1: 2번 항목 라벨 "범위/순서" → "범위" (`index.html`, `js/guide.js` 토픽 01 2단계).
- 1-2: 이름을 "연대순 통독"으로 통일. `planTypeLabel`의 `chrono`·`custom`,
  이관 이름 맵, 안내 카드 첫 문장·목록 제목을 "연대순 통독"으로 바꾼다.
  안내 카드 표시 조건은 `chrono||custom` 그대로 둔다 (상위 설계도의
  'chrono만으로 축소'안은 상세 설계도 §3.3에서 정정됨 — 새로 만들기에서는
  `custom`이 될 수 없어 실질적으로 `chrono`일 때만 보이고, 옛 `custom`
  계획 편집 시에도 안내가 필요하다).
- 1-3: 숨은 옵션(`custom`·`customBooks`)과 시대 고르기·개별 선택 패널,
  개별 선택 미리보기를 만들기 화면에서 삭제한다. 선택지는 전체통독·
  연대순 통독 2개만 남는다. 삭제한 함수: `renderRangePreview`,
  `renderPeriodChecks`, `toggleCustomPeriod`, `renderBookChecks`,
  `toggleCustomBook`, `selectAllCustomBooks`, `periodBookLabels`.
- 낡은 종류는 분량 생성(`plans-domain.js`·`worker.js`)·라벨·지도 종류
  판정을 남겨 읽기·이어 읽기·진도·지도·완료가 그대로 된다.
- 낡은 종류 편집은 (ii) 편집 시 전환: 확인창을 띄우고 `custom`→`chrono`,
  `ot`·`nt`·`psalms`·`gospels`·`customBooks`→`all`로 바꾸어 편집한다.
  취소하면 편집을 시작하지 않고 계획 데이터는 그대로 둔다.
- 숨은 옵션 삭제에 따른 빈 선택 상자 함정: `editSavedPlan`·`app.js` 첫
  진입·`backup.js` 복원 3곳에 값 가드(`setPlanTypeSelectValue`, 없는
  값이면 `all`)를 넣었다.

## 2번 — 날짜 시차 (안 A: 기기 로컬 기준, KST 폴백)

- `js/missa.js`: "오늘"을 기기 로컬 날짜(`missaLocalDate()`)로 직접
  `/api/missa?date=YYYY-MM-DD`로 요청한다. `missaDateIsStale()`도 기기
  날짜로 잰다. 로컬 날짜가 원문 목록에 없으면(404) `/api/missa?today=1`
  (KST)로 폴백하고, KST 날짜가 기기 날짜와 다를 때만 "한국 날짜 기준으로
  보여줍니다" 안내를 붙인다.
- `api/missa.js`: `?date=` 조회는 `findToday()`(원문 오늘 확인 요청)를
  건너뛴다. `today=1`·`?list=1` 때만 `findToday()`를 쓴다.
- 원문 목록 보관 기간 확인 (2026-12-06 직접 조회): 목록이 2026-12-06~
  12-26(21일분, KST 어제부터 +19일)을 포함한다. 기기 로컬 날짜는 통상
  목록에 있어 폴백은 예외 상황에서만 동작한다.

## 3번 — 앱 설치 (안 A + 안 C, 진단 화면 B는 범위 밖)

- `js/pwa-install.js` 전면 정리. 거절 뒤 수동 설치 안내를 자동으로 펼치고
  상태를 "브라우저 메뉴에서 직접 설치할 수 있습니다"로 바꾼다. 거절 뒤
  `refreshUi()`가 상태 문구를 덮지 않게 버튼만 비활성화한다.
- 브라우저별 맞춤 안내: 환경을 감지해 해당 안내만 보인다 (iOS Safari,
  안드로이드 Chrome·Edge·Samsung Internet·Firefox, 데스크톱
  Chrome·Edge·Brave, macOS Safari 17 이상 Dock에 추가, 데스크톱 Firefox는
  바로가기 안내). "다른 브라우저 안내 보기"로 전체를 펼칠 수 있다.
  `deferredPrompt`가 없을 때는 수동 안내를 처음부터 펼쳐 둔다.
- 인앱 브라우저 탈출 안내: 카카오톡·인스타그램·페이스북·라인·네이버·
  트위터 인앱 브라우저로 열면 배너와 "주소 복사하기" 버튼을 보인다.
- 설치됨 버튼 문구를 "이미 설치됨"에서 "앱으로 실행 중입니다"로 바꾼다.
  `pageshow`·`visibilitychange`에서 설치 가능 상태를 다시 확인한다.
- 설치 카드 주어 빠진 문구를 고친다 ("Logos를 홈 화면에 추가하면…").
- Chrome의 거절 후 재표시 억제(약 90일)는 브라우저 정책이라 코드로 바꿀
  수 없고, 수동 설치 안내로 우회한다. `userChoice` 결과는 저장하지 않는다.
- 설치 진단 화면(B)과 네이티브 래퍼(스토어 앱)는 이번 범위 밖이다.

## 4번 — 백업 상태 통합 (공유 표시기 안 A)

- `js/backup.js`에 `renderBackupStatus()`를 새로 만든다. 마지막 JSON 백업
  (이 기기 기준, 날짜·경과일·7일/30일 경고)과 마지막 클라우드 동기화 성공
  (계정 기준, 계정 모달과 같은 "마지막 성공" 형식)을 한 HTML로 만들어
  순례 지도 `#backupReminder`와 환경 설정 `#settingsBackupStatus` 두 곳에
  같이 그린다. 계정이 없으면 "계정을 연결하면 동기화 상태가 여기에
  보입니다" 한 줄을 보인다.
- 지도 카드에 "백업·동기화 설정으로 이동" 버튼을 넣는다
  (`gotoSettingsBackup`, 환경 설정의 백업 카드로 이동·스크롤).
- `#syncStatus`는 이름을 바꾸지 않고, 상태 표시가 아니라 동작 결과
  메시지(일회성)임을 주석으로 밝힌다. 계정 모달의 동기화 표시는 그대로
  두고, 형식을 공유 표시기와 맞춘다.
- `stats()`·환경 설정 진입·JSON 내보내기·계정 UI 갱신 때 공유 표시기를
  함께 갱신한다. `renderBackupReminder()`는 호환용 별칭으로 남긴다.

## 6번 — 영어 눈썹글 (없앤다, 권장안)

- 영어·라틴어 눈썹글 11개를 없앤다: `BIBLE READER`, `READING PLAN`,
  `LECTIO DIVINA`, `SIGNS ALONG THE WAY`, `YOUR JOURNEY`, `LOGOS GUIDE`,
  `PREFERENCES`, `ADMINISTRATION`, `CERTIFICATE NUMBERS`,
  `OPTIONAL ACCOUNT`, `VERSE MEDITATION` (계획 카드 미리보기의
  `READING PLAN` 포함). 가이드 kicker `LOGOS GUIDE`·`START HERE`·
  `EXPLORE LOGOS`와 라틴어 `VERBUM VITAE`도 없앤다.
- 한글 눈썹글 2개(매일미사, 순례의 증표)는 그대로 둔다. `Logos` 브랜드와
  기술 용어(`JSON`, `.ics`, `App`)도 그대로 둔다. H1은 건드리지 않는다.

## 7번 — 사용방법 → 말씀의 길 안내 (마지막에)

- 새 이름 "말씀의 길 안내"로 통일: 화면 H1, 가이드 홈 H2, 사이드·하단
  네비, 홈 버튼, 상세 뒤로 버튼("말씀의 길 안내 전체 보기"), 섹션 제목
  ("기능별 안내"), aria-label("말씀의 길 안내: …").
- 토픽 순서를 지금 흐름에 맞춘다: 01 순례 만들기 → 02 말씀의 길 걷기 →
  03 오늘의 말씀 → 04 나의 순례 지도 → 05 말씀의 길 인증 → 06 말씀의 길
  노트 → 07 기록 백업과 동기화 → 08 앱 설치와 환경 설정. 토픽 id와
  목적지는 그대로 둔다.
- 처음 시작 5단계: 순례 만들기 → 말씀의 길 걷기 → 오늘의 말씀 읽기 →
  나의 순례 지도 확인 → 말씀의 길 인증 보기.
- 다른 항목에서 바뀐 문구에 맞춘다: 01 2단계 "범위는…", 02 목적어
  "말씀의 길에 기록합니다", 03 날짜 기준 한 줄, 04 지도 단계 순서(지도 →
  진행 중 → 이번 주 요약·백업 상태 → 전체 누적 통계), 05 4단계
  "말씀의 길 걷기로 이동", 07 공유 표시기 설명, 08 설치 수동 경로 문구.
- 화면 캡처는 이번에 넣지 않는다 ("화면 캡처 준비 중" 그대로 둔다).

## 결정 사항 (README '결정 사항'에도 있음)

- 2번 날짜 기준: A (기기 로컬, 없을 때만 KST 폴백).
- 1-2 시대 고르기 패널: (a) 없앤다.
- 1-3 낡은 종류: (ii) 편집 시 전환 (확인창). 매핑표: `custom`→`chrono`,
  `ot`·`nt`·`psalms`·`gospels`·`customBooks`→`all`.
- 3-2 설치 안내 범위: A (브라우저별 맞춤 안내) + C (인앱 브라우저 탈출
  안내). B (설치 진단 화면)는 범위 밖.
- 6번 눈썹글: 없앤다. `VERBUM VITAE`도 없앤다 (엠블럼 이미지는 별개).
- 7번: 화면 제목·네비 모두 "말씀의 길 안내". 노트는 06(인증 뒤).
  화면 캡처는 이번에 넣지 않는다.

## 검증

- `npm run lint` 통과 (globals 1302).
- `npm run check:cache` 통과 (v139, 기록 갱신).
- `TZ=UTC npm test` 55/55 통과 (신규 `test/design2-all-remaining.test.js` 포함).
- `CI=true` E2E 40/41 통과. 실패 1개는 기존 로컬 문제
  (`test/certificate-image.spec.js`, headless Chromium 다운로드 파일명 —
  Ubuntu CI에서는 통과).
- 눈 확인 (Playwright, 390px): 순례 만들기(범위 2개·안내 카드),
  말씀의 길 안내 홈, 설치 카드(맞춤 안내 자동 펼침), 백업 상태 카드.
