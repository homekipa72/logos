# 변경 기록 — 환영 모달 하단 버튼 · 순례 만들기 이름 · 통독 현황 글꼴 바 (v113)

기준: main a7fd159 · CACHE_VERSION v113-welcome-pilgrim-typebar

## 1. 환영 모달 하단 버튼
- 모달 하단에 좌 "오늘 하루 그만보기" / 우 "닫기" 버튼을 추가했다.
- "오늘 하루 그만보기"는 기존 `dismissOnboardToday` 동작 그대로 자정까지 숨긴다.
  숨김 키는 기존 `onboardHideUntil_v1`을 재사용한다. 새 키를 만들지 않았다.
  (새 키를 만들면 기존 자정 숨김과 `test/onboarding.test.js`·E2E가 깨진다.)
- "닫기"는 기존 `closeOnboardModal` 동작 그대로 창만 닫고 숨김을 저장하지
  않는다. X 닫기 버튼도 그대로 둔다. ID·data-action·스크립트 순서는 바꾸지
  않았다.

## 2. 순례 만들기 이름 변경
- 홈 ② 카드 "말씀의 길 만들기"를 "순례 만들기"로 바꿨다(제목·버튼).
- 같은 생성 진입점인 홈 빈 상태·홈 CTA 버튼과 읽기 미리보기 안내 문구도
  "순례 만들기"로 맞췄다.
- 바꾸지 않은 것: 홈 H1 "말씀의 길", 하단 네비 "말씀의 길", 계획 화면
  "나만의 말씀의 길", 사용방법 주제, "말씀의 길 시작하기" 버튼 등 프로그램명.

## 3. 인증서 버튼 — 코드 변경 없음 (원인: 배포·서비스워커 캐시)
- 최신 main 코드에서 통독 화면 버튼은 이미 금색 pill
  `badge-cert-chip read-cert-ready` "인증서 발급하기" / 녹색 pill
  `badge-cert-chip read-cert-done` "인증서 보기"이고, 모달 버튼도
  "인증서 보기"이다. v104(ce82350)·v105(da0d75a)·v107(e04a9b9)은
  모두 main 계보에 있다.
- 따라서 웹에서 버튼이 안 바뀐 원인은 코드가 아니라 이전 버전이
  배포·서비스워커 캐시에 남아 있기 때문이다. 이번 패키지의
  CACHE_VERSION 변경(v111 → v113)으로 배포 후 옛 셸 캐시가 정리된다.
  적용 뒤에도 안 바뀌면 브라우저 캐시를 지우고 탭을 닫았다가 다시 열어
  확인할 것. E2E는 CI에서 확인한다.

## 4. 통독 현황 글꼴 바
- 원인: `#readTypeBar`는 `position: sticky; bottom: 58px`라서 읽기 화면에
  있는 동안 항상 하단에 붙어 있다. "나의 성경 통독 현황"을 펼치면
  목록이 길어져 스크롤할 때 바가 목록을 따라다니며 가렸다.
- 수정: 현황 details가 펼쳐져 있는 동안만 `body.read-books-open`을
  켜서 글꼴 바를 숨기고, 접으면 다시 보이게 했다. 바 자체는 지우지
  않았다. `syncBooksTypebar()` + details `toggle` 리스너로 동기화한다.

## 검증
- `npm test` 통과 (pilgrim-create 신규 테스트 포함, 36개 Node 테스트)
- `npm run lint` 통과
- `npm run check:cache` 통과 (CACHE_VERSION v113 기록 갱신)
- E2E(`test/ui-smoke.spec.js` 신규·수정 테스트)는 로컬에서 돌리지 않았고
  CI에서 확인한다.
