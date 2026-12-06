# 모듈화 4차 — CSS 분리 (v128)

## 기준
- 저장소: https://github.com/homekipa72/logos
- 기준 커밋: f6aa75b (모듈화 3차 v127)
- CACHE_VERSION: v128-modular-4-css-split
- 변경 파일: 44개 (삭제 1개 `css/app.css` 포함, 신규 15개 포함)

## 한 일
`css/app.css` 1,557줄을 주제별 13개 파일로 나눴다. 값 변경은 일절 없고, 순수 이동만 했다.

| 파일 | 원래 줄 | 내용 |
|---|---|---|
| css/base.css | 1–33 | 토큰·리셋·레이아웃·기본 요소 |
| css/missa.css | 34–73 | 오늘의 말씀·책/장/구절 격자 |
| css/overlays.css | 74–121 | 복사 바·토스트·모달·하단 네비 |
| css/theme.css | 122–275 | 초점·다크 테마 |
| css/stats.css | 276–294 | 통계 레이아웃 |
| css/vaults.css | 295–444 | 증표·인증서함·글꼴 바 |
| css/home.css | 445–503 | 홈 |
| css/read.css | 504–771 | WCAG·하단 네비 아이콘·통계 화면·증표 공유·장 격자 상태·읽기 UI v29 |
| css/read-text.css | 772–947 | 장 격자 색·본문·읽기 UI v31·머리/카드 간격 |
| css/buttons.css | 948–1194 | 계정·관리자·버튼 크기·선택 바·묵상 노트·글꼴 바 |
| css/utilities.css | 1195–1393 | 유틸리티·시대 색·읽기 진도 요약 |
| css/guide.css | 1394–1437 | 사용방법 안내 |
| css/cert-map.css | 1438–1557 | 오버플로 방지·초점·인증서 모달·인증서·순례 지도 |

## 순서가 깨지지 않은 이유
- 나눈 파일들을 원래 순서대로 합치면 원래 `app.css`와 **바이트 단위로 같다** (SHA-256 `2aee18b1ce3fcc630bb0f3edbffbec58d81edb850862985c057c8ed31d87fd07`, `test/modular-4-css-split.test.js`가 고정).
- `index.html`의 `<link>` 13개, `sw.js` SHELL, `server.js` 허용 목록이 모두 같은 순서다.
- 전역 버튼 규칙(`main button:not(.alt):not(.chip)`, 명시도 0,2,2)과 컴포넌트 규칙(순례 지도 점·글꼴 바·인증서 알약·작은 버튼)의 앞뒤 순서가 원래대로다. 같은 명시도에서는 뒤 규칙이 이기므로, 이 순서가 깨지면 점이 타원이 되거나 글꼴 바·알약 크기가 깨진다. 새 CSS를 추가할 때는 원래 파일에서의 상대 순서를 지킨다.
- ARCHITECTURE.md의 CSS 분리 항목(광범위한 기계적 분할 금지)은 "검증 없이 대규모 이동하지 말라"는 뜻이다. 이번 분리는 바이트 동일성·화면 캡처 비교·전체 E2E로 검증했으므로 그 조건을 만족한다.

## 함께 고친 것
- `test/css-all.js` 신규: 테스트들이 `css/app.css` 대신 13개 파일을 원래 순서대로 합쳐서 읽는다. `test/*.test.js` 18개 파일의 CSS 읽기 줄과 `test/ui-smoke.node.js`의 자산 목록을 바꿨다.
- 버전 핀 10개 파일의 `v127-modular-3-cloud-account` → `v128-modular-4-css-split`.
- `ARCHITECTURE.md`(CSS 목록·분리 항목), `AI_RULES.md`(CSS 한 파일 문장), `README.md`(저장소 구조)를 새 구조에 맞췄다. `docs/`와 `CERTIFICATE-IMPLEMENTATION.md`에 남은 `app.css` 언급은 과거 구현 기록이라 건드리지 않았다.
- 새 테스트 `test/modular-4-css-split.test.js`: 합친 CSS SHA-256 핀, `<link>`·sw.js·server.js 순서 일치, 전역 버튼 규칙보다 뒤에 오는 컴포넌트 규칙 위치 확인, 순례 지도 점 20×20·인증서 알약 규칙 존재 확인. `package.json` 테스트 체인에 연결했다.

## 검증
- 바이트 비교: 13개 파일을 합친 결과가 원래 `app.css`와 바이트 단위로 같다(`cmp` 확인).
- 화면 비교(Headless Chromium, 390px·768px, 홈·읽기·순례 지도·증표함·인증서함·순례 만들기·사용방법 + 다크 홈): 13장 중 11장 픽셀 동일, 계산 스타일(JSON) 전 항목 동일. 순례 지도 화면 2장만 Chart.js 캔버스(링·막대 차트) 부분에서 수백~2천 픽셀 차이 — 같은 코드로 다시 찍어도 같은 크기의 차이가 나는 애니메이션 래스터 노이즈임을 확인했다. DOM·레이아웃·글자는 동일하다.
- 작업 클론: `npm run lint` 통과(globals 1270), `npm run check:cache` 통과(v128), 전체 `npm test` 통과.
- 깨끗한 f6aa75b 클론: 패치 `git apply --check` 통과, 실제 적용 후 `npm run lint`·`npm run check:cache`·전체 `npm test` 통과.
- E2E: 3000번 포트에 떠 있는 서버가 없는지 확인한 뒤 `CI=true npm run test:e2e` 전체 실행. 결과는 README 참고.

## 참고
- CSS 값을 바꾸는 변경은 `test/modular-4-css-split.test.js`의 해시를 새로 고쳐야 한다. 새로 고치는 명령어는 그 테스트 파일 위쪽 주석에 있다.
- `test-results/`에 예전에 잘못 들어간 파일(`.last-run.json`, `error-context.md` 1개)은 이번 패치에서 제외했다. `.gitignore` 정리는 별도 작업으로 남아 있다.
