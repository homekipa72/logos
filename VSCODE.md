# VS Code에서 작업하기 (Logos)

현재 상태: `origin/main` `8b830a8` 기준, v145 작업이 staged된 미커밋 상태입니다.
`CACHE_VERSION=v145-rebase-home-stats-dst`. 커밋·푸시는 아직 하지 않았습니다.

## 열기

1. 이 폴더를 VS Code에서 엽니다 (`File > Open Folder`, 또는 `code .`).
2. 권장 확장을 설치합니다 (ESLint, Playwright Test, Prettier, GitLens — VS Code가 물어봅니다).
3. 터미널에서 의존성을 설치합니다: `npm ci` (Node 24 필요)

## 자주 쓰는 명령 (터미널 또는 Cmd+Shift+P > Run Task)

| 명령 | 설명 |
|---|---|
| `npm test` | 단위 테스트 (UTC와 PST 두 시간대에서 확인: `TZ=America/Los_Angeles npm test`) |
| `npm run lint` | ESLint |
| `npm run check:cache` | `CACHE_VERSION`·셸 해시 검사 (`sw.js`나 앱 파일을 바꾸면 버전 올리기) |
| `npm start` | 개발 서버 `http://localhost:3000` |
| `npm run test:e2e` | Playwright e2e — Mac에서 실행 (이 저장소의 VM 환경에서는 브라우저 문제로 실행 불가) |

## 커밋하기

VS Code Source Control에서 변경 내용을 확인한 뒤 커밋합니다.
`WORK_LOG.md`에 작업 기록이 있습니다. 푸시 전에 원격(`origin/main`)이
또 앞섰는지 `git fetch`로 확인하세요.
