# Logos 아키텍처

## 목적과 기준

이 문서는 Logos 저장소의 **현재 구현**을 설명합니다. Logos는 한국천주교주교회의 가톨릭 성경 본문을 제공하는 PWA이며, 단일 HTML 셸과 브라우저 classic script 모듈을 사용합니다. 본 문서는 코드 이동을 완료했다는 뜻이 아니라, 기능별 수정과 점진적 분리를 위한 기준선입니다.

구현과 문서가 다르면 실제 코드·테스트·CI를 우선하고 이 문서를 갱신합니다. 현재 제공된 저장소는 프레임워크/번들러 없이 `index.html`, `css/app.css`, `js/*.js`를 직접 제공합니다.

## 큰 구조

```text
브라우저
├── index.html                 단일 앱 셸, 화면 section, DOM ID/data-action 계약
├── css/                       스타일 13개 파일(모듈화 4차, 원래 app.css 순서대로 로드)
│   ├── base.css               토큰·리셋·레이아웃·기본 요소
│   ├── missa.css              오늘의 말씀·책/장/구절 격자
│   ├── overlays.css           복사 바·토스트·모달·하단 네비
│   ├── theme.css              초점·다크 테마
│   ├── stats.css              통계 레이아웃
│   ├── vaults.css             증표·인증서함·글꼴 바
│   ├── home.css               홈
│   ├── read.css               읽기 화면 v29·장 격자 상태
│   ├── read-text.css          장 격자 색·본문·읽기 UI v31
│   ├── buttons.css            계정·관리자·버튼 크기·선택 바
│   ├── utilities.css          유틸리티·시대 색
│   ├── guide.css              사용방법 안내
│   └── cert-map.css           인증서·순례 지도
└── js/                        defer classic script (공유 전역 상태/API)
    ├── storage.js             안전한 로컬 저장소 래퍼
    ├── settings-domain.js     테마·읽기 표시 설정의 기본값·허용값·정규화 규칙
    ├── settings-ui.js         설정값 저장·화면 적용 및 읽기 표시 제어
    ├── data.js                가톨릭 성경 73권·시대 데이터
    ├── extract-verses.js      브라우저/Node 공용 성경 절 추출
    ├── bible-content.js       본문 API 요청·IndexedDB 장 캐시 orchestration
    ├── plans-*.js             말씀의 길 도메인·저장·UI
    ├── reader.js              성경 책/장 UI·본문 렌더·읽음 기록
    ├── notes-domain.js        묵상 분류·검색·정렬 규칙(순수 도메인 API)
    ├── notes.js / cards.js    묵상 UI·구절 보관·공유 카드
    ├── badge-definitions.js / badge-progress.js   증표 정의·판정·수여
    ├── certificate-assets.js / certificate-render.js   인증서 이미지 연결·값 그리기
    ├── certificate-issue.js / certificate-vault.js / certificate-share.js   인증서 발급·보관함·공유
    ├── cert-admin.js   인증번호 관리 화면(관리자 전용)
    ├── stats.js   통계
    ├── worker.js              통계·계획 계산·백업 문자열 Worker 작업
    ├── missa.js / guide.js    매일미사·사용 안내
    ├── cloud-core.js        계정·동기화 공유 상태·상수·저수준 도우미
    ├── cloud-sync.js        Supabase 동기화: 수집·세 갈래 병합·적용·재시도
    ├── cloud-auth.js        Supabase 인증: 세션·역할·로그인·닉네임·탈퇴
    ├── cloud-admin.js       관리자 대시보드
    ├── cloud-account.js     계정 UI·초기화·window.cloudAccount 공개 API
    ├── backup.js / calendar.js 백업·복원·캘린더 내보내기
    ├── navigation.js / dialogs.js   화면 전환·대화상자
    ├── verse-selection.js / verse-shelf.js / verse-note.js   구절 선택·보관함·묵상
    ├── home.js / read-preview.js   홈·읽기 미리보기
    ├── pwa-install.js   PWA 앱 설치
    └── app.js                 초기화 조정자·이벤트 위임(ACTIONS)·첫 페인트

서버 경계
├── api/*.js                   Vercel/Node API 라우트와 외부 원문 프록시
├── server.js                  로컬 HTTP 서버
├── sw.js                      정적 앱 자산 캐시 및 오프라인 셸
└── Supabase                   선택적 계정/동기화 저장소와 RLS
```

## 런타임 연결

### 화면과 이벤트

`index.html`은 `#home`, `#read`, `#plan`, `#notes`, `#badges`, `#stats`, `#missa`, `#guide`, `#settings` 등 화면을 한 문서 안에 둡니다. `navigation.js`의 `view()`가 화면 표시, 메뉴 상태, 제목, 초점을 조정합니다. 버튼과 입력은 주로 `data-action`, `data-change`, `data-input` 속성으로 선언되고 `app.js`의 위임 핸들러(ACTIONS)가 전역 함수에 연결합니다.

따라서 HTML의 ID/데이터 속성, `app.js`의 ACTIONS 이름, 모듈 함수명은 현재의 연결 계약입니다. 모듈의 이름이나 경로를 바꿀 때 이 연결 지점과 테스트를 함께 갱신해야 합니다.

### classic script 로드 순서

`index.html`의 `defer` 스크립트 순서는 현재 다음과 같습니다.

1. `storage.js`, `settings-domain.js`, `settings-ui.js`, `cloud-core.js`, `cloud-sync.js`, `cloud-auth.js`, `cloud-admin.js`, `cloud-account.js`, `data.js`, `extract-verses.js`, `bible-content.js`, `certificate-assets.js`, `certificate-render.js`
2. `badge-definitions.js`, `badge-progress.js`, `certificate-issue.js`, `certificate-vault.js`, `certificate-share.js`, `cert-admin.js`, `plans-domain.js`, `plans-storage.js`, `plans-ui.js`
3. `reader.js`, `missa.js`, `backup.js`, `notes-domain.js`, `notes.js`, `cards.js`, `calendar.js`
4. `worker.js`, `stats.js`, `guide.js`, `navigation.js`, `dialogs.js`, `verse-selection.js`, `verse-shelf.js`, `verse-note.js`, `home.js`, `read-preview.js`, `pwa-install.js`, `app.js`

외부 모듈 시스템을 사용하지 않으므로 모듈들은 `window`/전역 함수와 상태를 공유하고 선행 스크립트가 먼저 로드되어야 합니다. 특히 `app.js`는 초기화 조정자이므로 마지막 로드 원칙을 유지합니다. 순서 변경은 관련 화면 진입·복귀 및 초기 복구 테스트로 검증합니다.

### 대표 데이터 흐름

- **성경 읽기:** `navigation.js`가 `view('read')` 시 책/장 선택과 활성 계획을 준비하고 `reader.js`가 `bible-content.js`의 `BibleContent.getChapter()`를 호출합니다. 콘텐츠 모듈은 `/api/bible` 요청과 기존 IndexedDB 장 캐시(`logos-bible` v1 / `chapters`, `CBCK코드/장` 키)를 관리하며, 파싱 어댑터는 기존 공식 가톨릭 성경 파서를 사용합니다. `reader.js`는 반환된 절을 DOM에 표시하고 읽음·계획 상태를 기록합니다.
- **말씀의 길:** `plans-ui.js` 입력/렌더링 → `plans-domain.js` 일정·진도 계산 → `plans-storage.js` 지속 저장/완료 복구 순서가 기본 방향입니다. `reader.js`, `stats.js`, `calendar.js`도 이 계산 결과를 참조합니다.
- **환경 설정:** `settings-ui.js`가 `settings-domain.js`의 검증/정규화 규칙을 사용하고 기존 `storage.js`의 `store` 키(`themePref`, `fontFamily`, `fontSize`, `lineHeight`, `hideNotes`)로 유지합니다. 테마와 읽기 표시 스타일은 설정 UI 모듈이 적용하며, 성경 본문의 실제 절/각주 마크업과 렌더링은 계속 `reader.js`가 담당합니다. `app.js`는 초기화·이벤트 연결을, `navigation.js`는 화면 전환을 수행합니다.
- **묵상·구절 보관:** `reader.js`의 구절 선택 상태와 `notes.js`의 선택/노트 기능이 현재 성경 절 상태를 공유합니다. 묵상 분류·검색·필터·정렬 및 최근 구절 묵상 추출은 DOM·저장소 비의존 `notes-domain.js`가 제공하고, `notes.js`가 이를 호출합니다. `cards.js`가 노트나 구절의 공유 시각화를 수행합니다.
- **통계·인증:** `stats.js`가 읽음·계획·노트 상태를 집계하고 Chart.js를 갱신합니다. 무거운 계산은 `worker.js`를 사용하며 Worker 실패 시 동기 계산 경로가 있습니다. `badge-progress.js`는 읽음 상태 및 계획 진도를 기준으로 증표를 계산합니다.
- **계정·백업:** 게스트 기본 저장은 `storage.js`의 로컬 래퍼입니다. `backup.js`는 파일/동기화 코드 백업을 제공하고, 선택적 계정·동기화는 `cloud-core.js`/`cloud-sync.js`/`cloud-auth.js`/`cloud-admin.js`/`cloud-account.js`로 나뉩니다. 공유 상태는 `cloud-core.js`의 `cloudState` 객체 하나에 모으고, 동기화 허용 키(`SYNC_KEYS`)는 `cloud-core.js`에 둡니다. Supabase 설정이 없으면 게스트 기능을 유지해야 합니다.
- **원문 API:** `api/bible.js`, `api/missa.js`가 외부 공식/가톨릭 사이트를 프록시하며 입력 검증·캐시·요청 제한을 처리합니다. 브라우저 화면은 API 응답 JSON/HTML 계약에 의존합니다.

## 데이터와 호환성 경계

저장 구조는 하나가 아닙니다. 기능에 따라 localStorage 래퍼(`store`), 직접 키 JSON 상태, IndexedDB 본문 캐시, 선택적 Supabase 저장소가 구분됩니다. 책 인덱스, 장 번호, `verseKey`/캐시 키, 계획 객체 필드, 백업 버전, 동기화 허용 키는 기존 이용자 데이터와 호환되어야 합니다.

특히 다음 항목은 단순 UI 리팩터링으로 임의 변경하지 않습니다.

- `data.js`의 73권 순서/인덱스/장 수/CBCK 서버 코드
- 기본 읽음 키와 계획별 읽음 상태의 구분
- 백업 v1/v2 필드 호환 및 복구 스냅샷 순서
- `cloud-core.js`의 동기화 키 allowlist와 로그인 전환 시 재수화 순서
- `/api/bible`, `/api/missa`, Supabase 테이블/응답 계약
- 서비스 워커 캐시 버전과 정적 자산 목록

## 테스트와 배포 경계

GitHub Actions의 `.github/workflows/ci.yml`은 Node 24에서 `npm ci`, Supabase vendor 생성, `npm test`, `npm run lint`, `npm run check:cache`, Chromium 설치, `npm run test:e2e`를 실행합니다. `npm test`는 Node 단위·서버·정적 회귀 검사를 수행하고 `test/**/*.spec.js`는 Playwright E2E입니다.

모듈 분리 시 전용 단위 테스트를 추가하되 기존 전체 CI를 유지합니다. 설정 경계는 `test/settings-domain.test.js`, `test/settings-workflow.test.js`, 설정 브라우저 시나리오를 포함한 `test/ui-smoke.spec.js`가 검증합니다. 화면/API/CSS/JS 정적 자산 변경 시 `npm run check:cache` 지침에 따라 서비스 워커 캐시 버전 검토도 수행합니다.

## 점진적 개선 전략

1. **기준선과 규칙(이번 변경):** 현재 구조, 전역 연결, 저장/API 경계, 테스트 명령을 문서화합니다.
2. **JS 기능 경계 보강:** 이미 분리된 계획 모듈을 기준 패턴으로 삼고, 다른 기능은 한 기능씩 옮깁니다. 우선 함수/데이터 계약 테스트를 추가한 후 이동합니다.
3. **CSS 분리(완료, v128):** `css/app.css` 1,557줄을 주제별 13개 파일로 나눴다. 나눈 파일들을 원래 순서대로 합치면 원래 파일과 바이트 단위로 같다(순서·규칙·값 변경 없음, SHA-256 핀은 `test/modular-4-css-split.test.js`). 전역 버튼 규칙과 컴포넌트 규칙의 앞뒤 순서가 우선순위를 정하므로, 새 CSS를 추가할 때는 원래 파일에서의 상대 순서를 지키고 같은 파일·같은 자리 뒤쪽에 둔다. CSS 값을 바꾸는 변경은 분리 테스트의 해시를 새로 고쳐야 한다.
4. **모듈 테스트와 CI:** 기존 `npm test`, lint, cache 검사, E2E를 유지하면서 추출 모듈의 단위 테스트를 추가합니다. 필요한 경우에만 패키지 스크립트에 모듈 전용 명령을 등록하고 CI에 연결합니다.
5. **AI 부분 수정:** `AI_RULES.md`에 따라 요청 기능 및 의존 경계만 읽고 수정하며, 테스트와 변경 파일 사유를 기록합니다.

이 단계들은 계획이며, 체크리스트 완료와 테스트 결과 없이 미래 작업을 완료된 것으로 표시하지 않습니다.
