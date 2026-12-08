# CI 수정 (run 160 이후)

## 1. supabase-auth-postgrest 작업 실패 — 따옴표 문제

- 원인: `supabase status -o env`가 값을 따옴표付き로 내놓습니다
  (예: `SUPABASE_URL="http://127.0.0.1:54321"`).
  워크플로우가 이 출력을 그대로 `$GITHUB_ENV`에 추가하면 따옴표까지 환경변수 값에 들어가
  테스트의 `new URL()`이 실패했습니다. `supabase start` 자체는 성공했습니다.
- 수정: `.github/workflows/ci.yml`의 "Export local Supabase credentials" 단계에서
  `sed -E 's/^([A-Za-z_]+)="(.*)"$/\1=\2/'`로 모든 줄의 겉따옴표를 벗긴 뒤 `$GITHUB_ENV`에 추가합니다.
  ANON_KEY, DB_URL의 따옴표도 함께 벗겨집니다.

## 2. test 작업 server-routes 실패 — 일시적 문제에 대비한 테스트 강화

- 원인: d9fd24e(v139) CI는 전체 통과했고 test/server.js/api 파일은 무변경이며
  로컬 10회 반복도 전부 통과했습니다. v141 회귀가 아니라 CI 러너 쪽 일시적 문제
  (랜덤 포트 충돌 또는 느린 시작)로 판단됩니다.
- 수정: `test/server-routes.test.js`만 강화했습니다(동작·assertion 동일).
  - 자식 서버의 stdout/stderr를 캡처해 실패 시 포트 번호와 함께 출력합니다.
  - 대기 시간을 4초(40회)에서 10초(100회)로 늘렸습니다.
  - 첫 포트에서 안 뜨면 새 랜덤 포트로 1회 재시도합니다.
- 앱 파일 변경이 없으므로 CACHE_VERSION은 올리지 않았습니다.
