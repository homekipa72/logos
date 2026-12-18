'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const html = read('index.html');
const css = read('css/logos-home.css');
const catalog = read('js/program-catalog.js');
const plans = read('js/plans-ui.js');
const logosHome = read('js/logos-home.js');
const notes = read('js/notes.js');
const badge = read('js/badge-progress.js');
const vault = read('js/certificate-vault.js');
const p40 = read('js/program-40weeks-ui.js');
const nav = read('js/navigation.js');
const stats = read('js/stats.js');
const sw = read('sw.js');

assert.match(sw, /CACHE_VERSION = 'v199-program-records-weeks'/, 'CACHE_VERSION v199');
assert.ok(read('VSCODE.md').includes('v199-program-records-weeks'), 'VSCODE 버전');
assert.ok(css.includes('@media(min-width:761px)') && css.includes('.top-tools{display:none}'),
  '웹에서는 안내·설정 중복 버튼을 숨긴다');
assert.ok(catalog.includes('savedReadingPlan(id)'), '프로그램별 계획을 따로 찾는다');
assert.ok(plans.includes("savedPlans.find(x=>planProgramId(x)===targetProgramId"),
  '같은 프로그램 계획만 중복을 막는다');
assert.ok(!plans.includes('말씀의 길은 1개만 저장할 수 있습니다'), '옛 1개 제한 문구는 없다');
assert.ok(logosHome.includes("item('weeks', '주차 목록'"), '말씀·연대순 메뉴에 주차 목록이 있다');
assert.ok(logosHome.includes('묵상 일기장 전체 보기'), '프로그램 기록에서 전체 일기장으로 간다');
assert.ok(notes.includes('function refreshNoteViews()'), '기록 수정·삭제 뒤 현재 화면을 다시 그린다');
assert.ok(badge.includes('legacyCommon') && badge.includes('originVisibleInScope'),
  '기존 증표·인증서는 공통 기록으로 양쪽에 보인다');
assert.ok(vault.includes('albumProgramScope'), '앨범은 프로그램 범위와 전체 범위를 나눈다');
assert.ok(html.includes('id="settingsOverall"') && html.includes('5. 전체 누적 기록'),
  '전체 누적은 환경 설정에 있다');
assert.ok(!html.includes('4. 전체 누적 말씀의 길 통계'), '순례 지도 4번은 삭제됐다');
assert.ok(stats.includes('function renderOverallRecords()'), '전체 누적 렌더는 설정에서 한다');
assert.ok(p40.includes("'read:' + week + ':' + d.day"), '40주간 날짜를 누르면 본문으로 바로 간다');
assert.ok(p40.includes('>묵상 작성</button>'), '40주간 날짜 행에 묵상 작성 버튼이 있다');
assert.ok(p40.includes("'text-only'"), '40주간 본문은 본문만 보이는 진입을 쓴다');
assert.ok(html.includes('id="selectDiaryBtn"') && nav.includes("readContext.programId === 'program40'"),
  '40주간 구절 선택에서는 순례 일기 버튼을 숨긴다');
assert.ok(plans.includes('function pilgrimPlanWeeks(plan)'), '기존 계획을 주차로 묶는다');
assert.ok(plans.includes('function openPilgrimDayReading(id,week,day)'), '주차 날짜에서 본문으로 바로 간다');
assert.ok(plans.includes('순례일기 작성'), '주차 날짜에서 순례일기를 바로 쓴다');
console.log('program-records-weeks-v199 ok');
