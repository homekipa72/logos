# Logos 문서 안내

이 폴더의 문서는 목적에 따라 구분합니다.

| 문서 | 성격 | 기준 |
|---|---|---|
| [`../README.md`](../README.md) | 사용·설치·배포·기능 현황 | 현재 구현 |
| [`../README-ACCOUNT-SETUP.md`](../README-ACCOUNT-SETUP.md) | Supabase 계정·관리자 설정 | 현재 구현 |
| [`../ARCHITECTURE.md`](../ARCHITECTURE.md) | 전체 구조·기능 흐름·분리 단계 | 현재 구조 및 목표 |
| [`../MODULES.md`](../MODULES.md) | 파일별 역할·의존·테스트·수정 범위 | 현재 구현 |
| [`../AI_RULES.md`](../AI_RULES.md) | AI 코드 수정·검증 규칙 | 기여 규칙 |
| [`../TODO.md`](../TODO.md) | 남은 작업과 완료 이력 | 현재 상태 |
| [`LOGOS_GUIDE_IMPLEMENTATION.md`](LOGOS_GUIDE_IMPLEMENTATION.md) | 사용방법 가이드 구현 명세 | 설계 + 구현 완료 기준 |
| [`LOGOS_GUIDE_FRONTEND_API_TESTS.md`](LOGOS_GUIDE_FRONTEND_API_TESTS.md) | 컴포넌트·API·테스트 설계 | 설계 기준, 일부 구현 |
| [`REFACTOR-PLANS.md`](REFACTOR-PLANS.md) | plans.js 분리 완료 기록 | 완료 이력 |

## 현재 구현 상태를 확인하는 순서

1. 기능과 화면 명칭은 `../README.md`의 주요 기능과 클라이언트 JS 구성을 봅니다.
2. 테스트 현황은 `../README.md`의 테스트 절과 실제 `test/` 파일을 봅니다.
3. 남은 작업은 `../TODO.md`를 봅니다.
4. 설계 문서의 E2E 목록과 컴포넌트 서술은 구현 약속이 아니라 설계 기준으로 읽습니다.

문서와 코드가 다를 때는 코드와 테스트를 우선하고, 문서를 함께 갱신합니다.
