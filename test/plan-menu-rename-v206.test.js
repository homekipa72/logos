'use strict';
/** v206: 순례 계획/통독 계획 라벨 고정 · 중단·삭제는 계획 카드 아래로. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const home = read('js/logos-home.js');
const nav = read('js/navigation.js');
const plans = read('js/plans-ui.js');
const preview = read('js/read-preview.js');
const guide = read('js/guide.js');
const html = read('index.html');
const p40 = read('js/program-40weeks-ui.js');

assert.match(read('sw.js'), /CACHE_VERSION = 'v208-today-note-web-simplify'/, 'CACHE_VERSION v206');
assert.ok(read('VSCODE.md').includes('v208-today-note-web-simplify'), 'VSCODE 버전');

// 1. 라벨 고정: 말씀의 길 순례 계획, 연대순 통독 통독 계획
function extractFn(src, name) {
  const start = src.indexOf('function ' + name + '(');
  assert.ok(start >= 0, name + ' 함수');
  const next = src.indexOf('\nfunction ', start + 1);
  return src.slice(start, next === -1 ? undefined : next);
}
{
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(extractFn(home, 'pilgrimPlanMenuLabel'), ctx);
  assert.equal(ctx.pilgrimPlanMenuLabel('malssumgil'), '순례 계획');
  assert.equal(ctx.pilgrimPlanMenuLabel('chrono'), '통독 계획');
}
assert.ok(home.includes('pilgrimPlanMenuLabel(id)'), '메뉴 라벨은 프로그램별 고정');
assert.ok(!home.includes('계획 닫기') && !home.includes('계획 보기'), '메뉴 옛 라벨 없음');
assert.ok(!nav.includes("'계획 닫기'") && !nav.includes("'계획 보기'"), '토글 옛 라벨 없음');
assert.ok(nav.includes('b.textContent=label;'), '토글 라벨 고정');
assert.ok(nav.includes("b.classList.toggle('on', expanded)"), '펼침은 선택 표시로 구분');
assert.ok(nav.includes("view('read', undefined, 'direct')"), '주차·지도에서 읽기 화면으로 이동해 펼침 유지');
assert.ok(nav.includes('expandPlanCard()') && nav.includes('collapsePlanCard()'), '토글 동작 유지');

// 2. 중단·삭제: 계획 카드 아래, 주차 목록에는 없음
assert.ok(html.includes('id="readPlanManage"'), '계획 카드 아래 관리 자리');
assert.ok(html.indexOf('id="readPlanPreview"') < html.indexOf('id="readPlanManage"'), '관리 버튼은 분량 미리보기 아래');
assert.ok(preview.includes("pilgrimProgramManageHtml(programId)"), '계획 미리보기가 중단·삭제 채움');
assert.ok(!plans.includes('pilgrimProgramManageHtml'), '주차 목록 중단·삭제 제거');
assert.ok(home.includes('>프로그램 중단</button>') && home.includes('>진행 기록 삭제</button>'), '라벨 유지');
assert.ok(home.includes('중단할까요?') && home.includes('현재 진행 기록을 삭제할까요?'), '확인 창 유지');
assert.ok(home.includes('library-select-delete'), '서재 중단 책 삭제 예외 유지');

// 40주간은 주차 목록 유지
const p40Weeks = p40.slice(p40.indexOf('function program40WeeksHtml()'), p40.indexOf('function program40WeekHtml'));
assert.ok(p40Weeks.includes('data-action="pauseProgram" data-arg="program40"'), '40주간 주차 목록 중단 유지');
assert.ok(p40Weeks.includes('data-action="deleteProgram" data-arg="program40"'), '40주간 주차 목록 삭제 유지');

// 3. 안내 새 이름
assert.ok(guide.includes('순례 계획(연대순 통독은 통독 계획)'), '안내 메뉴 이름');
assert.ok(!guide.includes('계획 보기') && !guide.includes('계획 닫기'), '안내 옛 메뉴 이름 없음');

// 4. 한 화면: 펼치면 요약(compact)과 상세(expanded)가 함께 보인다
assert.ok(nav.includes("if(c) c.classList.remove('hidden');"), '펼쳐도 요약 카드 유지');
assert.ok(preview.includes('범위 '), '상세 메타는 범위·주일 제외·여유 모드만');
assert.ok(!preview.includes("planSummaryHtml(p,'compact')"), '상세 메타 요약 중복 제거');
assert.ok(html.includes('id="readPlanCompact"') && html.includes('id="readPlanExpanded"'), '요약·상세 한 카드 안');

// 5. 수정 버튼 흐름: 취소 버튼·취소 복귀·수정 저장 복귀
assert.ok(html.includes('id="planEditCancelBtn" data-action="cancelPlanEditReturn"'), '수정 취소 버튼');
assert.ok(plans.includes('function cancelPlanEditReturn()'), '취소 복귀 함수');
assert.ok(plans.includes("menuLabel+'으로 돌아가기'"), '수정 저장 후 계획 화면 복귀');
assert.ok(plans.includes("confirmLabel:'오늘 분량 읽기'"), '새 계획 저장 흐름 유지');
assert.ok(read('js/app.js').includes('cancelPlanEditReturn:'), '취소 액션 등록');

assert.ok(read('scripts/run-tests.js').includes('test/plan-menu-rename-v206.test.js'), '테스트 등록');
console.log('plan-menu-rename-v206: ok');
