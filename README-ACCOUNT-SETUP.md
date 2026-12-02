# Logos — 선택적 계정 및 관리자 기능 설정

## 현재 동작 원칙

- Supabase 환경변수가 없으면 기존 게스트 모드로 그대로 동작합니다.
- 계정 연결은 선택 사항입니다. 이메일 매직 링크, 이메일·비밀번호 로그인, 카카오 로그인을 지원합니다.
- 로그인 후 기존 브라우저 기록을 계정의 개인 데이터로 동기화합니다.
- 동기화 대상은 말씀의 길·진도·묵상·구절 기록·읽기 설정입니다.
- 개인 묵상 본문은 관리자 화면이나 활동 통계에 포함하지 않습니다.
- 관리자 통계는 가입 계정 및 활동 이벤트만 집계합니다. 비회원 게스트는 개인 식별 통계에 포함되지 않습니다.

## 1. Supabase 프로젝트 준비

1. Supabase에서 새 프로젝트를 만듭니다.
2. SQL Editor에서 `supabase-schema.sql` 전체를 실행합니다.
3. Authentication → URL Configuration에서 Site URL을 실제 Vercel 도메인으로 설정합니다.
4. Redirect URLs에 `https://YOUR_DOMAIN/*` 및 로컬 테스트 주소를 추가합니다.
5. Authentication → Providers에서 Email을 활성화합니다. 매직 링크와 비밀번호 로그인을 모두 쓰려면 Email 공급자에서 두 방식을 허용합니다.
6. 카카오 로그인을 쓰려면 Authentication → Providers → Kakao를 활성화하고 Kakao Developers의 REST API 키와 Client Secret을 등록합니다. Kakao Developers의 Redirect URI에는 `https://<project-ref>.supabase.co/auth/v1/callback`을 추가합니다.

## 2. Vercel 환경변수

Vercel 프로젝트의 Settings → Environment Variables에 다음 세 값을 등록합니다.

- `SUPABASE_URL`: Supabase Project URL
- `SUPABASE_ANON_KEY`: Supabase publishable/anon key
- `SUPABASE_SERVICE_ROLE_KEY`: 회원 탈퇴 API 전용 서버 키

Production과 Preview, Development 환경을 필요한 범위로 선택하고 재배포합니다.

**중요:** `SUPABASE_SERVICE_ROLE_KEY`는 `api/account-delete.js`가 사용자 삭제 권한을 확인할 때만 쓰는 서버 전용 값입니다. 브라우저 코드, `SUPABASE_ANON_KEY`, 공개 저장소에 넣지 마세요. 이 값이 없으면 계정 삭제 API가 `Server configuration is incomplete.`와 함께 HTTP 500을 반환합니다. 나머지 기능과 게스트 모드는 이 값 없이도 동작합니다.

로컬 개발은 `.env.example`을 참고해 값을 준비하세요. 기본 `node server.js`는 `.env`를 자동으로 읽지 않으므로 macOS/Linux에서는 다음처럼 환경변수를 지정합니다.

```bash
SUPABASE_URL=... \
SUPABASE_ANON_KEY=... \
SUPABASE_SERVICE_ROLE_KEY=... \
npm start
```

Vercel CLI를 쓴다면 `vercel env pull` 또는 `vercel dev`의 환경변수 기능을 사용할 수 있습니다. 계정 설정 전에는 환경변수 없이도 게스트 모드로 실행됩니다.

## 3. 관리자 지정

1. 앱에서 관리자 이메일로 로그인합니다. 매직 링크, 비밀번호, 카카오 중 이미 연결된 방식을 쓰면 됩니다.
2. Supabase SQL Editor에서 `supabase-schema.sql`의 `관리자 계정 지정` 주석 블록에 있는 INSERT 예시를 실제 이메일로 바꾸어 실행합니다. 이 블록은 파일 끝이 아니라 `client_error_events` 테이블 앞에 있습니다.
3. 새로고침 후 사이드 메뉴에 관리자 메뉴가 나타나는지 확인합니다.

관리자 권한은 클라이언트에서 설정할 수 없습니다. `user_roles` 테이블에 SQL Editor를 통해서만 지정합니다.

## 4. 로컬 테스트

```bash
npm ci
npm test
npm run lint
npm run check:cache
npm start
```

브라우저 테스트까지 확인하려면 `npx playwright install chromium` 후 `npm run test:e2e`를 실행합니다. 접근성 자동 검사(`A11Y-04`)까지 돌리려면 `npm i -D @axe-core/playwright`를 추가로 설치합니다.

### supabase-js 번들 준비

CSP에서 외부 CDN(`cdn.jsdelivr.net`)을 제거했기 때문에, 로그인·동기화에 쓰는 supabase-js는 저장소 안의 `js/vendor/supabase.umd.js`에서 불러옵니다. 이 파일은 한 번 만들어 커밋해 두어야 합니다.

```bash
npm install --no-save @supabase/supabase-js@2
npm run vendor:supabase
npm run check:cache   # sw.js의 CACHE_VERSION을 올린 뒤 실행
```

파일이 없으면 `npm test`의 `test/vendor-supabase.test.js`가 실패해 배포(`predeploy`)를 막습니다. 버전을 올릴 때도 같은 순서로 다시 만들면 됩니다.

환경변수가 없는 상태에서도 성경 읽기·말씀의 길·묵상은 기존처럼 게스트 모드로 사용할 수 있습니다. 로그인과 클라우드 동기화만 비활성화됩니다.

## 5. 주의할 점

- 기존 브라우저 데이터는 최초 로그인 시 클라우드 데이터와 병합을 시도합니다. 서로 다른 기기의 같은 설정 값이 충돌하면 클라우드 값을 우선합니다.
- 배열 형태의 기록은 ID/날짜를 기준으로 중복을 줄여 병합합니다.
- IndexedDB에 저장된 성경 본문 캐시는 기기별로 유지하며 계정 서버에 업로드하지 않습니다.
- 비회원 상태의 활동은 사용자별 관리자 통계에 포함되지 않습니다.
- 계정 연결은 데이터 동기화의 시작점입니다. 운영 전 Preview 환경에서 두 기기 로그인, 로그아웃, 기존 데이터 병합, 계정 탈퇴 흐름을 검증해야 합니다.
- 카카오 로그인은 Supabase와 Kakao Developers 양쪽의 Redirect URI가 일치해야 합니다. 도메인을 바꾸면 두 곳 모두 갱신합니다.
