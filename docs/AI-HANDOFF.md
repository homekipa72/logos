# AI 인수인계 — 말씀의 길 / Logos

최종 갱신: 2026-12-12 21:52 PST

다른 AI에게 작업을 넘길 때는 아래 한 문장만 복사해 주면 된다. 자세한 규칙은 이 문서와 아래 두 문서 안에 들어 있다.

> GitHub homekipa72/logos 저장소의 program-40weeks 브랜치에서 VSCODE.md와 docs/AI-HANDOFF.md, docs/AI-COLLABORATION.md, docs/PLATFORM-REDESIGN.md를 읽고, 그 규칙대로 현재 상태와 다음 작업을 먼저 요약해 주세요. v185 폰 확인은 완료됐습니다.

이 문서는 여러 AI 작업자가 같은 기준으로 이어서 일할 수 있도록 현재 상태, 규칙, 다음 작업을 한곳에 모은 인수인계 문서다. 작업 시작 전에 이 문서와 아래 두 문서를 먼저 읽는다.

1. `docs/AI-COLLABORATION.md` — 협업 기준(승인 경계, 파일 소유권, 안전 조건, 작업 카드). 충돌 시 이 문서가 우선한다.
2. `docs/PLATFORM-REDESIGN.md` — 동행 · logos 플랫폼 재설계안(제품 구조 권고, 구현 승인 아님).

## 1. 현재 상태 (2026-12-12 21:52 PST)

| 구분 | 상태 |
|---|---|
| 운영 `main` | v176-phone-header-48, 커밋 `4ed62ba`, https://logos-two-ruby.vercel.app/ |
| 작업 브랜치 `program-40weeks` | v185-program40-top-menu, 커밋 `07a14cb`(부모 `2075013`), 별도 주소 https://logos-40weeks.vercel.app/ 배포 확인 완료 |
| 폰 확인 | v185 확인 완료(2026-12-12 21:49 PST, Johannes가 폰에서 작동함을 확인) |
| 검증 | 단위 65/65(UTC·America/Los_Angeles·Asia/Seoul), lint globals 1533, 캐시 검사 변경 없음, 맥 e2e 49/49 |
| 공개 병합 | 아직 하지 않음. `program-40weeks` → `main` 병합은 별도 승인 필요. GitHub Compare & pull request 버튼은 그 공개 단계이므로 임의로 누르지 않는다 |
| 저장소 | https://github.com/homekipa72/logos, 맥 로컬 폴더 `~/Projects/bible` |
| 플랫폼 문서 | iCloud MY-AI-BRAIN(Obsidian, GitHub `homekipa72/MY-AI-BRAIN`). 코드 저장소를 그 안에 중첩하지 않는다 |

성경통독 40주간은 실제 41주 진행이며, 별도 주소에서만 확인 중이고 운영에는 아직 없다. 병합하면 YouTube CSP 허용(`https://www.youtube.com`만 script-src·frame-src, unsafe-inline 없음)도 운영에 들어간다. 프로그램에 필요하므로 유지한다.

## 2. 명칭 (섞지 말 것)

- **말씀의 길**: 앱·프로젝트 이름(하위). 성경통독(말씀의 길) 프로그램 포함.
- **logos**: 성경 관련 프로그램 플랫폼(말씀의 길, 성경통독 40주간, 성경통독 100주간, 기타 성경 자료).
- **동행**: logos의 상위 통합 사목 플랫폼 후보. 설명 문구 후보 "엠마오 길에서 우리와 동행하시는 주님". **아직 확정 전**이므로 확정 전까지 폴더·문서·화면 이름을 바꾸지 않는다.
- **bible**: 코드 폴더·내부 이름일 뿐 프로젝트명이 아니다.
- **성경통독 40주간**: 이 앱의 프로그램명(실제 41주). **온라인 성경통독 40주간**은 대구대교구 원 프로그램·유튜브 재생목록 이름, **바이블 31**은 청년들과 진행한 여정표 출처다. 셋을 섞지 않는다.
- 비전: 복음의 기쁨을 살아가는 공동체. 핵심 가치: 말씀·친교·전례·이웃 사랑·선교.

## 3. 작업 규칙

- Johannes에게는 한국어로, 항상 존댓말(-습니다체)로 말한다. 짧고 편하게 쓰셔도 반말로 맞추지 않는다.
- 수정사항을 받으면 바로 구현하지 않는다. 먼저 이해한 범위·항목을 확인받고 그다음 진행한다. 짧은 승인("좋아", "고", "권고대로 진행해줘")은 직전에 제안한 범위 안에서만 유효하다.
- 커밋·푸시·업로드·공개 병합은 각각 별도 승인이 필요하다. "테스트 통과하면" 같은 조건부 승인은 조건이 실제로 확인된 뒤에만 실행한다.
- 완료 보고에서는 준비 완료·맥 적용·커밋/푸시·배포·폰 확인을 구분한다. 확인하지 못한 것은 확인했다고 말하지 않는다.
- Johannes가 직접 준 문구는 그대로 반영한다. 취향이 갈리는 작업(로고·헤더·퍼즐 등)은 번호 붙인 시안과 수치를 비교하게 하고 최종 판단은 Johannes에게 맡긴다. 시안 이미지를 고칠 때는 같은 파일명을 덮어쓰지 말고 새 파일명으로 보낸다.
- 비밀 값(`SUPABASE_SERVICE_ROLE_KEY`, 맥 로그인 비밀번호, Vercel 2FA 코드 등)을 묻거나 기록하지 않는다. 존재 여부만 확인한다.

### 전달 방식 (현행)

1. 확인안으로 범위 제시 → 승인.
2. 구현 후 단위 테스트·lint·캐시 검사 통과.
3. 변경 파일 전체를 묶음(tar.gz, ASCII 파일명, 버전 표기)으로 전달. 기준 커밋·파일 수·크기·SHA-256 명시. 이미 커밋에 포함된 묶음은 재적용 금지라고 표시.
4. 맥에서 정확한 파일명으로 적용(와일드카드 금지), 단위·lint·캐시·e2e 확인. 명령은 복사 가능한 블록으로 한 단계씩, 예상 출력과 함께. `git --no-pager` 사용.
5. 스테이징 목록 확인 → 별도 승인 후 커밋·푸시.
6. 배포 후 양쪽 주소 `sw.js`의 `CACHE_VERSION` 확인 → 폰 확인 항목 제시.

### 검증 명령

```bash
TZ=UTC npm test
TZ=America/Los_Angeles npm test
TZ=Asia/Seoul npm test        # 날짜 민감 작업일 때 추가
npm run lint
npm run check:cache
PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" npm run test:e2e   # 맥 전용
```

- 맥은 Intel x86_64, macOS 13.7.8. Playwright headless-shell 미지원이라 시스템 Chrome을 지정한다. Homebrew·최신 Docker Desktop은 이 맥에서 쓸 수 없다.
- CI(`.github/workflows/ci.yml`)는 `main` 푸시와 `main` 대상 PR에서만 돈다. 작업 브랜치 검증 기준은 맥 실행 결과다.
- 셸 파일을 바꾸면 `CACHE_VERSION`을 올리고 버전 핀 테스트 파일들·`VSCODE.md`를 함께 갱신한 뒤 `npm run check:cache`로 `.shell-hash.json`을 갱신한다(손으로 고치지 않는다).
- CSS를 바꾸면 `test/modular-4-css-split.test.js`의 SHA 핀을 날짜 주석과 함께 갱신한다. 글자색에 `color:var(--gold)`를 쓰지 않는다(대비 검사에서 금지, `--gold-text` 사용). 인라인 `style="…"`은 CSP에 막히므로 `data-pct` + `applyDataStyles()` 방식을 쓴다.
- 새 스크립트·스타일은 index.html 연결(순서 주의, 전역 `const`는 `globalThis`에 붙지 않음), `sw.js` SHELL, `server.js` 허용 목록, 필요 시 CSP(`vercel.json`·`server.js` 양쪽 최소 범위), 회귀 테스트까지 한 묶음으로 처리한다.

## 4. 콘텐츠·데이터 불변조건

- 성경 본문은 현재의 한국천주교주교회의 성경 데이터를 유지한다. 본문·인용을 만들거나 바꾸지 않는다.
- 매일미사 경로와 날짜 정책을 바꾸지 않는다. "오늘"은 기기 로컬 날짜 `?date=` 우선, KST `today=1`은 폴백이다.
- 인증·RLS·계획 데이터 이전은 승인 없이 바꾸지 않는다.
- 말씀의 길 걷기 계획은 1개만 허용한다. 걷기 화면의 계획 "수정"은 그 화면에서 바로 가능해야 한다.
- 발급된 증표·인증서는 읽기 표시를 해제해도 취소하지 않는다.
- 동기화: `program40weeks_v1`은 v180부터 `SYNC_KEYS`(34개)와 JSON 백업에 포함된다. 영상 진행률은 최대값, 완료 유지, 발급 합집합, 요일 표시 설정은 최신 우선으로 병합한다. 옛 백업에 키가 없으면 현재 기록을 지우지 않는다.
- 구버전(v176)이 동기화하면 자기 `SYNC_KEYS`만으로 payload를 다시 써서 클라우드의 `program40weeks_v1`을 지울 수 있다. 로컬 기록은 남고 새 버전 기기 재동기화 시 복원되지만, 롤백·병행 사용 시 주의한다. 이 가드가 작업 카드 A1이다.
- 첫 로그인 병합 보호와 낙관적 잠금(최대 3회 재병합)은 v167에 이미 있다.

## 5. 주요 파일 지도

| 영역 | 파일 |
|---|---|
| 진입·화면 연결 | `index.html`, `js/app.js`, `js/navigation.js`(history.state 기반 뒤로가기, URL 쿼리는 읽지 않음) |
| 홈·계획 | `js/home.js`(`startItemsForPlan`), `js/plans-ui.js`(`homeHeroState` 4상태), `js/plans-domain.js`, `js/plans-storage.js` |
| 성경통독 40주간 | `js/program-40weeks-data.js`(생성물, 원본 JSON은 `scripts/data/`), `js/program-40weeks.js`(도메인), `js/program-40weeks-ui.js`(화면·상단 항목 메뉴), `css/program-40weeks.css` |
| 증표·인증서 | `js/certificate-vault.js`(증표함 대표 카드), `js/certificate-issue.js`, `js/badge-definitions.js`(88개), `js/badge-progress.js` |
| 동기화·백업 | `js/cloud-core.js`(`SYNC_KEYS`), `js/cloud-sync.js`(`mergePayload`), `js/cloud-auth.js`, `js/backup.js` |
| 안내 | `js/guide.js`(성경통독 40주간 별도 절 포함) |
| 서버 | `api/bible.js`, `api/missa.js`, `api/config.js`, `api/account-delete.js`(service_role은 여기서만), `server.js`(로컬·e2e 정적 서버 허용 목록) |
| 테스트 | `test/*.test.js`(단위 65개), `test/ui-smoke.spec.js`(e2e 49개, A11Y-04에 program40 포함) |

40주간 핵심 규칙: 첫날–엿샛날 읽기, 이렛날 영상(앱 내 임베드, 90% 이상 시청 시 완료), 실제 요일 표시는 기본 꺼짐인 선택 기능, 주간 7/7 시 주간 마스터 증서 자동 발급 + 퍼즐 조각(8×5=40, 닫힌 조각 93% 가림), 41주 완주 시 금빛 테두리 + 완주 증서, 복습일(39·40주 엿샛날)은 그 주 첫날–닷샛날 완료 시 자동 완료. 증표·인증서는 프로그램 화면 상단 항목(주차 목록·증표·인증서) 안에서 관리하고 증표함 대표 카드는 그곳으로 이동한다(v185 확정).

## 6. 지금까지의 작업 이력 (요약)

- v146–v176: 말씀의 길 본체(홈 대표 버튼, 순례 일기, 증표함, 동기화 개선, 시작하기 창, 베타 전후 다듬기, 아이콘·폰 헤더). 운영 `main`은 v176에서 멈춰 있다.
- v177–v185(`program-40weeks` 브랜치, 별도 주소): 성경통독 40주간 프로그램 전체. v177 프로그램 추가, v178 빈 화면·CSP 수정, v179 행 글자·퍼즐 가림, v180 동기화·백업·완료 리본, v181 리본·띠 수정, v182 안내 절, v183 첫날–이렛날 표기·선택 요일 표시(+fix1 서버 허용 목록, fix2·fix3 다크 대비), v184 영상 진행률 표시·원본 JSON 포함·증표함 대표 카드, v185 상단 항목 메뉴·증표·인증서 항목.
- 재적용 금지: v177–v185 묶음은 모두 각 커밋에 포함됐다. 폐기된 `logos-v178-youtube-csp.tar.gz`와 낡은 참조 고침 묶음(`logos-stale-refs-fix.tar.gz`)도 다시 적용하지 않는다.
- 폰 확인 완료: v183(표기·요일 표시·안내·다크·영상 90%·실사용), v185(2026-12-12 21:49 PST 폰 작동 확인). 대기: v172 일부, v174 아이콘, v176 헤더.

## 7. 다음 작업 큐 (우선순위 순, 모두 승인 전에는 착수 금지)

1. **공개 전 점검** — 점검 목록은 별도 문서(성경통독 40주간 공개전 점검목록)에 있다. 남은 것: 별도/운영 주소의 Supabase 프로젝트 동일 여부와 구버전 동기화 삭제 위험, 두 기기 동기화 실측, Vercel Production Node 24·`SUPABASE_SERVICE_ROLE_KEY` 존재 여부, GitHub About·README 정리, Supabase redirect/CORS, 시크릿 점검과 `.env` gitignore, Go/No-Go 기준·병합 전 JSON 백업·롤백 사전 결정. 공개 병합은 별도 승인.
2. **홈 대표 버튼 소규모 수정안** — `startItemsForPlan()`의 완료 분량 제외, `typeof getActivePlan` 안전 처리, 테스트 추가. 아직 구체 수정안 작성·구현 승인 전이다. 읽기 표시 공유 통일(계획 완료에 전역 표시 반영)은 영향이 커서 별도 설계로 분리한다.
3. **Logos 홈 도입(작업 카드 C)** — 재설계안 12.2 첫 묶음 후보. 프로그램 등록 정보 최소 형식, 진행 중 카드, 전체 목록, 딥링크 최소 규칙. 데이터 이전 없음. 첫 화면·홈 노출 결정이 먼저 필요하다.
4. **구버전 키 삭제 가드(작업 카드 A1)** — 현재 payload 구조 유지한 채 구버전 쓰기가 새 키를 지우지 못하게 막기. 전체 동기화 재작성(A2)은 재승인 후.
5. **묵상노트 보완** — 주차·일자·범위 태그와 일자별 일기 작성 표시 제안은 제시만 했고 승인되지 않았다.
6. **성경통독 100주간** — 성격(별도 프로그램인지, 범위·영상·증표)이 확정되기 전에는 구현하지 않는다.
7. **동행 명칭 확정** — 공개 화면·로고·도메인을 바꾸기 전에 확정한다. 그전까지 이름 변경 작업 금지.

승인 대기 결정 전체 목록은 `docs/AI-COLLABORATION.md` 16절을 본다.

## 8. 인수인계 갱신 규칙

- 작업을 마칠 때마다 이 문서의 현재 상태 표, 작업 이력, 다음 작업 큐를 갱신한다. 최소 기록: 완료 작업, 기준 SHA, 결정/승인자, 테스트 증거, 미완료/차단, 다음 단계.
- 상태가 바뀌면(커밋·배포·폰 확인) 그때그때 반영하고, 낡은 기준선을 남기지 않는다.
- 이 문서는 저장소 `docs/`에 둔다. 플랫폼 수준 문서는 MY-AI-BRAIN에도 사본을 둘 수 있으나, 코드 작업 기준은 저장소 쪽을 원본으로 한다.
