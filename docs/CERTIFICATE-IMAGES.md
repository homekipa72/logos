# 인증서 디자인 이미지 연결

`certificates/` 아래 WebP 86장(1600×1600)을 증표와 1:1로 연결합니다. 증표 판정·발급·인증번호 규칙은 바뀌지 않았습니다.

## 연결

| 증표 | 이미지 | 장수 |
|---|---|---|
| 권별 `book_0`~`book_72` | `logos-books-*` 폴더(폴더 안 번호순 = 성경 권 순서) | 73 |
| 범위 `ot` `nt` `chrono` `pentateuch` `history` `wisdom` `prophets` `gospels` `acts` `epistles` `revelation` | `logos-range-certificates-era` | 11 |
| `all`(성경 완독), `plans`(말씀의 길 완료) | `logos-final-certificates` | 2 |

연결 표는 `js/certificate-assets.js`이며, `test/certificate-assets.test.js`가 86개 연결·실제 파일·폴더 범위를 검사합니다.

## 값 칸 규격과 대체 동작

이미지 속 이름·날짜·인증번호는 시안용 샘플입니다. `CERT_IMAGE_LAYOUTS`에 규격이 있는 증표는 샘플 글자를 주변 배경색으로 덮고(`cover`) 같은 자리에 실제 값을 그립니다.

- **규격 있음(2종)**: `all`, `plans`. 이 둘은 이미지 인증서로 발급·저장·공유됩니다.
- **규격 없음(84종)**: 권별 73 + 범위 11. 하단 배치(이름·날짜·인증번호의 위치, 라벨 칩, 리본, 인장)가 장마다 달라서 한 규격으로 덮을 수 없습니다. 이 증표들은 기존 코드 렌더링 인증서(`renderBadgeShareCanvas`)로 발급되고, 화면에는 이미지 윗부분(제목·문양·구절)만 보여 줍니다.
- 이미지를 불러오지 못해도 같은 방식으로 기본 인증서로 대체되므로 미리보기 `src`가 비는 일이 없습니다.

### 규격 추가 방법
`CERT_IMAGE_LAYOUTS`에 증표 id로 항목을 추가하면 곧바로 이미지 인증서로 바뀝니다.

```js
book_0: {fields:[
  {kind:'name', cover:[x,y,w,h], x:, y:, align:'center', size:40, weight:600, ink:'#e8f7f4', maxW:360},
  {kind:'date', fmt:'dot', cover:[...], ...},
  {kind:'no',   wrap:true, cover:[...], ...}
]}
```
- `cover`: 샘플 글자 전체를 덮는 사각형(1600 기준). 라벨 칩·인장·테두리는 건드리지 않게 값 글자만 덮습니다.
- `kind`: `name` `date` `no` `period` `planName` `footer`. `fmt`: `dot`(2026.12.03) / `kr`(2026년 12월 3일). `wrap`: 하이픈 기준 두 줄.
- 글자가 `maxW`를 넘으면 최소 45%까지 줄이고 그래도 넘으면 말줄임표를 붙입니다.
- 가장 깔끔한 방법은 값 자리를 비운 배경 이미지로 다시 만들고 `cover`를 그 칸 크기로 잡는 것입니다.

## 표시값 출처

- 이름: 입력한 성명 + 세례명(있으면). 완독 날짜: 인증서 기록의 `completedAt`. 인증번호: 기존 `LOG-…` 번호 전체(길어서 칸에 맞게 줄이거나 두 줄로 표시).
- 말씀의 길 완료: 계획 이름·시작일은 증표 수여 시 `badgeAwards.plans.lastPlan`에 남기고, 없으면 가장 최근 완료 계획(`completedPlans`)을 씁니다. 발급 후에는 인증서 기록(`planName`, `periodStart`)에 고정됩니다.
- 성경 완독 통독 기간: 읽음 기록에는 날짜가 없어서, 앱에 기록된 첫 권별 증표 수여일부터 완독일까지로 표시합니다. 기록이 없으면 `—`입니다.

## 서비스 워커·서버

- `server.js`: `/certificates/<logos-폴더>/<번호-이름>.webp`만 허용(디코딩 후 정규식 검사, 경로 이동 차단).
- `sw.js`: 86장(약 27MB)은 미리 받지 않고 최종 2장만 `SHELL`에 넣었습니다. 나머지는 열람할 때 캐시됩니다. 이미지를 바꾸면 `CACHE_VERSION`을 올리세요.

## 이미지 문구 확인 필요

이미지에 박힌 고정 문구 중 일부는 `CERTIFICATE-IMPLEMENTATION.md`의 원칙(공식 교회 인증서로 표시하지 않음)과 맞지 않습니다. 예: 「LOGOS · 성경 완독 인증 시스템 · 공식 인증」, 「LOGOS 인증위원회」, 「본 증서는 LOGOS가 주관하는 …」, 「LOGOS 교육연구소」. 규격이 있는 `plans`의 하단 문구는 「LOGOS 말씀의 길 · 날짜 발행」으로 바꿔 그립니다.
