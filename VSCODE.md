# VS Code에서 작업하기 (Logos)

현재 상태: 말씀의 길 v177, `origin/main` `4ed62ba` 기준입니다.
`CACHE_VERSION=v184-program40-vault-progress`. 로컬 작업 폴더는 `~/Projects/bible`,
원격은 GitHub `homekipa72/logos`입니다. (폴더명 bible은 로컬 이름일 뿐,
프로젝트 이름은 말씀의 길입니다.)

## 열기

1. 이 폴더를 VS Code에서 엽니다 (`File > Open Folder`, 또는 `code .`).
2. 권장 확장을 설치합니다 (ESLint, Playwright Test, Prettier, GitLens — VS Code가 물어봅니다).
3. 터미널에서 Node 버전을 맞추고 의존성을 설치합니다: `nvm use` 후 `npm ci`
   (Node 24 필요, `.nvmrc` 기준)

## 자주 쓰는 명령 (터미널 또는 Cmd+Shift+P > Run Task)

| 명령 | 설명 |
|---|---|
| `npm test` | 단위 테스트 (UTC와 PST 두 시간대에서 확인: `TZ=America/Los_Angeles npm test`) |
| `npm run lint` | ESLint |
| `npm run check:cache` | `CACHE_VERSION`·셸 해시 검사 (`sw.js`나 앱 파일을 바꾸면 버전 올리기) |
| `npm start` | 개발 서버 `http://localhost:3000` |
| `npm run test:e2e` | Playwright e2e — 아래 Mac 실행법 참고. GitHub Actions CI에서도 실행됩니다 |

Mac에서 e2e를 실행할 때는 시스템 Chrome을 지정합니다. macOS 13에서는
Playwright headless-shell이 지원되지 않기 때문입니다.

```bash
PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" npm run test:e2e
```

## 커밋하기

VS Code Source Control에서 변경 내용을 확인한 뒤 커밋합니다.
`WORK_LOG.md`에 작업 기록이 있습니다. 푸시 전에 원격(`origin/main`)이
또 앞섰는지 `git fetch`로 확인하세요.
