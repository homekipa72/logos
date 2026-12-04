# 변경 사항 — 정적 인증서 이미지 연결 (2026-12-03)

`logos-app-plan-certificate-link.zip`에 이어, 오늘 제작한 86장의 인증서 디자인을
앱의 `certificates/` 폴더에 넣고 보관함에서 보여주도록 연결했습니다.
이 zip에는 코드와 이미지 폴더가 함께 들어 있습니다.

## 바뀐 것

- `certificates/` 폴더 추가 (31MB)
  - WebP 원본 86장 (1600×1600, 품질 90, 합계 27.5MB)
  - `thumbs/` 썸네일 86장 (480×480, 품질 80, 장당 평균 31KB, 합계 2.6MB)
  - `index.json` 이미지 목록, `README-적용방법.md` 적용 안내
- `js/certificate-images.js` 추가 (생성 파일, 86개 연결)
  - `CERTIFICATE_IMAGE_MAP`: 증표 defId → 이미지 경로
    (권별 `book_0`~`book_72`, 범위 11개, 전체 `all`, 계획 `plans`)
  - `certificateImageForDef(def)`: 없으면 null
- `js/badges.js`: 보관함 카드에 디자인 썸네일 표시 (lazy loading).
  썸네일이 있으면 아이콘 대신 디자인이 나온다.
  폴더가 배포에 없으면 깨진 이미지는 숨기고 기존 카드만 보인다.
- `css/app.css`: `.certificate-vault-thumb` 스타일 추가
- `index.html`: `certificate-images.js` 스크립트 추가
- `server.js`: 로컬 서버가 `/certificates/` 아래 `.webp`·`.json`·`.md`·`.csv`를 제공.
  한글 파일명은 디코드 후 처리하고, `..` 경로 탈출은 차단하며, 없는 파일은 404를 돌려준다.
  (이전에는 없는 정적 파일이 500으로 나왔다 — 이것도 함께 고쳤다.)
- `sw.js`: `CACHE_VERSION`을 `v91-certificate-images-link`로 올림.
  `js/certificate-images.js`만 SHELL에 추가했고, 이미지 86장은 precache하지 않는다.
- `test/badge-definitions.test.mjs`: 86장 연결·파일 존재 테스트 추가
- `test/server-routes.test.js`: `/certificates/index.json`·WebP 200, 없는 파일 404 테스트 추가
- `docs/CERTIFICATE-SYSTEM.md`: 정적 이미지 연결 방식 설명 추가

## 검증

- `npm test` — 26개 테스트 모두 통과
- `npm run check:cache` — 통과 (`CACHE_VERSION=v91-certificate-images-link`)
- 로컬 서버 실측: `index.json` 200, 한글 이름 WebP 200 (image/webp),
  썸네일 200, 없는 파일 404, 경로 탈출 시도 404

## 확인 방법

1. `npm start`로 앱을 실행한다.
2. 인증(인증서함)에서 발급한 인증서를 연다. 카드에 해당 인증서 디자인이 썸네일로 보인다.
3. 카드를 누르면 기존처럼 캔버스 미리보기(이름·날짜·인증번호가 들어간 발급본)가 나온다.
4. Vercel 배포 시에는 `certificates/` 폴더가 프로젝트에 포함되어 있으면 그대로 제공된다.

## 참고

- 보관함 썸네일은 디자인 미리보기이다. 발급된 인증서 본인은 모달의 캔버스 이미지이며,
  저장·공유도 캔버스 이미지를 쓴다. 정적 이미지에는 시안용 샘플 문구가 박혀 있다.
- 목록에서는 썸네일만 불러오고, 원본(1600px)은 필요할 때만 불러오는 것이 원칙이다.
