# Logos 인증서 WebP 최적화본 — 적용 방법

## 1. 변환 결과 요약

| 항목 | PNG 원본 | WebP 변환본 |
|---|---|---|
| 파일 수 | 86장 | 86장 (동일) |
| 크기 | 모두 1600×1600 정사각형 | 모두 1600×1600 정사각형 (크기 유지) |
| 전체 용량 | 200.1MB | 27.0MB |
| 절감 | — | **173.1MB 절감, −86.5%** |
| 장당 평균 | 2.33MB (최소 1.31MB ~ 최대 3.95MB) | 321KB (최소 204KB ~ 최대 542KB) |
| 변환 설정 | — | WebP 손실 압축, 품질 90, method 6 |
| 투명 배경 | 없음 (86장 모두 RGB, 불투명) | 없음 (원본과 동일하게 불투명) |

- 폴더 구조와 파일명은 원본과 동일하게 유지했습니다. 달라진 것은 확장자뿐입니다. (`.png` → `.webp`)
- 예: `logos-books-pentateuch/01-창세기-청록.png` → `logos-books-pentateuch/01-창세기-청록.webp`
- 장별 변환 내역은 `변환-리포트.csv`를 참고하세요. (파일명, PNG 바이트, WebP 바이트, 비율%)

## 2. 품질·투명 배경 확인 결과

- **품질**: 품질 90으로 변환했습니다. 창세기 권별본과 성경 완독 인증본을 눈으로 확인한 결과, 제목·구절·회원 이름·인증번호 등 작은 글자까지 번짐 없이 선명합니다. 86장 전부를 다시 열어 디코딩·크기(1600×1600, RGB)를 검증했고 실패는 없었습니다.
- **투명 배경**: 원본 86장 모두 알파 채널이 없는 RGB 이미지입니다. 즉, 인증서 배경(네이비)은 그림의 일부이고 투명 영역이 없습니다. 따라서 WebP에도 투명도가 없습니다. **배경을 투명하게 만들어 다른 배경 위에 올리는 용도로는 쓸 수 없습니다.** 배경을 바꾸려면 인증서 자체를 다시 만들어야 합니다.
- **주의**: 이미지 속 회원 이름·날짜·인증번호는 여전히 시안용 샘플이 박혀 있습니다. 실제 서비스에서는 코드로 별도 렌더링해야 합니다.

## 3. LOGOS 앱에 적용하는 방법

### 3-1. 먼저 알아둘 점 — 앱에 정적 인증서 이미지 폴더가 없습니다

진단한 Logos 앱(`logos-main`)은 인증서를 정적 이미지 파일로 불러오지 않습니다. 인증서는 `js/badges.js`의 캔버스 렌더링으로 그 자리에서 만들고 PNG로 내려받습니다. 앱이 정적 이미지로 쓰는 경로는 `/icons/`(파비콘·앱 아이콘)뿐입니다. 그래서 아래 방법은 **정적 이미지로 인증서를 보여줄 때**(보관함 미리보기, 공유 이미지, 안내 화면 등) 쓰는 방식입니다. 기존 캔버스 발급 흐름을 바꾸지 않습니다.

### 3-2. 파일 배치

프로젝트 루트에 아래처럼 두세요. 앱의 `/icons/`와 같은 루트 상대 경로 방식입니다.

```text
logos-main/
  certificates/
    logos-books-pentateuch/
      01-창세기-청록.webp
      ...
    logos-books-history/
    logos-books-wisdom/
    logos-books-prophets/
    logos-books-gospels/
    logos-books-acts/
    logos-books-letters/
    logos-books-revelation/
    logos-range-certificates-era/
    logos-final-certificates/
```

### 3-3. 화면에 연결하기 (WebP + PNG 폴백)

구형 브라우저에서도 보이게 `<picture>`로 WebP를 먼저, PNG를 폴백으로 둡니다. PNG 원본은 기존 통합 zip(`logos-integrated-certificates.zip`)에 있습니다.

```html
<picture>
  <source srcset="/certificates/logos-books-pentateuch/01-창세기-청록.webp" type="image/webp">
  <img src="/certificates/logos-books-pentateuch/01-창세기-청록.png"
       alt="창세기 완독 인증" width="1600" height="1600" loading="lazy">
</picture>
```

- 목록·보관함처럼 한 화면에 여러 장을 띄울 때는 `loading="lazy"`를 붙이세요.
- JS에서 경로를 만들 때는 파일명만 바꾸면 됩니다.

```js
// 예: 권별 인증서 경로 만들기
const certPath = (folder, file) => `/certificates/${folder}/${file}.webp`;
certPath('logos-books-pentateuch', '01-창세기-청록');
// → /certificates/logos-books-pentateuch/01-창세기-청록.webp
```

### 3-3-1. 썸네일 — 목록에서는 작은 이미지, 열었을 때만 원본

이 zip에는 `thumbs/` 폴더에 86장의 썸네일도 들어 있습니다. 480×480, WebP 품질 80, 장당 평균 31KB(21~49KB), 86장 합계 2.6MB입니다. 증표함 목록처럼 여러 장을 한 번에 보여줄 때는 썸네일을 쓰고, 사용자가 한 장을 눌러 열었을 때만 1600px 원본을 불러오세요. 목록 전체를 내려받는 양이 27.5MB에서 2.6MB로 줄어듭니다.

```text
/certificates/thumbs/logos-books-pentateuch/01-창세기-청록.webp  (목록용)
/certificates/logos-books-pentateuch/01-창세기-청록.webp           (상세·공유용)
```

```html
<!-- 목록: 썸네일 + lazy loading -->
<img src="/certificates/thumbs/logos-books-pentateuch/01-창세기-청록.webp"
     alt="창세기 완독 인증" width="480" height="480" loading="lazy">
```

- 썸네일은 작은 글자가 깨져 보일 수 있으니, 상세 보기·공유·저장에는 쓰지 마세요. 원본(1600px)을 쓰세요.
- `thumbs/` 폴더 구조와 파일명은 원본과 동일합니다. 경로만 `thumbs/`가 앞에 붙습니다.

### 3-4. 서비스 워커 캐시 (`sw.js`)

- **86장 전부를 precache 목록(`SHELL`)에 넣지 마세요.** 27MB를 첫 방문에 다 받게 됩니다.
- 자주 쓰는 몇 장만 `SHELL`에 넣고, 나머지는 lazy loading으로 두세요. `sw.js`의 fetch 핸들러가 같은 출처 정적 파일을 캐시 우선으로 처리하므로, 한 번 본 이미지는 자동으로 캐시됩니다.
- 이미지를 추가·교체했다면 `CACHE_VERSION`을 올리세요. (현재 `v89-settings-workflow-cache`)

```js
// sw.js — 예시: 자주 쓰는 인증서만 precache
const CACHE_VERSION = 'v90-certificates-webp'; // 숫자/이름을 올려 이전 캐시를 정리
const SHELL = [
  // ...기존 항목...
  '/certificates/logos-final-certificates/01-성경-완독-인증.webp',
  '/certificates/logos-final-certificates/02-말씀의-길-완료-인증.webp',
];
```

### 3-5. 다운로드·공유 파일명

- 현재 앱은 공유·저장 시 `.png` 파일명으로 내보냅니다(`badges.js`, `cards.js`). 정적 WebP를 내려받게 할 때는 파일명을 `.webp`로 바꾸고 MIME 타입을 `image/webp`로 지정하세요. (카카오톡 등 일부 공유 대상은 WebP를 못 받을 수 있으니, 공유용은 PNG 원본을 함께 두는 것을 권장합니다.)

## 4. 이 zip의 구성

```text
logos-integrated-webp/
  logos-books-pentateuch/        5장
  logos-books-history/           16장
  logos-books-wisdom/            7장
  logos-books-prophets/          18장
  logos-books-gospels/           4장
  logos-books-acts/              1장
  logos-books-letters/           21장
  logos-books-revelation/        1장
  logos-range-certificates-era/  11장
  logos-final-certificates/      2장
  README-적용방법.md              이 파일
  변환-리포트.csv                 장별 변환 내역
```

- 권별 73장 + 범위별 시대색 11장 + 최종 2장 = 86장입니다.
