# Logos 말씀의 길 인증 — 구현 메모

## 구현 범위

- 권별 증표: 가톨릭 성경 73권 각각을 독립적으로 판정하고 발급
- 범위별 증표: 구약, 신약, 오경, 역사서, 시서·지혜서, 예언서, 복음서, 사도행전, 서간, 요한 묵시록, 연대기, 통독 계획 완료
- 인증서 모달: 인증 이미지 미리보기, 인증자 이름·세례명 선택 입력
- 이미지 출력: 1080×1350 PNG
- 공유: Web Share API의 파일 공유를 우선 사용하고, 지원되지 않으면 PNG 저장으로 대체
- 인증번호: `LOG-YYYYMMDD-XXXXXX` 형식의 고유 번호 생성
- 기존 증표: 이전 버전에서 발급된 증표를 읽을 때 인증번호를 추가하는 호환 처리

## 완료 판정

기존 Logos 규칙을 그대로 사용합니다. 각 성경 권 또는 범위에 포함된 모든 장이 `chapterRead`에 완료로 기록되어야 합니다. 범위는 `js/badge-definitions.js`의 `BADGE_DEFS`, 개별 권은 `js/data.js`의 73권 목록을 기준으로 합니다.

## 개인정보 및 저장

- 인증자 이름과 세례명은 선택 사항입니다.
- 두 항목은 현재 브라우저의 로컬 저장소에 저장됩니다.
- 이름과 세례명은 클라우드 동기화나 통독 백업에 포함하지 않습니다.
- 인증번호는 현재 클라이언트에서 생성되는 식별자입니다. 서버에서 진위를 조회하는 공적 검증번호는 아닙니다.

## 인증의 성격

이 증표는 Logos 앱 안에서 개인의 통독 성취를 기념하는 자료입니다. 본당·교구 또는 교회 기관이 발급하는 공식 교회 인증서로 표시하지 않습니다.

## 변경 파일

- `js/certificate-issue.js`: 인증번호, 발급 메타데이터, 인증서 PNG 미리보기
- `js/certificate-vault.js`: 인증서함·모달
- `js/certificate-share.js`: 인증서 저장·공유
- `index.html`: 인증서 모달의 이미지 미리보기, 이름·세례명 입력, 저장·공유 버튼
- `css/app.css`: 모바일 대응 증표 미리보기와 입력 UI
- `sw.js`: 캐시 버전 `v46-certificate-share`
- `README.md`: 기능 및 개인정보 안내
- `test/badge-definitions.test.mjs`: 73권 및 범위별 권수·인증 유형 테스트

## 검증

다음 명령을 실행해 테스트했습니다.

```bash
node --check js/badge-definitions.js && node --check js/badge-progress.js && node --check js/certificate-issue.js && node --check js/certificate-vault.js && node --check js/certificate-share.js
npm test
npm run check:cache
```

모든 자동 테스트가 통과했습니다.


## 2차 개선: 말씀의 길 인증서 보관함

- 기존 `나의 증표함`은 유지하고 별도 탭 `인증서 보관함`을 추가했습니다.
- 발급 기록은 `pathCertificates_v1`에 별도 저장하며, 기존 `badgeAwards_v1` 기록은 최초 실행 시 보관함으로 이전합니다.
- 보관함의 인증서를 다시 열어 PNG 저장 및 모바일 공유를 할 수 있습니다.
- 전체 성경 완독은 월계 장식과 금박 테두리를 적용한 특별 인증서로 구분합니다.
- 메뉴 및 인증서 표기를 `말씀의 길 인증`으로 통일했습니다.
- 로컬 기기 저장 기반이며, 서버 검증·기기 간 인증서 동기화는 별도 기능입니다.


## 3차 개선: 디자인 이미지 연결

- 증표 86개와 WebP 인증서 이미지 86장을 연결했습니다(`js/certificate-assets.js`, `certificates/`).
- 성경 완독(`all`)·말씀의 길 완료(`plans`)는 이미지 위에 이름·날짜·기간·인증번호를 그려 발급·저장·공유합니다. 나머지 84종은 값 칸 규격이 없어 기존 코드 렌더링 인증서를 씁니다.
- 증표 상세·인증서함에서 디자인 이미지 윗부분을 보여 주고, 증표 ↔ 인증서를 서로 열 수 있습니다.
- 자세한 내용: `docs/CERTIFICATE-IMAGES.md`
