'use strict';
/**
 * v177 성경통독 40주간.
 * - 데이터: 바이블 31 여정표 287항목(읽기 244·영상 41·복습 2), 주차별 영상 41개.
 * - 절 단위 정확 연동: 그날 배정 절이 모두 표시되어야 완료. 장을 나누는 날은 절 단위로 나뉜다.
 * - 복습일: 그 주 1–5일 완료 시 자동 완료. 영상 완료 기준 90% 이상.
 * - 주간 마스터 7/7, 퍼즐 40조각 + 41주 금빛 테두리·완주 증서.
 * - 화면·증서·일기 연결이 index.html·sw.js·배지 정의에 들어 있다.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const html = read('index.html');
const sw = read('sw.js');
const css = require('./css-all').readCss();

// books 전역 (data.js에서 이름·장수·코드 추출)
const dataSrc = read('js/data.js');
const booksMatch = dataSrc.match(/const books=\[([\s\S]*?)\n\];/);
assert.ok(booksMatch, 'books 배열이 있다');
const entries = [...booksMatch[1].matchAll(/\["([^"]+)",(\d+),(\d+),"([^"]+)"\]/g)]
  .map(x => [x[1], +x[2], +x[3], x[4]]);
assert.equal(entries.length, 73, '가톨릭 성경 73권');
globalThis.books = entries;
require('../js/program-40weeks-data.js');
const P = require('../js/program-40weeks.js');
const D = globalThis.Program40Data;

/* ---------- 데이터 무결성 ---------- */
assert.equal(D.PROGRAM40_META.name, '성경통독 40주간', '프로그램 이름');
assert.equal(D.PROGRAM40_META.weeks, 41, '41주');
assert.equal(D.PROGRAM40_DAYS.length, 287, '287항목');
const kinds = { 0: 0, 1: 0, 2: 0 };
for (const r of D.PROGRAM40_DAYS) {
  kinds[r[2]]++;
  assert.ok(r[0] >= 1 && r[0] <= 41, '주는 1–41');
  assert.ok(r[1] >= 1 && r[1] <= 7, '일은 1–7');
  for (const s of r[4]) {
    assert.ok(s[0] >= 0 && s[0] < 73 && s[3] >= 0 && s[3] < 73, '책 인덱스 범위');
    assert.ok(s[1] >= 1 && s[4] >= 1, '장 번호');
    assert.ok(s[1] <= entries[s[0]][2] && s[4] <= entries[s[3]][2], '장 번호가 책 장수 안');
  }
}
assert.deepEqual(kinds, { 0: 244, 1: 41, 2: 2 }, '읽기 244·영상 41·복습 2');
for (let w = 1; w <= 41; w++) {
  assert.equal(P.programWeekDays(w).length, 7, '주 ' + w + '는 7일');
}
assert.equal(D.PROGRAM40_VIDEOS.length, 41, '주간 영상 41개');
const videoIds = new Set(D.PROGRAM40_VIDEOS.map(v => v[0]));
assert.equal(videoIds.size, 41, '영상 id가 41개 모두 다르다');
assert.equal(D.PROGRAM40_VIDEOS[0][0], 'B_RDV91asIY', '1주 영상 id');
assert.equal(D.PROGRAM40_VIDEOS[40][0], 'D0qGwu59TKg', '41주 영상 id');
assert.equal(D.PROGRAM40_META.playlistId, 'PLRwKlaEeI6E3GlIahYIeewjbzngE2uxBc', '재생목록 id');

/* ---------- 범위 라벨 ---------- */
assert.equal(P.weekRangeLabel(1), '창세기 1,1–20,18', '1주 범위');
assert.equal(P.dayRangeLabel(P.programDay(1, 1)), '창세기 1,1–3,24', '1주 1일 범위');
assert.equal(P.dayRangeLabel(P.programDay(17, 1)), '시편 1–25편', '시편 범위');
assert.equal(P.dayRangeLabel(P.programDay(27, 3)), '아모스서 8,1–9,15 / 오바드야서 1장', '두 책 범위');
assert.equal(P.dayRangeLabel(P.programDay(28, 3)), '하까이서 1–2장 / 즈카르야서 1,1–3,10', '하까이서 범위');
assert.equal(P.weekRangeLabel(17), '시편 1–150편', '17주 범위');
// 정정: 3주 5일은 탈출기 15,27로 고친 값이다 (원문 15,2는 오기)
assert.equal(P.dayRangeLabel(P.programDay(3, 5)), '탈출기 13,17–15,27', '탈출기 정정');

/* ---------- 절 단위 완료 판정 ---------- */
const gn = { 1: 31, 2: 25, 3: 24, 4: 26, 5: 32, 6: 22, 7: 24, 8: 22, 9: 29, 10: 32, 11: 32, 12: 20, 13: 18, 14: 24, 15: 21, 16: 16, 17: 27, 18: 33, 19: 38, 20: 18 };
const totals = {};
for (const c in gn) totals['0:' + c] = gn[c];
const all = (from, to) => { const a = []; for (let v = from; v <= to; v++) a.push(v); return a; };
const marks = {};
for (let c = 1; c <= 20; c++) marks['0:' + c] = { done: false, verses: all(1, gn[c]) };
assert.equal(P.dayCompletion(P.programDay(1, 1), marks, totals).complete, true, '1주 1일 완료');
const missing = JSON.parse(JSON.stringify(marks));
missing['0:2'].verses = missing['0:2'].verses.filter(v => v !== 25);
assert.equal(P.dayCompletion(P.programDay(1, 1), missing, totals).complete, false, '한 절 빠지면 미완료');
// 갈라지는 장 (창세기 18장): 5일은 1–15절, 6일은 16–33절로 나뉜다
const split = {};
for (let c = 15; c <= 20; c++) split['0:' + c] = { done: false, verses: all(1, gn[c]) };
split['0:18'] = { done: false, verses: all(1, 15) };
assert.equal(P.dayCompletion(P.programDay(1, 5), split, totals).complete, true, '5일 완료 (18장 1–15절)');
assert.equal(P.dayCompletion(P.programDay(1, 6), split, totals).complete, false, '6일 미완료 (18장 16–33절 없음)');
split['0:18'] = { done: false, verses: all(1, 33) };
assert.equal(P.dayCompletion(P.programDay(1, 5), split, totals).complete, true, '18장 전부 표시 시 5일 완료');
assert.equal(P.dayCompletion(P.programDay(1, 6), split, totals).complete, true, '18장 전부 표시 시 6일 완료');
// '이 장 완료' 표시는 총 절 수 없이도 완료
assert.equal(P.dayCompletion(P.programDay(1, 1),
  { '0:1': { done: true, verses: [] }, '0:2': { done: true, verses: [] }, '0:3': { done: true, verses: [] } }, {}).complete,
  true, '장 완료 표시만으로 완료');
// 표시 없는 장은 총 절 수 없이 미완료로 판정한다 (받아올 것 없음)
let r = P.dayCompletion(P.programDay(1, 1), {}, {});
assert.equal(r.complete, false);
assert.deepEqual(r.needs, [], '표시 없는 장은 needs가 비어 있다');
// 표시 있는데 총 절 수 모르면 needs에 들어간다
r = P.dayCompletion(P.programDay(1, 1),
  { '0:1': { done: false, verses: all(1, 31) }, '0:2': { done: true, verses: [] }, '0:3': { done: false, verses: all(1, 24) } }, {});
assert.equal(r.complete, false);
assert.deepEqual(r.needs, ['0:1'], '1장 총 절 수가 needs에 들어간다');
// 주간 마스터: 1주 7일 모두 완료 시
const w1 = P.weekCompletion(1, marks, totals, true);
assert.equal(w1.master, true, '1주 7일 모두 완료 시 마스터');
assert.deepEqual(w1.days.map(d => d.complete), [true, true, true, true, true, true, true]);
const w1no = P.weekCompletion(1, marks, totals, false);
assert.equal(w1no.master, false, '영상 미완료 시 마스터 아님');
// 복습일: 39주 1–5일 완료 시 자동 완료
const m39 = {};
for (let d = 1; d <= 5; d++) {
  const e = P.programDay(39, d);
  for (const s of e[4]) {
    let bi = s[0], ch = s[1];
    for (;;) {
      m39[bi + ':' + ch] = { done: true, verses: [] };
      if (bi === s[3] && ch === s[4]) break;
      ch++; if (ch > entries[bi][2]) { bi++; ch = 1; }
    }
  }
}
assert.equal(P.reviewDayCompletion(39, m39, {}).complete, true, '39주 복습일 완료 (1–5일 완료 시)');
const m39short = Object.assign({}, m39);
delete m39short[Object.keys(m39short)[0]];
assert.equal(P.reviewDayCompletion(39, m39short, {}).complete, false, '1–5일 중 한 장 빠지면 복습일 미완료');
// 전체 현황: 아무것도 안 읽으면 현재 주는 1주
const o = P.overallCompletion({}, {}, {});
assert.equal(o.currentWeek, 1);
assert.deepEqual(o.mastered, []);
assert.equal(o.allDone, false);
// 영상 완료 기준 90%
assert.equal(P.videoComplete(0.9), true, '90% 시청은 완료');
assert.equal(P.videoComplete(0.899), false, '89.9% 시청은 미완료');
assert.equal(P.videoComplete(1), true);
// 퍼즐: 1–40주는 조각 1개씩, 41주는 마지막 완성 조각
assert.deepEqual(P.puzzlePieces([1, 2, 41]), { open: [0, 1], final: true });
assert.deepEqual(P.puzzlePieces([40]), { open: [39], final: false });

/* ---------- 화면·배선 ---------- */
assert.ok(html.includes('<section id="program40"'), '프로그램 화면이 있다');
assert.ok(html.includes('id="program40Root"'), '프로그램 화면 루트가 있다');
assert.ok(html.includes('id="logosProgramList"'), 'v187 Logos 홈 프로그램 목록 자리가 있다(기존 홈 카드 통합)');
assert.ok(!html.includes('data-v="program40"'), 'v204: 사이드 메뉴 40주간 직접 입구는 없다');
assert.ok(html.includes('<script src="/js/program-40weeks-data.js" defer></script>'), '데이터 스크립트가 있다');
assert.ok(html.includes('<script src="/js/program-40weeks.js" defer></script>'), '도메인 스크립트가 있다');
assert.ok(html.includes('<script src="/js/program-40weeks-ui.js" defer></script>'), '화면 스크립트가 있다');
assert.ok(html.includes('id="sheetGratitude"'), '작성 시트에 오늘의 감사 칸이 있다');
assert.ok(html.includes('id="sheetVerse"'), '작성 시트에 오늘의 말씀 칸이 있다');
assert.ok(html.includes('오늘의 말씀'), '일기 양식이 오늘의 말씀이다');
assert.ok(html.includes('이유와 느낌'), '일기 양식이 이유와 느낌이다');
assert.ok(html.includes('말씀 살기'), '일기 양식이 말씀 살기이다');
assert.ok(html.includes('오늘의 감사'), '일기 양식이 오늘의 감사이다');
assert.ok(read('js/program-40weeks-ui.js').includes('/icons/program-40weeks-puzzle.webp'), '퍼즐 이미지를 쓴다');
assert.ok(read('js/program-40weeks-ui.js').includes('youtube.com/iframe_api'), '유튜브 IFrame API를 쓴다');
assert.ok(read('js/program-40weeks-ui.js').includes('recordVideoProgress'), '영상 진행률을 저장한다');

/* ---------- 캐시·버전 ---------- */
assert.ok(sw.includes("CACHE_VERSION = 'v208-today-note-web-simplify'"), 'CACHE_VERSION v177');
for (const f of ['/js/program-40weeks-data.js', '/js/program-40weeks.js', '/js/program-40weeks-ui.js',
  '/css/program-40weeks.css', '/icons/program-40weeks-puzzle.webp']) {
  assert.ok(sw.includes("'" + f + "'"), 'SHELL에 ' + f + '가 있다');
}
// 로컬 e2e 서버도 프로그램 스크립트를 서빙해야 한다. 빠지면 화면 틀만 열리고
// program40Root가 빈 채로 남는다(v183 e2e에서 확인).
{
  const server = read('server.js');
  for (const f of ['/js/program-40weeks-data.js', '/js/program-40weeks.js', '/js/program-40weeks-ui.js']) {
    assert.ok(server.includes("['" + f + "', ['" + f.slice(1) + "'"),
      'server.js 허용 목록에 ' + f + '가 있다');
  }
}
// 홈 카드가 로컬 e2e에 그려지면서 다크 색 대비 위반이 드러났다(A11Y-04).
// 0/41주와 완료 문구는 다크에서 밝은 색으로 바꿔야 한다.
assert.ok(css.includes('html[data-theme="dark"] .program40-master-count{color:var(--gold-text)}'),
  '다크 홈 카드 주간 마스터 수는 밝은 금색이다');
assert.ok(css.includes('html[data-theme="dark"] .program40-done{color:var(--ok-text)}'),
  '다크 완료 문구는 밝은 완료색이다');
// 행이 <button>이라 다크 전역 버튼 규칙이 파란 배경으로 칠하면 muted 문구
// 대비가 깨진다(A11Y-04 dark/program40 41건). 카드 바탕을 되돌려야 한다.
assert.ok(css.includes('html[data-theme="dark"] .program40-week-row,\nhtml[data-theme="dark"] .program40-day-row{background:var(--card);color:var(--ink);border-color:var(--line)}'),
  '다크 주간·요일 행은 카드 바탕과 본문 글자색이다');

/* ---------- 증서 ---------- */
const defsSrc = read('js/badge-definitions.js');
assert.ok(defsSrc.includes("id:'weekly-master'"), '주간 마스터 증표 정의가 있다');
assert.ok(defsSrc.includes("id:'program40-complete'"), '완주 증표 정의가 있다');
assert.ok(defsSrc.includes("sentence:'말씀이 사람이 되시어 우리 가운데 사셨다'"), '증서 말씀이 요한 1,14이다');
assert.ok(defsSrc.includes("ref:'요한 1,14'"), '증서 말씀 출처가 요한 1,14이다');
assert.ok(defsSrc.includes("if(def.id==='weekly-master') return '주간 마스터'"), '주간 마스터 증서 제목이 있다');
assert.ok(defsSrc.includes("if(def.id==='program40-complete') return '성경통독 40주간 완주 인증'"), '완주 증서 제목이 있다');
const issueSrc = read('js/certificate-issue.js');
assert.ok(issueSrc.includes('function saveProgramCertificateRecord'), '프로그램 증서 기록 함수가 있다');
assert.ok(issueSrc.includes("'제'+programWeek+'주 과정을 마쳤습니다"), '주간 마스터 증서 문안이 있다');
assert.ok(issueSrc.includes('가톨릭 성경 73권 전체를 완독하였습니다'), '완주 증서 문안이 있다');
const progressSrc = read('js/badge-progress.js');
assert.ok(progressSrc.includes('if(def.program40) continue;'), '기존 증표 수여 순회에서 프로그램 증표는 제외한다');
assert.ok(progressSrc.includes('program40IssuedWeeks'), '프로그램 진행률은 발급된 주 수로 본다');
// 일기: 오늘의 감사·시간이 저장된다
const notesSrc = read('js/notes.js');
assert.ok(notesSrc.includes('gratitude:o.gratitude'), '일기에 오늘의 감사가 저장된다');
assert.ok(notesSrc.includes("time:o.time"), '일기에 시간이 저장된다');
assert.ok(notesSrc.includes('<b>오늘의 감사</b>'), '일기 보기에 오늘의 감사가 보인다');
assert.ok(read('js/verse-note.js').includes('gratitude:grat'), '일기 저장이 오늘의 감사를 넘긴다');
// CSS: 퍼즐 격자 8×5, 영상 16:9
assert.ok(css.includes('.program40-puzzle-grid'), '퍼즐 격자 CSS가 있다');
assert.ok(css.includes('grid-template-columns:repeat(8,minmax(0,1fr))'), '퍼즐은 8열이다');
assert.ok(css.includes('grid-template-rows:repeat(5,minmax(0,1fr))'), '퍼즐은 5행이다');
assert.ok(css.includes('.program40-video-wrap'), '영상 틀 CSS가 있다');
assert.ok(css.includes('aspect-ratio:16/9'), '영상은 16:9이다');

/* ---------- v178: 브라우저 전역 스코프 회귀 + 영상 CSP ---------- */
// data.js의 books는 const 선언이라 globalThis에 붙지 않는다. 스크립트를
// 브라우저처럼 같은 전역 스코프에 차례로 불러 주차 범위가 그려지는지 본다.
{
  const vm = require('node:vm');
  const ctx = vm.createContext({ console });
  ctx.globalThis = ctx;
  for (const f of ['js/data.js', 'js/program-40weeks-data.js', 'js/program-40weeks.js']) {
    vm.runInContext(read(f), ctx, { filename: f });
  }
  assert.equal(ctx.Program40.weekRangeLabel(1), '창세기 1,1–20,18', '브라우저 스코프에서 1주 범위가 그려진다');
  assert.equal(ctx.Program40.weekRangeLabel(17), '시편 1–150편', '시편은 편 단위로 그려진다');
}
// 이렛날 영상: 유튜브 IFrame API 스크립트와 프레임만 CSP에서 허용한다.
for (const f of ['vercel.json', 'server.js']) {
  const src = read(f);
  assert.ok(src.includes("script-src 'self' https://www.youtube.com"), f + ' script-src에 유튜브 허용');
  assert.ok(src.includes('frame-src https://www.youtube.com'), f + ' frame-src에 유튜브 허용');
  const scriptSrc = (src.match(/script-src [^;"]+/) || [''])[0];
  assert.ok(scriptSrc && !scriptSrc.includes("'unsafe-inline'"), f + ' script-src에 unsafe-inline 없음');
}

/* ---------- v179: 행 글자색 + 닫힌 퍼즐 조각 가림 ---------- */
// 전역 button{color:white}를 행이 되돌리지 않아 흰 배경에 흰 글자가 됐다.
// 행은 테마 변수 배경·글자·테두리를 함께 지정해야 한다.
{
  const css = read('css/program-40weeks.css');
  for (const row of ['.program40-week-row{', '.program40-day-row{']) {
    const rule = css.slice(css.indexOf(row), css.indexOf('}', css.indexOf(row)));
    assert.ok(rule.includes('background:var(--card)'), row + ' 배경은 테마 카드색');
    assert.ok(rule.includes('color:var(--ink)'), row + ' 글자색은 테마 잉크색');
    assert.ok(rule.includes('border:1px solid var(--line)'), row + ' 테두리는 테마 선색');
  }
  // 받지 않은 조각은 색이 거의 드러나지 않게 가리고, 받은 조각은 선명하게 둔다.
  assert.ok(css.includes('.program40-piece.closed{background:rgba(24,45,73,.93)}'), '닫힌 조각은 93% 가림');
  assert.ok(css.includes('.program40-piece.open{background:transparent}'), '열린 조각은 투명');
}

/* ---------- v180: 동기화·백업 포함 + 완료 리본·요일 띠 ---------- */
{
  const core = read('js/cloud-core.js');
  assert.ok(core.includes("'program40weeks_v1'"), '동기화 목록에 프로그램 상태가 있다');
  const sync = read('js/cloud-sync.js');
  assert.ok(sync.includes('function mergeProgram40State'), '프로그램 상태 병합 함수가 있다');
  assert.ok(sync.includes("key === 'program40weeks_v1'"), '병합에서 프로그램 상태를 특별 규칙으로 합친다');
  const backup = read('js/backup.js');
  assert.ok(backup.includes('program40weeks:'), '백업 내보내기에 프로그램 상태가 있다');
  assert.ok(backup.includes('store.program40weeks_v1=JSON.stringify'), '백업 가져오기에서 프로그램 상태를 복원한다');
  const ui = read('js/program-40weeks-ui.js');
  assert.ok(ui.includes('program40-ribbon'), '완료한 주에 리본 표식이 있다');
  assert.ok(ui.includes("weekDone ? ' done' : ''"), '완료한 주 행에 done 클래스가 붙는다');
  assert.ok(ui.includes("weekCurrent ? ' current' : ''"), '진행 중인 주 행에 current 클래스가 붙는다');
  assert.ok(ui.includes("d.complete ? ' done' : ''"), '완료한 요일 행에 done 클래스가 붙는다');
  const css = read('css/program-40weeks.css');
  assert.ok(css.includes('.program40-week-row.done{background:var(--soft-2);color:var(--muted)'), '완료한 주는 가라앉는다');
  assert.ok(css.includes('.program40-week-row.current{border:2px solid var(--navy)}'), '진행 중인 주는 남색 테두리');
  assert.ok(css.includes('.program40-ribbon{'), '리본 CSS가 있다');
  assert.ok(css.includes('.program40-day-row.done::before'), '완료한 요일은 왼쪽 띠로 구분한다');
}

/* ---------- v183: 첫날–이렛날 + 선택형 요일 표시 ---------- */
{
  assert.deepEqual(P.DAY_NAMES, ['첫날', '이튿날', '사흗날', '나흗날', '닷샛날', '엿샛날', '이렛날'],
    '한 주의 날 이름은 첫날부터 이렛날까지');
  assert.equal(P.dayLabel(1, P.defaultProgramState()), '첫날', '기본값은 요일을 표시하지 않는다');
  assert.equal(P.dayLabel(7, { showWeekday: true, startWeekday: 1 }), '이렛날 · 주일',
    '월요일 시작이면 이렛날은 주일');
  assert.equal(P.dayLabel(1, { showWeekday: true, startWeekday: 3 }), '첫날 · 수요일',
    '시작 요일을 고르면 실제 요일을 함께 표시한다');
  assert.equal(P.dayLabel(7, { showWeekday: true, startWeekday: 3 }), '이렛날 · 화요일',
    '수요일 시작이면 이렛날은 화요일');
  assert.equal(P.normalizeProgramState({ showWeekday: 'yes', startWeekday: 9 }).showWeekday, false,
    '잘못된 요일 표시 값은 꺼짐으로 정리한다');
  assert.equal(P.normalizeProgramState({ startWeekday: 9 }).startWeekday, 1,
    '잘못된 시작 요일은 월요일로 정리한다');
  globalThis.store = {};
  const saved = P.setWeekdayDisplay(true, 3);
  assert.equal(saved.showWeekday, true, '요일 표시를 켤 수 있다');
  assert.equal(P.loadProgramState().startWeekday, 3, '시작 요일이 저장된다');
  delete globalThis.store;
  const ui = read('js/program-40weeks-ui.js');
  assert.ok(ui.includes('program40WeekdaySettingHtml'), '요일 표시 선택 화면이 있다');
  assert.ok(ui.includes('data-arg="weekday-display:'), '요일 표시 켜기·끄기 동작이 있다');
  assert.ok(ui.includes('data-arg="start-weekday:'), '첫날 요일 선택 동작이 있다');
  assert.ok(!ui.includes('월–토 읽기'), '월–토 고정 표시는 없다');
  assert.ok(!ui.includes('주일 영상'), '주일 영상 고정 표시는 없다');
  const app = read('js/app.js');
  assert.ok(app.includes("kind==='weekday-display'"), '요일 표시 동작이 연결돼 있다');
  assert.ok(app.includes("kind==='start-weekday'"), '시작 요일 동작이 연결돼 있다');
  const backup = read('js/backup.js');
  assert.ok(backup.includes('showWeekday:p.showWeekday===true'), '백업 복원에 요일 표시 설정이 있다');
}

/* ---------- v181: 리본이 글을 가리지 않게 + 요일 띠 12px·가라앉히기 ---------- */
{
  const css = read('css/program-40weeks.css');
  assert.ok(css.includes('.program40-week-list .program40-week-row.done{background:var(--soft-2);color:var(--muted);padding-left:52px}'),
    '완료한 주는 목록 선택자로 여백 우선순위를 높여 리본 뒤에 글이 온다');
  assert.ok(css.includes('.program40-day-list .program40-day-row.done{background:var(--soft-2);color:var(--muted);padding-left:26px}'),
    '완료한 요일도 가라앉고 띠 뒤에 글이 온다');
  assert.ok(css.includes('.program40-day-row.done::before{content:"";position:absolute;left:0;top:0;bottom:0;width:12px'),
    '요일 왼쪽 띠는 12px로 두껍다');
  assert.ok(css.includes('html[data-theme="dark"] .program40-day-row.done{background:#151b25}'),
    '다크 모드에서도 완료한 요일이 가라앉는다');
}


/* ---------- v184: 진행률 바 CSP·원본 데이터·안내 문장·증표함 전용 묶음 ---------- */
{
  const ui = read('js/program-40weeks-ui.js');
  assert.ok(!ui.includes('style="width:'), '영상 진행률 바에 인라인 스타일이 없다 (CSP style-src 차단 방지)');
  assert.ok(ui.includes('id="program40VideoFill" data-pct="'), '진행률 바는 data-pct 방식으로 첫 표시를 한다');
  const guide = read('js/guide.js');
  assert.ok(guide.includes('이름은 원 프로그램명을 따랐지만 실제 여정은 41주입니다'),
    '안내에 40주간 명칭과 41주 진행의 이유가 있다');
  const gen = read('scripts/gen-program-40weeks-data.js');
  assert.ok(gen.includes("path.join(root, 'scripts', 'data', 'bible31-scope.json')"),
    '생성 스크립트 기본 입력이 저장소 안 원본을 가리킨다');
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'scripts', 'data', 'bible31-scope.json')),
    '여정표 원본 JSON이 저장소에 있다');
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'scripts', 'data', 'bible31-videos.json')),
    '영상 목록 원본 JSON이 저장소에 있다');
  const vault = read('js/certificate-vault.js');
  assert.ok(vault.includes('function program40VaultCardHtml()'), '증표함 전용 묶음 대표 카드가 있다');
  assert.ok(vault.includes("if(def.program40Complete) return '';"), '완주 카드는 전용 묶음 안에 함께 보인다');
  const app = read('js/app.js');
  assert.ok(app.includes('openProgram40Certs: function()'), '대표 카드 이동 동작이 연결돼 있다');
}

/* ---------- v185: 프로그램 상단 항목 메뉴 · 증표·인증서 항목 ---------- */
{
  const ui = read('js/program-40weeks-ui.js');
  assert.ok(ui.includes('function program40TopMenuHtml(active)'), '상단 항목 메뉴가 있다');
  assert.ok(ui.includes("program40TopMenuHtml('weeks')"), '주차 목록에 상단 메뉴가 붙는다');
  assert.ok(ui.includes("program40TopMenuHtml('certs')"), '증표·인증서에 상단 메뉴가 붙는다');
  assert.ok(ui.includes('function program40CertsHtml()'), '증표·인증서 화면이 있다');
  assert.ok(ui.includes("mode: 'certs'"), '증표·인증서 모드로 이동한다');
  assert.ok(ui.includes('data-action="openCertificateRecord"'), '증서 행을 눌러 열람·공유로 연다');
  assert.ok(!ui.includes('program40PuzzleHtml'), '옛 퍼즐 단독 화면은 없다');
  const vault = read('js/certificate-vault.js');
  assert.ok(vault.includes('data-action="openProgram40Certs"'), '대표 카드는 프로그램 증표·인증서로 이동한다');
  assert.ok(!vault.includes('program40VaultDetailHtml'), '증표함 맨 아래 펼침 상세는 없다');
  assert.ok(!vault.includes('toggleProgram40Vault'), '대표 카드 펼치기 동작은 없다');
  const css = read('css/program-40weeks.css');
  assert.ok(css.includes('.program40-top-menu'), '상단 항목 메뉴 스타일이 있다');
  // v188: 주차 상세에도 상단 메뉴를 붙이고 하단 중복 버튼은 없앤다.
  assert.ok((ui.match(/program40TopMenuHtml\('weeks'\)/g) || []).length >= 2,
    '주차 목록과 주차 상세 모두 상단 메뉴가 붙는다');
  assert.ok(!ui.includes('주 목록으로'), '주차 상세 하단 중복 버튼이 없다');
  assert.ok(/\.program40-top-menu\{[^}]*position:sticky/.test(css),
    '상단 항목 메뉴는 스크롤해도 고정된다');
  // v190(1-A): 일기 쓰기는 주차·일자·범위 출처를 기록에 남기고,
  // 주차 상세 일자 행에 일기 작성 표시가 붙는다.
  assert.ok(ui.includes("programId: 'program40'"), '일기 출처에 프로그램 구분이 들어간다');
  assert.ok(ui.includes('pendingNoteContext'), '일기 쓰기가 출처를 저장 단계로 넘긴다');
  assert.ok(ui.includes('묵상 ✓'), '주차 상세 완료 표시 옆에 묵상 표시가 있다 (v193 이름 변경)');
  assert.ok(ui.includes('program40DiaryWritten'), '일기 여부는 기록의 context로 판단한다');
}

console.log('program-40weeks v177 tests: OK (287 entries, verse-level linking, review days, 90% video, weekly master, puzzle, certificates, diary)');
