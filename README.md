# Logos

한국천주교주교회의 공식 성경 본문을 연동한 **가톨릭 성경 통독** 웹앱입니다. 홈 화면에 추가하면 앱처럼 설치해 쓸 수 있습니다(PWA).

## 목차

- [주요 기능](#주요-기능)
- [저장소 구조](#저장소-구조)
- [클라이언트 JS 구성](#클라이언트-js-구성)
- [로컬 실행](#로컬-실행)
- [데이터 보관과 백업](#데이터-보관과-백업)
- [API](#api)
- [테스트](#테스트)
- [선택적 계정 및 관리자 기능](#선택적-계정-및-관리자-기능)
- [보안 헤더](#보안-헤더)
- [문서 안내](#문서-안내)

## 주요 기능

- **장·절 읽음 기록** — 절을 눌러 표시, 장 단위 완료 처리. 시편은 **편**으로 표기
- **말씀의 길 (1개)** — 이름·범위·시작일·기간 설정 및 **편집·삭제**. 범위: 전체통독 · 연대기별(12시대 핵심 본문) · 구약·신약·복음서·시편 · 개별 선택. 기간: 총 일수 · 하루 분량 · 종료일, **주일 제외** 옵션. 여유 모드는 가장 오래된 미완료 일정부터 이어 배정하며 예상 종료일을 자동 연장
- **밀린 분량 처리** — 지난 일정 중 못 읽은 장을 홈 카드에 알려 줍니다. 밀린 분량 읽기, 건너뛰기(되돌리기 가능), 남은 기간에 다시 배분 중에서 고를 수 있고, 계획별로 "밀리면 자동 재배분" 방식을 켤 수 있습니다
- **오늘의 말씀 (매일미사)** — 가톨릭인터넷 굿뉴스 매일미사 연결. 날짜 선택·이전/다음 이동. 본문은 오프라인 저장하지 않음
- **구절 복사** — 성경 읽기 화면에서 **구절 선택** 모드로 절을 골라 "창세기 1,1-3.5" 같은 출처와 함께 복사합니다. 선택 바의 **절 번호** 체크로 번호 포함 여부를 정하고, 각주 번호는 제외합니다
- **구절 보관함** — 같은 구절 선택 바에서 **책갈피·밑줄·메모**로 저장하고, 노트 화면의 보관함에서 검색·종류 필터·삭제를 합니다
- **오늘의 묵상** — 홈의 **오늘의 묵상 작성**에서 노트 화면으로 이동해 한 줄을 기록합니다. 노트 공유 카드에는 연속 기록 일수가 표시됩니다
- **묵상 노트** — 수정 · 검색 · 정렬(최신/수정일/오래된순) · 오늘의 묵상/구절 묵상 필터, 날짜별 묶음
- **말씀 알림** — 말씀의 길 날짜별 분량을 캘린더 파일(.ics)로 내보내 정해진 시각에 알림 (아래 참고)
- **공유 카드** — 말씀 카드(선택한 절) · 묵상 카드 · 진도 카드를 이미지로 저장·공유 (남색/아이보리/초록)
- **읽기 설정** — 글꼴, 글자 크기(14~32px), 줄 간격(4단계), 각주 번호 숨기기
- **오프라인** — 본문은 장 단위로 IndexedDB에 저장, 앱 화면은 서비스 워커가 캐시
- **진도 시각화** — Chart.js 차트, Web Worker 비동기 집계. 계획별 진도와 전체 누적 기록 구분
- **백업·기기 이동** — JSON 파일 또는 동기화 코드. 가져오기 전 확인창 + 현재 데이터 자동 보관
- **사용방법 가이드** — 홈 버튼이나 메뉴에서 언제든 말씀의 길·성경 읽기·매일미사·묵상·인증·통계·백업·환경 설정의 단계별 안내를 열 수 있습니다. 시작 팝업(환영 안내)은 9단계에서 삭제됐습니다

본문 출처: [한국천주교주교회의 성경](https://bible.cbck.or.kr/Knb)  
매일미사 출처: [가톨릭인터넷 굿뉴스 매일미사](https://maria.catholic.or.kr/mobile/missa/missa_list.asp)

> 연대기별 통독은 12시대 **핵심 본문**만 포함하며 전체 73권이 아닙니다. 전체 통독은 범위에서 「전체통독」을 선택하세요.  
> 성경·매일미사 원문의 저작권과 이용 범위는 각 제공처 약관을 확인하세요.

## 저장소 구조

```text
logos/
├── index.html                  # 프론트엔드 셸
├── css/                        # 스타일 13개 파일(모듈화 4차, 원래 app.css 순서대로 로드)
├── js/
│   ├── storage.js              # localStorage 안전 래퍼·테마
│   ├── settings-domain.js      # 설정 규칙(테마·글꼴·크기·줄 간격)
│   ├── settings-ui.js          # 환경 설정 UI·설정 적용
│   ├── cloud-core.js           # 계정·동기화 공유 상태·상수·도우미
│   ├── cloud-sync.js           # Supabase 동기화(수집·병합·적용·재시도)
│   ├── cloud-auth.js           # Supabase 인증(세션·역할·로그인·탈퇴)
│   ├── cloud-admin.js          # 관리자 대시보드(가입자·오류 기록)
│   ├── cloud-account.js        # 계정 UI·초기화·window.cloudAccount 공개 API
│   ├── data.js                 # 성경 책 목록·연대기 데이터
│   ├── extract-verses.js       # 절 추출 공통 로직(브라우저·Node 공용)
│   ├── bible-content.js        # 성경 본문 API 요청·IndexedDB 캐시
│   ├── certificate-assets.js   # 증표 ↔ 인증서 이미지 연결·값 칸 규격
│   ├── certificate-render.js   # 인증서 이미지 위에 실제 값 그리기(캔버스)
│   ├── badge-definitions.js    # 증표 정의·분류
│   ├── badge-progress.js       # 증표 판정·수여
│   ├── certificate-issue.js    # 인증서 발급·미리보기
│   ├── certificate-vault.js    # 인증서함·모달
│   ├── certificate-share.js    # 인증서 공유·저장
│   ├── cert-admin.js           # 인증번호 관리(관리자 전용 화면)
│   ├── plans-domain.js         # 말씀의 길 일정·진도 계산
│   ├── plans-storage.js        # 계획 상태·저장·아카이브
│   ├── plans-ui.js             # 계획 화면 UI
│   ├── reader.js               # 성경 본문 읽기
│   ├── missa.js                # 매일미사
│   ├── backup.js               # 백업·복원
│   ├── notes-domain.js         # 묵상 분류·검색·정렬(순수 계산)
│   ├── notes.js                # 묵상 노트·구절 기록
│   ├── cards.js                # 공유 카드
│   ├── calendar.js             # ICS 말씀 알림
│   ├── worker.js               # 진도 Web Worker
│   ├── stats.js                # 통계 차트
│   ├── guide.js                # 사용방법 홈·8개 가이드·화면 연결
│   ├── navigation.js           # 화면 전환(view)·제목·초점·하단 네비
│   ├── dialogs.js              # 알림·확인 대화상자
│   ├── verse-selection.js      # 구절 선택 모드·선택 바
│   ├── verse-shelf.js          # 구절 보관함(책갈피·밑줄·메모)
│   ├── verse-note.js           # 구절 묵상 입력·저장
│   ├── home.js                 # 홈 화면
│   ├── read-preview.js         # 읽기 화면 미리보기
│   ├── pwa-install.js          # PWA 앱 설치
│   └── app.js                  # 초기화 조정자·이벤트 위임(ACTIONS)·첫 페인트
├── test/                       # Node 단위 테스트·Playwright E2E
├── docs/
│   ├── README.md               # 문서 인덱스
│   ├── LOGOS_GUIDE_IMPLEMENTATION.md
│   ├── LOGOS_GUIDE_FRONTEND_API_TESTS.md
│   └── REFACTOR-PLANS.md
├── api/
│   ├── bible.js                # 성경 HTML 프록시
│   ├── missa.js                # 매일미사 목록·본문
│   ├── _cache.js               # 메모리 캐시·요청 제한
│   ├── config.js               # Supabase 공개 설정
│   └── account-delete.js       # 회원 탈퇴(서버 전용)
├── scripts/check-cache.js      # CACHE_VERSION 점검
├── .github/workflows/ci.yml    # 단위·E2E 테스트
├── .env.example                # Supabase 환경변수 예시
├── .gitignore
├── sw.js                       # 서비스 워커
├── manifest.webmanifest        # PWA 설치 정보
├── icons/                      # 앱 아이콘
├── supabase-schema.sql         # Supabase 테이블·RLS
├── playwright.config.js
├── eslint.config.js
├── eslint.globals.json
├── svgo.config.js
├── server.js
├── Dockerfile
├── package.json
├── vercel.json
├── README.md
├── README-ACCOUNT-SETUP.md
└── TODO.md
```

> `bible.js`, `missa.js`는 반드시 `api/` 폴더 안에 있어야 `/api/bible`, `/api/missa`로 동작합니다.


## 클라이언트 JS 구성

| 파일 | 역할 |
|------|------|
| `js/storage.js` | localStorage 래퍼 |
| `js/settings-domain.js` | 설정 규칙(테마·글꼴·크기·줄 간격) |
| `js/settings-ui.js` | 환경 설정 UI·설정 적용 |
| `js/cloud-core.js` | 계정·동기화 공유 상태·상수·도우미 |
| `js/cloud-sync.js` | Supabase 동기화(수집·병합·적용·재시도) |
| `js/cloud-auth.js` | Supabase 인증(세션·역할·로그인·탈퇴) |
| `js/cloud-admin.js` | 관리자 대시보드(가입자·오류 기록) |
| `js/cloud-account.js` | 계정 UI·초기화·공개 API |
| `js/data.js` | 책·연대 등 정적 데이터 |
| `js/extract-verses.js` | 절 추출 (브라우저·Node 공용) |
| `js/bible-content.js` | 성경 본문 API 요청·IndexedDB 캐시 |
| `js/certificate-assets.js` | 증표 ↔ 인증서 이미지 연결·값 칸 규격 |
| `js/certificate-render.js` | 인증서 이미지 위에 실제 값 그리기 |
| `js/badge-definitions.js` | 증표 정의·분류 |
| `js/badge-progress.js` | 증표 판정·수여 |
| `js/certificate-issue.js` | 인증서 발급·미리보기 |
| `js/certificate-vault.js` | 인증서함·모달 |
| `js/certificate-share.js` | 인증서 공유·저장 |
| `js/cert-admin.js` | 인증번호 관리(관리자 전용) |
| `js/plans-domain.js` | 통독 일정·진도 **도메인 계산** |
| `js/plans-storage.js` | 계획 상태·영속화·아카이브 |
| `js/plans-ui.js` | 계획 화면 **UI** |
| `js/reader.js` | 성경 본문 읽기 |
| `js/missa.js` | 매일미사 |
| `js/backup.js` | 백업·복원 |
| `js/notes-domain.js` | 묵상 분류·검색·정렬(순수 계산) |
| `js/notes.js` | 묵상·구절 선택 |
| `js/cards.js` | 공유 카드 |
| `js/calendar.js` | ICS 말씀 알림 |
| `js/worker.js` | 진도 Web Worker |
| `js/stats.js` | 통계·Chart.js |
| `js/guide.js` | 사용방법 홈·단계별 가이드·기존 앱 화면 연결 |
| `js/navigation.js` | 화면 전환(view)·제목·초점 |
| `js/dialogs.js` | 알림·확인 대화상자 |
| `js/verse-selection.js` | 구절 선택 모드·선택 바 |
| `js/verse-shelf.js` | 구절 보관함 |
| `js/verse-note.js` | 구절 묵상 입력·저장 |
| `js/home.js` | 홈 화면 |
| `js/read-preview.js` | 읽기 화면 미리보기 |
| `js/pwa-install.js` | PWA 앱 설치 |
| `js/app.js` | 초기화 조정자·이벤트 위임(ACTIONS)·첫 페인트 |

파일별 역할·의존·테스트·수정 경계는 [`MODULES.md`](MODULES.md)가 정본입니다. `js/onboarding.js`(첫 시작 환영 안내)는 9단계에서 삭제됐습니다.

로드 순서는 `index.html`의 `<script defer>` 순서를 따릅니다. Chart.js는 `js/vendor/chart.umd.min.js`에, 로그인·동기화에 쓰는 supabase-js는 `js/vendor/supabase.umd.js`에 로컬로 둡니다. CSP는 외부 CDN을 허용하지 않으므로 `supabase.umd.js`가 없으면 로그인·동기화가 동작하지 않습니다. 만드는 법은 `README-ACCOUNT-SETUP.md`의 **로컬 테스트** 절을 참고하세요.

문서 인덱스는 `docs/README.md`에 있습니다. 사용방법은 기존 `data-v` 화면 전환과 `data-action` 위임을 재사용합니다. 이 기능은 자체 서버 API를 추가하지 않고 기존 화면에 연결합니다. 시작 팝업(환영 안내)은 9단계에서 삭제됐고, 사용방법은 홈 버튼·메뉴에서 엽니다. 자세한 범위·컴포넌트·테스트 조건은 `docs/LOGOS_GUIDE_IMPLEMENTATION.md`와 `docs/LOGOS_GUIDE_FRONTEND_API_TESTS.md`를 참고하세요.

## GitHub에 올리기

```bash
cd logos-main
git init
git add .
git commit -m "Logos: 백업 안전장치, API 타임아웃/캐시, 문서 정리"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/logos.git
git push -u origin main
```

`YOUR_USERNAME`과 저장소 이름은 본인 계정에 맞게 바꾸세요. 이미 올린 저장소라면 `git add . && git commit && git push`만 하면 됩니다.

## Vercel 배포

### 방법 A — 대시보드 (추천)

1. [vercel.com](https://vercel.com) 로그인
2. **Add New Project** → GitHub 저장소 연결
3. Framework Preset: **Other** (또는 기본값 유지)
4. Root Directory: 저장소 루트
5. **Deploy**

### 방법 B — CLI

```bash
npm i -g vercel
vercel login
vercel        # 미리보기
vercel --prod # 프로덕션
```


## 요청 제한과 `TRUST_PROXY`

API(`api/_cache.js`)는 IP당 요청 횟수를 제한합니다.

| 환경 | 권장 설정 |
|------|-----------|
| **Vercel** | 설정 불필요. `VERCEL` 환경이 있으면 플랫폼 헤더를 신뢰합니다. |
| **Docker + nginx 등 리버스 프록시** | `TRUST_PROXY=1` 필요. 없으면 모든 사용자가 프록시 IP 하나로 집계되어 제한을 나눠 씁니다. |
| **직접 Node 노출** | `TRUST_PROXY`를 켜지 마세요. 클라이언트가 `X-Forwarded-For`를 위조할 수 있습니다. |

```bash
# Docker / 자체 서버 예시
TRUST_PROXY=1 node server.js
```

`TRUST_PROXY=1`일 때 `X-Forwarded-For`의 **가장 왼쪽** 값을 클라이언트 IP로 씁니다. nginx가 `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`처럼 **덧붙이기**만 하면, 원 요청에 위조 값을 넣을 수 있으므로 프록시에서 헤더를 덮어쓰거나 신뢰 홉 수를 제한하는 구성을 권장합니다.

## 로컬 실행

API(`/api/bible`, `/api/missa`)가 필요하므로 `index.html`만 열면 본문·매일미사 불러오기가 동작하지 않습니다.

Node.js 24 이상(`package.json`의 `engines` 기준)에서 별도 패키지 설치 없이 실행할 수 있습니다.

```bash
npm start
```

브라우저에서 `http://localhost:3000` 접속. (서비스 워커는 `localhost`와 `https`에서만 동작합니다.)  
Vercel CLI 환경을 사용하려면 `vercel dev` 또는 `npm run dev:vercel`을 실행할 수 있습니다.

## 앱처럼 설치하기 (PWA)

- **아이폰·아이패드**: Safari에서 열기 → 공유 버튼 → **홈 화면에 추가**
- **안드로이드·크롬**: 주소창의 설치 아이콘 또는 메뉴 → **앱 설치**
- 처음 한 번 인터넷에 연결해 열어 두면 이후 앱 화면은 오프라인에서도 열립니다. 성경 본문은 **한 번 읽은 장**(또는 성경 읽기 화면의 미리받기 버튼으로 받아 둔 책)만 오프라인에서 볼 수 있습니다.

### 앱 파일을 수정한 뒤 배포할 때

`sw.js` 맨 위의 `CACHE_VERSION`(`'v1'` → `'v2'` …)을 올리면 이전 캐시가 정리되고 새 파일이 반영됩니다. 올리지 않아도 화면 이동 시 네트워크 우선으로 가져오지만, 아이콘·정적 파일은 한 번 더 열어야 갱신될 수 있습니다. 현재 버전은 `sw.js` 맨 위의 `CACHE_VERSION` 값을 확인하세요(`npm run check:cache`로도 출력됩니다).

## 말씀 알림 (캘린더)

**말씀의 길** 탭의 **말씀 알림** 카드에서 계획·알림 시각·미리 알림·범위를 고르고 **캘린더 파일 만들기**를 누릅니다. 모바일에서는 공유 시트가, 컴퓨터에서는 파일 다운로드가 열립니다. 파일을 열어 캘린더에 추가하면 매일 "Logos · 창세기 1–3장" 같은 알림이 울립니다.

- 앱 자체의 푸시 알림이 아니라 기기 캘린더의 알림을 이용합니다(서버가 필요 없음).
- 일정은 계획의 **원래 날짜 기준**입니다. 자동 재배분 방식으로 바꾼 계획도 알림은 원래 일정으로 만들어집니다.
- 같은 계획으로 다시 만들어 추가하면 대부분의 캘린더 앱에서 같은 날짜의 일정이 갱신됩니다.

## 데이터 보관과 백업

게스트 모드에서는 진도·노트·계획을 **브라우저 로컬 저장소**에 보관합니다. Supabase 계정을 선택적으로 연결하면 통독·묵상 기록을 기기 간 동기화할 수 있습니다. 계정을 연결하지 않았다면 기기를 바꾸거나 브라우저 데이터를 지우기 전에 **통독 기록 탭**에서 백업하세요.

저장소는 안전 래퍼(`store`)를 거칩니다. 사생활 보호 모드나 저장 공간 부족으로 저장이 막히면 앱은 멈추지 않고 그 화면에서만 임시로 기록하며, 안내 메시지를 한 번 띄웁니다. 저장된 값이 손상되어 읽을 수 없으면 기본값으로 시작하고, 손상된 원본은 `<키>__corrupt`로 따로 남겨 복구할 수 있게 합니다.  
웹 주소나 브라우저가 바뀌면 저장소가 분리되므로 이전 주소에서 JSON을 내보내고 새 주소에서 가져와야 합니다. JSON 백업에는 오프라인 성경 본문이 포함되지 않으므로 새 주소에서 필요한 장을 다시 불러오거나 내려받아야 합니다.

| 방법 | 설명 |
|------|------|
| JSON 내보내기 / 가져오기 | 파일로 저장해 다른 기기에서 불러오기 |
| 동기화 코드 | 코드를 복사해 다른 기기에 붙여 넣기 (계정 없이 수동 이동) |

가져오기·복원 전에 **확인창**을 띄우고, 현재 기기 데이터를 `recoveryBackup_v1`으로 자동 보관합니다. 문제가 있으면 통독 기록 화면의 **이전 데이터 내려받기**로 복구용 JSON을 받을 수 있습니다. 백업 형태가 맞지 않으면 적용하지 않습니다.

백업(v2)에 포함되는 항목은 다음과 같습니다.

- 읽은 절·장 기록(`chapterRead`, `verseRead`, `verseTotal`)
- 묵상 노트(수정·검색용 정보 포함)
- 말씀의 길 1개, 활성 계획, 계획별 마지막 읽은 위치
- 계획별 장·절 진행 상태(`planReadingState`)와 누적 읽기 기록(`cumulativeReading`)
- 완료 계획 아카이브(`completedPlans`)
- 구절 보관함(`verseShelf`)
- 배지 상태(`badgeAwards`, `badgeCompleteSnap`)
- 읽기 설정(글꼴·크기·줄 간격), 각주 숨김

이전 버전(v1) 백업 파일도 가져올 수 있습니다. v1에 없는 완료 계획 아카이브와 구절 보관함은 현재 기기의 값을 유지하며, 계획·읽기 설정도 현재 값을 그대로 둡니다.

## API

### 성경

`GET /api/bible?book={코드}&chapter={장}`

| 파라미터 | 예 | 설명 |
|----------|-----|------|
| book | `Gn`, `Ps`, `Mt` | CBCK 책 코드 |
| chapter | `1` | 장(시편은 편) 번호 |

응답: 해당 장 HTML. CDN 캐시 `s-maxage=86400`. 요청 타임아웃 12초. 서비스 워커는 이 경로를 가로채지 않으며, 앱이 받은 본문을 IndexedDB에 직접 저장합니다.

### 매일미사

`GET /api/missa?list=1` — 날짜 목록  
`GET /api/missa?date=YYYY-MM-DD` 또는 `?today=1` — 해당 날짜 본문

목록 `s-maxage=300`, 본문 `s-maxage=3600`. 요청 타임아웃 12초. CORS는 동일 출처만 허용합니다.

## 테스트

```bash
npm ci                # lockfile 기준 개발 의존성 설치
npx playwright install chromium # 첫 브라우저 테스트 전에 설치
npm test              # Node 단위·서버 스모크·접근성 마크업·색 대비 테스트 (scripts/run-tests.js 실행기)
npm run test:list     # 실행할 테스트 파일 목록 출력
npm run lint          # 클라이언트 JavaScript ESLint
npm run test:e2e      # Playwright 브라우저 테스트
npm run test:rls      # Supabase RLS 통합 테스트 (Postgres 필요, 없으면 건너뜀)
npm run test:rls:supabase # Auth 로그인 + PostgREST 경로를 포함한 RLS 테스트
npm run check:cache   # 정적 자산 변경 시 CACHE_VERSION 무결성 검사
npm run vendor:supabase # supabase-js 번들을 js/vendor/에 복사 (아래 참고)
```

배포 전 `npm run predeploy`가 단위 테스트와 캐시 버전 확인을 실행합니다. 앱 화면·CSS·JS를 수정했다면 `sw.js`의 `CACHE_VERSION`을 올리고 커밋하세요.

### 가이드 테스트 현황 (2026-12-06 기준)

`npm test`는 `scripts/run-tests.js` 실행기가 Node 단위·서버 스모크·접근성 마크업·색 대비 테스트를 순서대로 실행합니다. RLS 통합 테스트(`test/integration/rls.test.js`)는 DB가 필요해서 `npm test`에 포함되지 않고 `npm run test:rls`로 따로 돌립니다. 실행기는 실패해도 끝까지 돌린 뒤 요약을 보여주고, 실패가 하나라도 있으면 종료 코드 1로 끝냅니다. 새 테스트 파일을 추가하면 `scripts/run-tests.js`의 `TEST_FILES`에도 추가해야 합니다. 빼먹으면 실행기가 목록 불일치로 실패합니다. `test/vendor-supabase.test.js`는 `js/vendor/supabase.umd.js`가 있어야 통과하므로, 파일이 없으면 일부러 실패합니다(만드는 법: `npm install --no-save @supabase/supabase-js@2 && npm run vendor:supabase`). `A11Y-04`(axe)는 `@axe-core/playwright`가 devDependencies에 있고, 패키지가 없으면 실패합니다(건너뛰지 않습니다). Playwright E2E(`npm run test:e2e`)는 GitHub Actions CI에서 실행합니다. E2E-12는 아직 스펙에 없으므로, 통과 수가 12개 설계 시나리오 전체의 통과를 뜻하지 않습니다.

명세(`docs/LOGOS_GUIDE_FRONTEND_API_TESTS.md` §6) E2E 시나리오와 구현 현황:

| ID | 내용 | 현황 |
|---|---|---|
| E2E-01 | 사용방법 안내 → 오늘의 말씀·말씀의 길 시작하기 | 구현 — 표시·이동은 브라우저·단위 테스트(`test/guide.test.js`)가 검사. 시작 팝업(환영 안내)은 9단계에서 삭제됨 |
| E2E-02 | 오늘 하루 창 닫기 → 자정까지 숨김, 다음 날 재노출 | 삭제됨 — 시작 팝업(환영 안내)이 9단계에서 삭제됨 |
| E2E-03 | 사용방법 전체 보기 / 메뉴 접근 | 구현 — 메뉴 접근은 브라우저, 전체 보기는 단위 테스트가 검사 |
| E2E-04·05 | 8개 상세 표시와 기능 이동 | 구현 |
| E2E-06 | 목록·이전·다음 이동과 제목 초점 | 구현 |
| E2E-07 | 캡처 없음 대체 표시 | 구현 |
| E2E-08 | 320px 가로 스크롤 없음(하단 메뉴 포함) | 구현 |
| E2E-09 | 키보드(초점 이동·Tab 순환·ESC·초점 복귀) | 사용방법 화면 키보드 탐색 구현, 메뉴·목차의 전체 키보드 탐색은 미구현. 환영 안내는 9단계에서 삭제됨 |
| E2E-10 | 저장소 차단 | 구현 |
| E2E-11 | 오프라인 | 구현(API 대기 없음 확인은 앱 내부 화면 전환 기준) |
| E2E-12 | 기능 미지원(동기화 비활성) 안내 | 미구현 |

- `npm run deploy`는 `predeploy`로 단위 테스트와 캐시 버전 점검을 먼저 실행합니다. 점검 기준은 `.shell-hash.json`에 기록됩니다. 이 파일은 로컬 기준선이므로 팀 규칙에 따라 커밋 여부를 정하세요.
- GitHub Actions(`.github/workflows/ci.yml`)가 push·PR마다 `npm test`, `npm run lint`, `npm run test:e2e`를 실행합니다.

### RLS 통합 테스트

`npm run test:rls`는 실제 PostgreSQL에 `supabase-schema.sql`을 적용하고 두 명의
일반 사용자와 한 명의 관리자 계정으로 RLS 정책을 검증합니다. `service_role` 키는
쓰지 않습니다. 스키마가 Supabase 전용 `auth.users`·`auth.uid()`를 쓰므로 테스트가
먼저 최소한의 auth 스텁을 만듭니다. 로컬에서 돌리려면 Postgres를 띄우세요.

```bash
docker run --name logos-pg -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d postgres:16-alpine
DATABASE_URL=postgres://postgres:postgres@localhost:5432/postgres npm run test:rls
```

Postgres에 연결할 수 없으면 건너뜁니다(SKIP). GitHub Actions는 별도 `rls-integration`
잡에서 Postgres 서비스를 띄우고 `RLS_TEST_REQUIRE_DB=1`로 실행해 테스트가 실제로
돌았는지 보장합니다.

### Supabase Auth + PostgREST RLS 통합 테스트

`npm run test:rls:supabase`는 별도의 로컬 Supabase 스택이 필요합니다. Auth 관리 API로 임시 사용자를 만들고 비밀번호 로그인으로 받은 access token을 사용해 PostgREST를 호출합니다. 테이블과 관리자 RPC의 허용·차단 동작을 실제 Auth/JWT/API 경로에서 검증합니다. 서비스 역할 키는 임시 계정 생성·정리에만 사용하고, 권한 검증 요청에는 anon 키와 사용자 access token만 사용합니다. 테스트는 `SUPABASE_URL`과 `SUPABASE_DB_URL`이 loopback 주소가 아니면 실행을 거부하므로 운영 Supabase 프로젝트를 실수로 변경하지 않습니다.

전용 설정은 `supabase/config.toml`에 있습니다. 로컬에서 실행할 때는 Docker와 Supabase CLI가 필요합니다.

```bash
npx supabase@2 start
eval "$(npx supabase@2 status -o env --override-name api.url=SUPABASE_URL --override-name auth.service_role_key=SUPABASE_SERVICE_ROLE_KEY)"
npm run test:rls:supabase
npx supabase@2 stop --no-backup
```

테스트는 저장소의 `supabase-schema.sql`을 전용 로컬 DB에 적용합니다. GitHub Actions는 표준 PostgreSQL 테스트와 별도로 Supabase 로컬 스택을 시작해 이 테스트를 실행합니다.

## 참고

- 본문은 공식 사이트에서 **장 단위로 가져와** 기기에 저장합니다. 73권 일괄 탑재는 하지 않습니다.
- 운영 시 [한국천주교주교회의 성경](https://bible.cbck.or.kr/Knb) 및 [가톨릭인터넷 굿뉴스](https://maria.catholic.or.kr/) 이용 약관·승인 범위를 확인하세요.

## 문서 안내

- [`ARCHITECTURE.md`](ARCHITECTURE.md) — 전체 구조·기능 흐름·점진적 분리 전략
- [`MODULES.md`](MODULES.md) — 파일별 역할·의존·테스트·수정 가능 범위
- [`AI_RULES.md`](AI_RULES.md) — AI 코드 수정 범위·검증·변경 보고 규칙
- [`docs/README.md`](docs/README.md) — 문서 인덱스와 읽는 순서
- [`README-ACCOUNT-SETUP.md`](README-ACCOUNT-SETUP.md) — Supabase 계정·관리자 설정
- [`TODO.md`](TODO.md) — 남은 작업과 완료 이력
- [`docs/LOGOS_GUIDE_IMPLEMENTATION.md`](docs/LOGOS_GUIDE_IMPLEMENTATION.md) — 사용방법 가이드 구현 명세
- [`docs/LOGOS_GUIDE_FRONTEND_API_TESTS.md`](docs/LOGOS_GUIDE_FRONTEND_API_TESTS.md) — 가이드 컴포넌트·API·테스트 설계
- [`docs/REFACTOR-PLANS.md`](docs/REFACTOR-PLANS.md) — plans.js 분리 완료 기록

## 라이선스

이 저장소에는 별도의 `LICENSE` 파일이 없습니다. 코드 재배포·상업적 이용 전에는 저장소 소유자에게 이용 조건을 확인하세요. 성경 본문 저작권은 한국천주교주교회의에, 매일미사 콘텐츠 관련 권리는 해당 제공처에 있습니다.


## 선택적 계정 및 관리자 기능

자세한 Supabase 설정은 `README-ACCOUNT-SETUP.md`를 참고하세요. Supabase 환경변수가 없으면 기존 게스트 기능이 그대로 동작합니다. 로그인한 사용자의 통독 진도와 묵상 기록은 개인 계정에 동기화되며, 관리자 화면에는 가입·접속·활동 집계만 표시하고 묵상 본문은 노출하지 않습니다.

## 보안 헤더

- `server.js`와 `vercel.json`에서 강제 `Content-Security-Policy` 및 `X-Frame-Options: DENY`를 적용합니다. `script-src`와 `style-src`에 `'unsafe-inline'`은 허용하지 않습니다. 커스텀 Supabase 도메인을 사용하는 경우 `connect-src` 허용 목록도 함께 갱신해야 합니다.
- 요청 제한과 캐시 수명은 위의 [API](#api) 절을 참고하세요.

## 라이선스

앱 코드는 [MIT 라이선스](LICENSE)로 공개합니다. 성경 본문과 매일미사 콘텐츠는 각 권리자에게 있으며 MIT 라이선스 적용 대상이 아닙니다. 해당 콘텐츠의 이용은 제공처 약관을 따릅니다.
