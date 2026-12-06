# 진단 2번 — axe 접근성 검사(A11Y-04)가 CI에서 실제로 실행되도록 (v129)

## 기준
- 저장소: https://github.com/homekipa72/logos
- 기준 커밋: 38ee013 (test-results 정리)
- CACHE_VERSION: v129-diagnosis-2-axe
- 변경 파일: 22개 (신규 1개 포함)

## 한 일
`@axe-core/playwright`를 개발 의존성으로 설치하고, A11Y-04 테스트의 skip 분기를
없앴다. axe가 없으면 테스트가 실패한다(건너뛰지 않는다). 깨끗한 CI에서 axe 검사가
한 번도 돌지 않고 성공하던 상태가 이제는 실제로 검사한다.

## axe가 찾은 위반과 고친 내용
처음 실행에서 라이트·다크 9개 화면에 색 대비 위반 763개(노드 수)가 나왔다.
서로 다른 규칙은 7가지뿐이라, 원인별로 고쳤다. critical·label·select-name
위반은 없었다.

| # | 위반 (테마/화면) | 원인 | 고친 내용 |
|---|---|---|---|
| 1 | 라이트/읽기: 글꼴 명조 버튼 흰 글자 2.67:1 | `.read-typebar .typebar-btn.on`이 금색 바탕에 흰 글자 | 글자색을 `var(--on-gold)`(짙은 글자)로 변경. 5.37:1. 다크는 기존 `!important` 규칙이 이미 어두운 바탕+흰 글자라 그대로 둔다 |
| 2 | 라이트·다크/증표함: 잠긴 카드 86장 × 4개 글자 | `.badge-card.locked{opacity:.62}`가 카드 전체(글자 포함)를 흐리게 함 | 카드 전체 흐림을 없앴다. 잠김 표시는 아이콘만 흐리게(기존 grayscale+opacity) 하고, 글자는 또렷하게 둔다. 테두리·개수 배지 없음으로도 구분된다 |
| 3 | 다크/증표함: 카드 바탕이 파랑 | 다크 전역 `button` 규칙이 `<button>`인 증표 카드까지 파란 배경으로 칠함 | 다크에서 `.badge-card` 바탕을 `var(--card)`로 되돌렸다 |
| 4 | 다크/안내: 안내 카드 8장 × 3개 글자 | 3번과 같은 원인(`.guide-topic-card`도 `<button>`) | 다크에서 `.guide-topic-card` 바탕을 `var(--card)`로 되돌렸다 |
| 5 | 다크/전 화면: 하단 내비 비활성 라벨 2.51–2.56:1 | 3번과 같은 원인(내비 버튼까지 파란 배경) | 다크에서 `.bottom-nav button` 배경을 투명하게 되돌렸다. 라벨은 내비 바탕(#0f141b) 위 7.23:1 |
| 6 | 다크/읽기: 이 장 완료 버튼 흰 글자 2.16:1 | `#btnMarkCh`가 `var(--navy)` 배경인데, 다크에서 `--navy`는 밝은 파랑(#8eb4dc) | 다크에서 기본 버튼 색(`--btn-primary-bg`/`--btn-primary-fg`, 6.11:1)으로 그린다 |
| 7 | 시대 이름 글자색(상세 카드) | JS가 시대 색(`data-era-color`)을 인라인 글자색으로 그린다. 라이트에서 역사서 3.30·예언서 2.77·복음서 2.42·은백 3.44, 다크에서 모세오경 3.26·지혜서 2.77로 기준 미달 | 기준에 못 미치는 시대만 테마에 맞는 밝기로 덮었다(라이트는 더 진하게, 다크는 더 밝게). 나머지 시대는 원래 색 그대로 둔다. 시대 색 표 자체(`PILGRIM_MAP_ROWS`)는 바꾸지 않았다 |

## 바뀐 파일
- `package.json`, `package-lock.json`: `@axe-core/playwright@4.14.1` 추가
  (`@playwright/test@1.65.2`와 호환. `playwright-core >= 1.0.0` 요구)
- `test/ui-smoke.spec.js`: A11Y-04 skip 분기 제거, 하드 require로 변경
- `css/buttons.css`: 글꼴 바 선택 버튼 글자색
- `css/theme.css`: 다크 증표·안내 카드 바탕, 이 장 완료 버튼, 하단 내비 버튼 배경
- `css/vaults.css`: 잠긴 증표 카드 전체 흐림 제거
- `css/cert-map.css`: 상세 카드 시대 이름 테마별 밝기 덮어쓰기
- `sw.js`: CACHE_VERSION v128 → v129 (CSS 정적 자산 변경)
- `.shell-hash.json`: check:cache 기록 갱신
- `test/contrast.test.js`: 글꼴 바 흰 글자·잠긴 카드 흐림 재발 방지 가드 추가
- `test/modular-4-css-split.test.js` 외 10개 테스트: CACHE_VERSION 핀 v128 → v129,
  합친 CSS SHA-256 핀을 v129 기준값으로 다시 고정 (원래 app.css와 바이트 동일성은
  v129에서 끝난다. 값 변경이 아니라 파일만 바뀌면 이 테스트가 잡는다)

## 검증
- `npm run lint` 통과 (globals 1270)
- `npm run check:cache` 통과 (v129, 기록 갱신)
- 전체 `npm test` 통과 (47개 Node 테스트 전부)
- `CI=true` 전체 E2E 33/34 통과. A11Y-04 단독 실행도 통과.
  실패 1개는 기존 문제(certificate-image: headless Chromium에서 다운로드
  파일명이 `logos-*.png`가 아니라 `download`로 나옴. Ubuntu CI에서는 통과함)
- 시대 이름 글자색 전수 확인(8개 시대 × 라이트·다크): 모두 4.5:1 이상
  (라이트 5.02–7.63, 다크 4.58–8.54)
