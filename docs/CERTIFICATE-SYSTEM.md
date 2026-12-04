# Logos 말씀의 길 인증서 체계

증표(badge)와 인증서(certificate)를 분리합니다. **증표 발급·판정 로직은 변경하지 않습니다.**

## 구분

| 종류 | 기준 | 디자인 톤 |
|------|------|-----------|
| 권별 인증서 | 가톨릭 성경 73권 각 권 완독 | 권명 중심 |
| 범위 인증서 | 오경·역사서·시서·예언서·복음서 등 범위 전체 본문 완독 | 여정·완성 |
| 전체 특별 인증서 | 73권 전체 | 월계·금박 강조 |

범위 인증은 권별 증표 개수 합산이 아니라 **해당 범위 장 단위 읽음**으로 판정합니다(기존 `isBadgeComplete`).

## 발급 원칙

1. 읽기 완료 → **증표만 자동** 수여(기존).
2. 인증서는 성명 입력 후 「인증서 발급」(세례명 선택).
3. 발급 레코드는 `immutable` — 수정하지 않고 **회차 재발급**만.
4. 고유 번호 `LOG-{B|R|G|P}-{SCOPE}-{YYYYMMDD}-{SEQ4}-{RAND4}-{CHK}` (예: `LOG-P-PLAN-20261203-0001-A3F2-K`).
5. PNG 1080×1080 정사각형 저장·모바일 이미지 공유.

## 말씀의 길 증표 · 인증서 연결

말씀의 길 계획이 100%가 되면 `checkBadgeAwards()`가 `plans` 증표를 수여하고, 그 증표에서 바로 **말씀의 길 완료 인증**을 발급받을 수 있다. 연결은 다음으로 이루어진다.

- **계획 식별**: 증표 수여 시 `badgeAwards.plans.lastPlanId`에 완료한 계획 id를 저장한다. 인증서 발급 시 `resolvePlanForCertificate(planId)`가 지정된 계획(없으면 최근 완료 계획)을 찾는다.
- **발급 기록**: `pathCertificates_v1` 레코드에 `planId`·`planName`·`planStart`를 함께 저장한다. 같은 계획으로 재발급해도 기록은 새로 만들고 기존 기록은 수정하지 않는다.
- **제목**: 계획 인증서 제목은 확정된 `말씀의 길 완료 인증`이다 (`certificateDisplayTitle`의 `planComplete` 분기).
- **인증서 이미지**: `renderBadgeShareCanvas`는 계획 인증서를 `renderPlanCertificateCanvas`로 그린다. 오늘 확정한 네이비·골드 디자인(정사각형 1080×1080)으로, 제목이 가장 크고 그 아래 말씀의 길 이름이 별도 금색 칸에 들어가며, 아래 2×2 칸에 회원 이름(세례명 포함) / 순례 완료 날짜 / 인증번호 / 순례 기간(`YYYY.MM.DD ~ YYYY.MM.DD`)이 들어간다. 구절은 시편 119,105.
- **완료 기록에서 받기**: 말씀의 길 완료 기록마다 `인증서 받기` 버튼이 있다. 이미 발급한 인증서가 있으면 `인증서 보기`로 바뀌어 보관함 기록을 연다. (`openPlanCertificate`, `certificateForPlan`)
- **보관·저장·공유**: 발급된 계획 인증서는 범위 인증서함에 보관된다. 인증서 패널에서 PNG 저장(`downloadBadgeCertificate`)과 모바일 이미지 공유(`shareBadge`, Web Share API + 폴백)가 된다. 공유 문장에는 계획 이름과 순례 기간이 포함된다.
- **날짜 처리**: 순례 기간의 날짜만 있는 값은 기기 현지 날짜로 해석한다 (`pilgrimagePeriodText`). UTC 자정 해석은 시차로 하루가 밀릴 수 있다.

## 정적 인증서 이미지 (/certificates/)

오늘 제작한 86장의 인증서 디자인(WebP)은 `/certificates/` 폴더에 두고 보관함에서 썸네일로 보여준다.

- **연결**: `js/certificate-images.js`의 `CERTIFICATE_IMAGE_MAP`이 증표 defId(권별 `book_0`~`book_72`, 범위 11개, 전체 `all`, 계획 `plans`)를 이미지 경로에 연결한다. `certificateImageForDef(def)`가 없으면 null을 돌려준다.
- **보관함 표시**: `renderCertificateVault()`가 발급된 인증서 카드에 디자인 썸네일(`/certificates/thumbs/`, 480×480, lazy loading)을 보여준다. 썸네일이 있으면 아이콘 대신 디자인이 나온다. 폴더가 배포에 없으면 깨진 이미지는 숨기고 기존 카드만 보인다.
- **주의**: 썸네일은 디자인 미리보기이다. 발급된 인증서 본인(이름·날짜·인증번호가 들어간 것)은 모달의 캔버스 미리보기이며, 저장·공유도 캔버스 이미지를 쓴다. 정적 이미지에는 시안용 샘플 문구가 박혀 있다.
- **서빙**: 로컬 서버(`server.js`)는 `/certificates/` 아래 `.webp`·`.json`·`.md`·`.csv`를 제공한다(한글 파일명은 디코드 후 처리, `..` 경로 탈출 차단, 없는 파일은 404). Vercel에서는 프로젝트 루트 정적 파일이 자동으로 제공된다.
- **캐시**: 86장(31MB)을 서비스 워커 SHELL에 precache하지 않는다. `js/certificate-images.js`만 SHELL에 있고, 이미지는 요청 시 불러온다.

## 저장

- `pathCertificates_v1` — 인증서 보관함
- `badgeCertificateName` / `badgeCertificateBaptismName` — 기기 로컬 신원(백업·클라우드 제외 권장 정책 유지)
