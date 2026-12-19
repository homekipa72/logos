'use strict';
/** v204: 처음 진입·이동선 다듬기 — 점검 개선 한꺼번에. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const home = read('js/logos-home.js');
const guide = read('js/guide.js');
const plans = read('js/plans-ui.js');
const app = read('js/app.js');
const badge = read('js/badge-progress.js');
const stats = read('js/stats.js');
const p40 = read('js/program-40weeks-ui.js');
const homeCss = read('css/logos-home.css');
const vaultCss = read('css/vaults.css');
const themeCss = read('css/theme.css');
const readCss = read('css/read.css');

assert.match(read('sw.js'), /CACHE_VERSION = 'v204-first-entry-nav-polish'/, 'CACHE_VERSION v204');
assert.ok(read('VSCODE.md').includes('v204-first-entry-nav-polish'), 'VSCODE 버전');

// 1·3·10·12 서재
assert.ok(homeCss.includes('main button.library-first-guide{border:1px solid var(--gold-text);background:var(--card);color:var(--ink)}'), '처음 안내 입구가 밝은 배경에서 보인다');
assert.ok(html.includes('가입 없이 바로 이용할 수 있고, 동기화는 선택입니다.'), '동기화 선택 명시');
for (const spine of ['73권 완독', '시간 순서', '성경통독과 영상 강의']) {
  assert.ok(home.includes("spine: '" + spine + "'"), '책등 설명: ' + spine);
}
assert.ok(home.includes('library-spine-desc'), '책등 설명 렌더');
assert.ok(homeCss.includes('writing-mode:vertical-rl'), '책등 세로 방향 유지');
for (const label of ['오늘의 말씀', '순례 묵상 노트', '증표·인증서 앨범']) {
  assert.ok(home.includes('>' + label + '</button>'), '한 줄 입구: ' + label);
}
assert.ok(home.includes('libraryQuickLinksHtml()'), '선택 화면 아래 한 줄 입구');

// 2 계획 방식
assert.ok(plans.includes("durationSel.disabled=m!=='days'"), '방식 따라 기간 선택 활성/비활성');
assert.ok(plans.includes("if(durationSel&&m==='days') durationSel.disabled=false"), '총 일수로 돌아오면 기간 선택 다시 활성');
assert.ok(plans.includes('기간은 하루 분량으로 자동 계산됩니다'), '비활성 이유 표시');
assert.ok(html.includes('id="planPaceAutoHint"'), '자동 계산 안내 자리');
assert.ok(plans.includes("toggle.textContent=planSkipSundays?'주일 제외 ✓':'주일 제외'"), '주일 제외 켜짐 표시');
assert.ok(plans.includes("toggle.setAttribute('aria-pressed',String(planSkipSundays))"), '주일 제외 aria-pressed');

// 4 안내
assert.ok(guide.includes("단계</p>"), '단계 번호 숫자 표시');
assert.ok(guide.includes('주차 목록에서 날마다 순례일기 작성을 눌러'), '순례일기 쓰는 위치');
assert.ok(guide.includes('!guideTouched'), '안내 상태 유지');
assert.ok(guide.includes('scrollToAnchor(5)'), '설정 앵커 재시도');

// 5 노트 작성 안내
assert.ok(html.includes('id="noteWriteGuide"'), '노트 작성 위치 안내');
assert.ok(html.includes('data-action="openNoteWriteGuide"'), '작성하러 가기 버튼');
assert.ok(app.includes('openNoteWriteGuide:'), '작성 이동 동작 등록');
assert.ok(app.includes('openPilgrimWeeks(active.id)'), '진행 중이면 주차 목록으로');

// 6 라벨
for (const [name, src] of [['html', html], ['home', home], ['plans', plans], ['p40', p40]]) {
  assert.ok(!src.includes('순례 일기'), name + ' 순례일기 통일');
}
assert.ok(p40.includes("item('notes', '순례 묵상 노트'"), '40주간 메뉴 순례 묵상 노트');
assert.ok(!p40.includes("item('notes', '묵상노트'"), '40주간 묵상노트 라벨 제거');

// 7 삭제·중단
assert.ok(html.includes('note-btn-danger" id="btnDeletePlan"'), '계획 삭제 위험 표시');
assert.ok(plans.includes('note-btn-danger" data-action="deleteCompletedPlan"'), '완료 기록 삭제 위험 표시');
assert.ok(home.includes("appConfirm('「' + title + '」을 중단할까요?"), '프로그램 중단 확인 창');
assert.ok(home.includes('같은 자리에서 이어서 시작할 수 있습니다'), '중단 복구 가능 명시');

// 8 다크
assert.ok(vaultCss.includes('.badge-card .badge-count{background:#172b43;color:#fff}'), '증표 배지 대비');
assert.ok(themeCss.includes('html[data-theme="dark"] .guide-signature{filter:none;background:#f3ead8'), '다크 시그니처 밝은 판');

// 9 읽기
assert.ok(html.indexOf('id="verseTapHint"') < html.indexOf('id="bibleText"'), '절 안내가 본문 위');
assert.ok(readCss.includes('body.verse-select-mode .read-nav-bottom{display:none}'), '구절 선택 시 장 이동 막대 숨김');
assert.ok(html.includes('id="readPlanTermHint"'), '계획 용어 설명');
assert.ok(html.includes('자동 재배분은 밀린 분량을 남은 기간에 다시 나누는 것'), '자동 재배분 설명');

// 11 사이드 메뉴
const nav = html.slice(html.indexOf('<nav class="nav"'), html.indexOf('</nav>', html.indexOf('<nav class="nav"')));
for (const label of ['>서재</button>', '>오늘의 말씀</button>', 'id="navReadBtn"', 'data-v="notes"', '>증표·인증서</button>', '>Logos Library 안내</button>', '>환경 설정</button>', 'id="adminNavButton"']) {
  assert.ok(nav.includes(label), '사이드 메뉴 유지: ' + label);
}
for (const gone of ['data-v="program40"', 'id="planNavBtn"', 'data-v="stats"', 'class="hidden" data-v="missa"']) {
  assert.ok(!nav.includes(gone), '사이드 메뉴 제거: ' + gone);
}

// 13 범위 탭·앨범 위계
assert.ok(badge.includes('다른 기록 보기'), '프로그램 안 범위 탭 이동 표시');
assert.ok(vaultCss.includes('.recognition-tabs .chip{font-size:16px'), '증표함/인증서함 큰 토글');
assert.ok(vaultCss.includes('#badgeFilterTabs .chip,#certEraTabs .chip{font-size:12px'), '시대 분류 작은 칩');

// 14 순례 지도
assert.ok(html.includes('id="pilgrimMapNext"'), '다음 읽을 곳 자리');
assert.ok(html.indexOf('id="pilgrimMapNext"') < html.indexOf('id="pilgrimMapMilestone"'), '다음 읽을 곳이 전체 진도 위');
assert.ok(stats.includes("'다음 읽을 곳 · '"), '다음 읽을 곳 문구');
assert.ok(stats.includes("'전체 진도 · '"), '전체 진도 분리');

// 15 설정 목차
assert.ok(html.includes('class="settings-toc"'), '설정 목차');
for (const id of ['settingsMember', 'settingsAppInstall', 'settingsTheme', 'settingsReading', 'settingsOverall', 'settingsBackup', 'settingsSync']) {
  assert.ok(html.includes('data-arg="' + id + '"'), '목차 이동: ' + id);
  assert.ok(html.includes('id="' + id + '"'), '설정 섹션: ' + id);
}
assert.ok(app.includes('gotoSettingsSection:'), '목차 이동 동작');

// 16 주차 목록 안내 한 번만
assert.strictEqual((plans.match(/날을 누르면 성경 본문이 바로 열립니다/g) || []).length, 1, '날 안내 문구는 한 번만');
assert.ok(plans.includes('pilgrim-week-guide'), '주차 제목 아래 안내문구');

// 안내 상태 유지 실행 확인
function loadGuide(states) {
  const host = { innerHTML: '' };
  const window = {
    matchMedia: () => ({ matches: false }),
    setTimeout: (fn) => fn(),
    view: () => {},
    readingProgramStates: () => states,
    toast: () => {},
  };
  const document = { getElementById: (id) => id === 'guideContent' ? host : { scrollIntoView() {} } };
  vm.runInNewContext(guide, { window, document, console, String, Array, Number });
  return { host, window };
}
const loaded = loadGuide([]);
loaded.window.setGuideMode('help');
loaded.window.setGuideHelpCategory('pace');
assert.ok(loaded.host.innerHTML.includes('기간·분량을 바꾸고 싶어요'), '주제 선택');
loaded.window.renderGuide();
assert.ok(loaded.host.innerHTML.includes('기간·분량을 바꾸고 싶어요'), '다녀와도 주제 유지');
assert.ok(!loaded.host.innerHTML.includes('다른 프로그램으로 바꿀 수 있나요?'), '다른 주제 답은 숨김');
loaded.window.setGuideStep(4);
assert.ok(loaded.host.innerHTML.includes('5/6단계'), '단계 숫자 표시');
loaded.window.renderGuide();
assert.ok(loaded.host.innerHTML.includes('5/6단계'), '다녀와도 단계 유지');

console.log('first-entry-nav-polish-v204 ok');
