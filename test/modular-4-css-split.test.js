'use strict';
// 모듈화 4차(CSS 분리): css/app.css 1,557줄을 주제별 13개 파일로 나눈다.
// - 나눈 파일들을 원래 순서대로 합치면 원래 app.css와 바이트 단위로 같았다.
//   (분리 당시 순서·규칙·값 변경 없음.)
// - 진단 2번(axe 대비 수정, v129)에서 CSS 값을 일부러 바꿨다.
//   이후 해시는 원래 app.css가 아니라 v129 기준값을 고정한다.
//   (값 변경 없이 파일이 바뀌면 이 테스트가 잡는다.)
// - 로고 v2 전체 적용(v130)에서 브랜드 CSS(base .brand-mark, home 히어로 배너,
//   guide 엠블럼)를 일부러 추가해 해시가 다시 바뀌었다.
//   axe v129 값(12f697d9…) + 로고 CSS를 합친 v130 기준값으로 다시 고정한다.
// - 알약 버튼(v131)에서 순례 지도 상세 카드의 알약 줄 규칙과 홈 오늘의 말씀
//   보기 채움 규칙을 일부러 바꿔 해시가 다시 바뀌었다. 아래 v131 기준값으로
//   다시 고정한다.
// - index.html의 <link> 순서, sw.js 캐시 목록, server.js 허용 목록이
//   13개 파일과 순서까지 같아야 한다.
// - 전역 버튼 규칙과 컴포넌트 규칙의 우선순위 관계(원래 파일에서의
//   앞뒤 순서)가 깨지지 않았는지 위치로 확인한다.
// 해시를 새로 고쳐야 할 때(CSS 값을 일부러 바꿨을 때만):
//   node -e "const c=require('./test/css-all').readCss();console.log(require('node:crypto').createHash('sha256').update(c).digest('hex'))"
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const { CSS_FILES, readCss } = require('./css-all');

// 합친 CSS의 SHA-256. 원래는 css/app.css(f6aa75b)와 바이트 동일성 핀
// (2aee18b1ce3fcc630bb0f3edbffbec58d81edb850862985c057c8ed31d87fd07)이었으나,
// 진단 2번(axe 대비 수정, v129)에서 값을 바꿔 12f697d959ddb0e6796d5a4944f946d94ec6563f26b18aa6e410140f7f03dba7로 고정했고,
// 로고 v2 전체 적용(v130)에서 브랜드 CSS를 추가해 아래 v130 기준값으로 다시 고정했다.
// (axe 단독 12f697d9…도, 로고 단독 54ab3c80…도 아닌, axe+로고를 합친 값이다.)
// 알약 버튼(v131)에서 상세 카드 알약 줄·홈 오늘의 말씀 채움 규칙을 바꿔 아래
// v131 기준값으로 다시 고정한다.
// 순례 지도 인증서 문구·버튼 정리(v137)에서 상세 카드 CSS를 지우고 책 행
// 첫 줄(.pilgrim-book-row-top) 규칙을 넣어 아래 v137 기준값으로 다시 고정한다.
// 설계 3 단계 1(v140)에서 홈 상태별 보조 버튼(.home-hero-sub-btn) 규칙을 넣고,
// 계획 이름이 들어간 오늘의 순례 줄이 320px에서 넘치지 않게 .home-today-row에
// flex-wrap을 넣어 아래 v140 기준값으로 다시 고정한다.
// 묶음 2(v147)에서 오늘의 말씀 로딩 스켈레톤 규칙을 missa.css에 넣어
// v147 기준값으로 고정했다.
// 화면 정리(v149)에서 안내 CSS를 한 화면용으로 줄이고 걷기 계획 카드·
// 완료 기록 규칙을 read.css에 넣어 v149 기준값으로 고정했다.
// 화면 다듬기(v150, 2026-12-08)에서 알약 버튼 CSS를 지우고 안내 시그니처·
// 순례 지도 스티키 목차 규칙을 넣어 아래 v150 기준값으로 다시 고정한다.
// 읽기 계획 카드 정리(v151, 2026-12-08)에서 닫기·수정 버튼 행 규칙을 넣어
// 아래 v151 기준값으로 다시 고정한다.
// 환경 설정 정리·메인 시그니처(v152, 2026-12-08)에서 홈 히어로 아이콘·배너
// 규칙을 시그니처·sr-only 규칙으로 바꿔 아래 v152 기준값으로 다시 고정한다.
// 메인 색 조화(v154, 2026-12-08)에서 히어로 배경을 시그니처 이미지 남색
// 그라데이션으로 맞추고 시편 문구 규칙을 지워 아래 v154 기준값으로 고정한다.
// 메인 구절 글자 축소(v160, 2026-12-09)에서 구절 칸 규칙을 바꿔 아래 v160 기준값으로 고정한다.
// 시작하기 창(v168, 2026-12-10)에서 guide.css에 창 카드 규칙을 넣어 아래 v168 기준값으로 고정한다.
// 구절 선택 이동·설명 고정·폰 글자체 선택 삭제(v171, 2026-12-10)에서
// 상단 헤더·구절 선택 CSS를 바꿔 아래 v171 기준값으로 고정한다.
// 베타 후 다듬기(v172, 2026-12-10)에서 색상 토큰·반경·글자 스케일·
// 큰 글씨 덮어쓰기·다크 시그니처·히어로 보조 버튼 CSS를 바꿔 아래 v172 기준값으로 고정한다.
// v172 e2e 수정(2026-12-10): H3 18px 명시에 맞춰 진도 요약 1.17em(18.72px)을 18px로 맞춘다.
// 폰 한 줄 헤더(v175, 2026-12-10): 폰에서 브랜드 카드를 없애고 캘리그라피 워드마크 +
// 영어 한 줄 + 동기화 버튼을 한 줄에 두며, 헤더 여백을 4px로 줄인다.
// 폰 한 줄 헤더 48px(v176, 2026-12-10): 헤더 여백 4px→6px, 워드마크 24px→32px,
// 영어 7px→9px, 동기화 버튼 24px/11px→36px/13px로 바꿔 아래 v176 기준값으로 고정한다.
// 성경통독 40주간 전용 묶음(v184, 2026-12-12): 증표함 대표 카드·펼친 목록 CSS를 더해 아래 v184 기준값으로 고정한다.
// 상단 항목 메뉴(v185, 2026-12-12): 펼친 목록 CSS를 프로그램 화면으로 옮겨 아래 v185 기준값으로 고정한다.
// Logos 홈(v187, 2026-12-13): logos-home.css는 새 파일이라 원래 app.css 해시 비교에서는 뺀다(program-40weeks.css와 같은 방식).
// 읽는 자리 기록 하단 시트(v192, 2026-12-13): note-sheet.css도 새 파일이라 같은 방식으로 뺀다.
// 읽기 막대 최하단·스크롤 숨김(v202, 2026-12-19): read.css 장 이동 막대를
// 화면 가장 아래쪽으로 옮기고 스크롤 중 가라앉는 규칙을 넣어 v202 기준값으로 고정한다.
// Logos Library 안내 개편(v203, 2026-12-19): guide.css에 처음 시작하기·
// 궁금할 때 찾기 규칙을 넣어 v203 기준값으로 고정한다.
// 처음 진입·이동선 다듬기(v204, 2026-12-19): 앨범 위계·다크 대비·구절 선택
// 막대·순례 지도 다음 읽을 곳 규칙을 넣어 v204 기준값으로 고정한다.
// 미사용 기능 1차 안전 정리(v211, 2026-12-20): 옛 하단 메뉴·홈 히어로·
// 시작 창 등 도달할 수 없는 화면 규칙을 지워 v211 기준값으로 고정한다.
const ORIGINAL_APP_CSS_SHA256 = '4c0d3a19c3226dd044463e0c8c062c2f6be67bb0bd9e98bfc2b7df4f4e880bde';

const css = readCss();
const html = read('index.html');
const sw = read('sw.js');
const server = read('server.js');
const pkg = read('package.json');

// --- 1) 14개 파일이 있고, 원래 13개를 합치면 원래 app.css와 바이트 단위로 같다 ---
// (v177: program-40weeks.css는 새로 추가된 파일이라 원래 app.css 해시 비교에서는 뺀다)
assert.strictEqual(CSS_FILES.length, 16, 'CSS 파일은 16개');
for (const f of CSS_FILES) {
  assert.ok(fs.existsSync(path.join(root, f)), 'CSS 파일이 없다: ' + f);
}
assert.ok(!fs.existsSync(path.join(root, 'css', 'app.css')), 'css/app.css는 삭제되어야 한다');
const originalCss = CSS_FILES.filter((f) => f !== 'css/program-40weeks.css' && f !== 'css/logos-home.css' && f !== 'css/note-sheet.css')
  .map((f) => fs.readFileSync(path.join(root, f), 'utf8')).join('');
assert.strictEqual(
  crypto.createHash('sha256').update(originalCss).digest('hex'),
  ORIGINAL_APP_CSS_SHA256,
  '합친 CSS가 v211 기준값과 바이트 단위로 같아야 한다'
);

// --- 2) index.html <link> 순서가 파일 순서와 같다 ---
const links = [...html.matchAll(/<link rel="stylesheet" href="\/css\/([^"]+)\.css">/g)].map((m) => 'css/' + m[1] + '.css');
assert.deepEqual(links, CSS_FILES, 'index.html <link> 순서가 CSS 파일 순서와 같아야 한다');
assert.ok(!html.includes('/css/app.css'), 'index.html에 app.css 링크가 남아 있으면 안 된다');

// --- 3) sw.js 캐시 목록·버전 ---
assert.match(sw, /CACHE_VERSION = 'v211-unused-safe-cleanup'/, 'CACHE_VERSION은 v137-map-cert-labels');
const shell = sw.slice(sw.indexOf('const SHELL = ['), sw.indexOf('];', sw.indexOf('const SHELL = [')));
for (const f of CSS_FILES) {
  assert.ok(shell.includes(`'/${f}'`), 'sw.js SHELL에 없어야 한다: ' + f);
}
assert.ok(!shell.includes('/css/app.css'), 'sw.js SHELL에 app.css가 남아 있으면 안 된다');

// --- 4) server.js가 13개 파일을 서빙한다 ---
for (const f of CSS_FILES) {
  assert.ok(server.includes(`['/${f}', ['${f}', 'text/css; charset=utf-8']]`), 'server.js 허용 목록에 없어야 한다: ' + f);
}
assert.ok(!server.includes('/css/app.css'), 'server.js 허용 목록에 app.css가 남아 있으면 안 된다');

// --- 5) 전역 버튼 규칙과 컴포넌트 규칙의 앞뒤 순서가 원래대로다 ---
// (같은 명시도에서는 뒤에 오는 규칙이 이긴다. 이 순서가 깨지면
// 순례 지도 점이 타원이 되거나, 글꼴 바·인증서 알약 크기가 깨진다.)
function pos(rule) {
  const i = css.indexOf(rule);
  assert.ok(i >= 0, 'CSS 규칙이 없다: ' + rule);
  return i;
}
const globalBtn = pos('main button:not(.alt):not(.chip){');
const globalAlt = pos('main button.alt:not(.chip){');
assert.ok(globalBtn < globalAlt, '전역 버튼 규칙이 보조 규칙보다 앞에 있어야 한다');
for (const over of [
  'main .note-actions button.note-btn{',
  'main button.btn-compact{',
  'main button.badge-cert-chip:not(.alt){',
  'main .read-typebar button.typebar-btn{',
  'main button.alt.pad-2-8-sm{',
  'main button.alt.danger-border{',
]) {
  assert.ok(globalBtn < pos(over), '전역 버튼 규칙보다 뒤에 있어야 한다: ' + over);
}
// 라이트 토큰이 다크 토큰보다 앞에 있어야 한다.
assert.ok(pos(':root{') < pos('html[data-theme="dark"]{'), ':root 토큰이 다크 토큰보다 앞에 있어야 한다');
// 순례 지도 책 점은 없앤다. 점 20×20 규칙도 함께 지운다.
assert.ok(!css.includes('main .pilgrim-map button.pilgrim-dot{'), '순례 지도 점 규칙이 없어야 한다');
// 글꼴 바·인증서 알약 핵심 규칙이 그대로 있다.
assert.ok(css.includes('main button.badge-cert-chip:not(.alt){min-height:0;padding:1px 8px;'), '인증서 알약 규칙이 그대로 있어야 한다');
assert.ok(css.includes('.read-typebar{'), '글꼴 바 규칙이 있어야 한다');

// --- 6) npm test 체인에 연결 ---
assert.ok(read('scripts/run-tests.js').includes('test/modular-4-css-split.test.js'), '신규 테스트를 npm test 실행기 목록에 연결한다');

console.log('modular-4-css-split tests: OK (15 files, pinned concat hash, link/cache/server order, button override order)');
