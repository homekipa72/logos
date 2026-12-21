# VS Code에서 작업하기 (Logos)

현재 상태: 공개 `main`(`0d62c33`)에 v209까지 병합·배포됐고,
순례 계획·통독 계획을 펼쳤을 때 웹 순례 지도 요약이 숨겨지는지
2026-12-20 웹 확인까지 완료됐습니다.
v210 날짜·백업 수정 묶음을 먼저 적용한 뒤,
v211(`CACHE_VERSION=v211-unused-safe-cleanup`, 미사용 기능 1차 안전 정리)을
적용합니다. 두 묶음 모두 맥 적용·검증·커밋·푸시·배포 전입니다.
v207·v208·v209 묶음은 이미 반영됐으므로 따로 적용하지 않습니다. 로컬 작업 폴더는 `~/Projects/bible`, 원격은 GitHub
`homekipa72/logos`입니다. (폴더명 bible은 로컬 이름일 뿐, 프로젝트 이름은
말씀의 길입니다.)

AI 작업자는 먼저 `docs/AI-HANDOFF.md`(현재 상태·다음 작업),
`docs/AI-COLLABORATION.md`(협업 기준), `docs/PLATFORM-REDESIGN.md`(재설계안)를
읽어 주십시오.

프로젝트 명령: `[로고스 프로젝트 시작]`은 위 문서들을 읽고 현재 상태와
다음 작업 목록을 요약해 첫 작업 확인안을 제시하라는 뜻이고,
`[로고스 프로젝트 저장]`은 마지막 갱신 이후의 추가 사항을 정리해
인수인계 문서를 갱신하고 문서 커밋·푸시까지 마치라는 뜻입니다.
`[N 프로젝트 시작/저장]`도 해당 프로젝트의 공유 문서를 찾아 같은 방식으로
엽니다. 자세한 정의와 절차는 `docs/AI-PROJECT-COMMANDS.md`(AI 프로젝트
명령 매뉴얼)를 보십시오.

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

Mac에서 e2e를 실행할 때는 시스템 Chrome을 지정합니다. 이 맥은 macOS 13이라
`npx playwright install chromium`이 `Playwright does not support chromium on mac13`
오류로 막히므로, 설치를 다시 시도하지 말고 아래 방식으로 실행합니다.

```bash
PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" npm run test:e2e
```

## 커밋하기

VS Code Source Control에서 변경 내용을 확인한 뒤 커밋합니다.
`WORK_LOG.md`에 작업 기록이 있습니다. 푸시 전에 원격(`origin/main`)이
또 앞섰는지 `git fetch`로 확인하세요.
