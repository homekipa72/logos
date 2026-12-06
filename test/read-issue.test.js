'use strict';
/**
 * 통독 화면 '나의 성경 통독 현황' 발급 + 증표 모달 정리 회귀 테스트 (브라우저 없이 실행)
 * 새 모델 (2026-12-04): 이름 입력은 환경 설정 '나의 정보'뿐이다. 증표 상세 모달과
 * 인증서함에는 입력란이 없다. 통독 화면에서 완료된 권은 바로 발급할 수 있다.
 * - readBookCertHtml(): 미완료 권은 빈 문자열(버튼 없음), 완료 권은 인증서 발급 대기/인증서 발급 완료.
 * - issueCertificateFromRead(): 이름이 없으면 발급하지 않고 설정으로 안내, 이름이 있으면 발급.
 * - 계획 완료 기록은 전역 통독 기록에도 반영된다 (setPlanChapterDone 미러 — 정적 확인).
 * - 증표 상세 모달에 디자인 이미지·이름 입력란이 없다 (정적 확인).
 */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

const store = { badgeCertificateName: '', badgeCertificateBaptismName: '' };
const isPlainObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const jget = (k, fb) => {
  try {
    const raw = store[k];
    if (raw == null) return fb;
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return isPlainObj(parsed) ? parsed : fb;
  } catch (e) { return fb; }
};
const chapterRead = {};
const toasts = [];
const views = [];
const inputs = {
  settingsMemberName: { value: '' },
  settingsMemberBaptism: { value: '' },
};
const doc = {
  getElementById: id => inputs[id] || null,
  querySelectorAll: () => [],
  addEventListener: () => {},
  activeElement: null,
};
const ctx = vm.createContext({
  console,
  store, jget, isPlainObj, chapterRead,
  document: doc,
  window: {},
  toast: msg => toasts.push(String(msg)),
  view: id => views.push(String(id)),
});
['js/data.js', 'js/certificate-assets.js', 'js/badge-definitions.js', 'js/badge-progress.js', 'js/certificate-issue.js', 'js/certificate-vault.js', 'js/certificate-share.js'].forEach(f => vm.runInContext(read(f), ctx));
const run = code => vm.runInContext(code, ctx);

// --- 1) 미완료 권은 버튼이 없다 ---
assert.equal(run("readBookCertHtml('book_0', 48, 50)"), '', '미완료 권에는 인증서 발급 버튼이 없어야 합니다.');
assert.equal(run("readBookCertHtml('book_0', 0, 50)"), '', '읽지 않은 권에는 인증서 발급 버튼이 없어야 합니다.');

// --- 2) 완료 권(미발급)은 발급 버튼 하나만 둔다 (7단계: 발급 가능 상태 표시는 없앴다) ---
const readyHtml = run("readBookCertHtml('book_0', 50, 50)");
assert.ok(!readyHtml.includes('발급 가능'), '완료된 권에는 발급 가능 상태 표시가 없어야 합니다.');
assert.ok(readyHtml.includes('인증서 발급 대기'), '완료된 권에는 인증서 발급 대기 버튼이 있어야 합니다.');
assert.ok(readyHtml.includes('data-action="issueCertificateFromRead"'), '발급 버튼은 통독 화면 발급 동작이어야 합니다.');
assert.ok(readyHtml.includes('data-arg="book_0"'), '발급 버튼에 권 ID가 있어야 합니다.');

// --- 3) 완료 권(발급됨)은 인증서 발급 완료 + 인증서 보기 (날짜 없음) ---
run(`certificateRecords={'LOGOS-2026-0001':{certificateNo:'LOGOS-2026-0001',defId:'book_0',count:1,issuedAt:'2026-12-01T09:00:00.000Z',memberName:'김요한'}};`);
const doneHtml = run("readBookCertHtml('book_0', 50, 50)");
assert.ok(doneHtml.includes('인증서 발급 완료'), '이미 발급된 권에는 인증서 발급 완료 표시가 있어야 합니다.');
assert.ok(!doneHtml.includes('2026'), '인증서 발급 완료 표시에는 날짜가 없어야 합니다.');
assert.ok(!doneHtml.includes('인증서 발급 대기'), '이미 발급된 권에는 발급 버튼이 없어야 합니다.');
assert.ok(!doneHtml.includes('issueCertificateFromRead'), '이미 발급된 권에는 발급 동작이 없어야 합니다.');
assert.ok(doneHtml.includes('인증서 보기'), '이미 발급된 권에는 인증서 보기 버튼이 있어야 합니다.');
run(`certificateRecords={};`);

// --- 4) 이름이 없으면 발급하지 않고 설정으로 안내한다 ---
store.badgeCertificateName = '';
store.badgeCertificateBaptismName = '';
inputs.settingsMemberName.value = '';
inputs.settingsMemberBaptism.value = '';
run(`badgeAwards={book_0:{count:1,firstAt:'2026-11-30T09:00:00.000Z',lastAt:'2026-11-30T09:00:00.000Z'}};badgeCompleteSnap={book_0:true};certificateRecords={};`);
for (let c = 1; c <= 50; c++) chapterRead['0:' + c] = true;
run("issueCertificateFromRead('book_0')");
assert.equal(run("Object.keys(certificateRecords).length"), 0, '이름이 없으면 인증서가 발급되면 안 됩니다.');
assert.ok(toasts.some(t => t.includes('나의 정보')), '이름이 없으면 환경 설정의 나의 정보로 안내해야 합니다.');
assert.ok(views.includes('settings'), '이름이 없으면 설정 화면으로 이동해야 합니다.');

// --- 5) 이름이 있고 통독이 완료되면 바로 발급된다 ---
toasts.length = 0; views.length = 0;
store.badgeCertificateName = '김요한';
store.badgeCertificateBaptismName = '요한';
run("issueCertificateFromRead('book_0')");
assert.equal(run("Object.keys(certificateRecords).length"), 1, '이름이 있고 통독이 완료되면 인증서가 발급되어야 합니다.');
const issuedNo = run("Object.values(certificateRecords)[0].certificateNo");
assert.match(issuedNo, /^LOGOS-\d{4}-\d{4,}$/, '발급된 인증번호는 간소화된 형식이어야 합니다.');
assert.equal(run("Object.values(certificateRecords)[0].memberName"), '김요한', '발급 기록에 설정의 이름이 들어가야 합니다.');
assert.ok(!views.includes('settings'), '이름이 있으면 설정 화면으로 가지 않아야 합니다.');

// --- 6) 통독이 미완료면 발급되지 않는다 ---
toasts.length = 0; views.length = 0;
Object.keys(chapterRead).forEach(k => delete chapterRead[k]);
run(`certificateRecords={};`);
run("issueCertificateFromRead('book_0')");
assert.equal(run("Object.keys(certificateRecords).length"), 0, '통독이 미완료면 인증서가 발급되면 안 됩니다.');
assert.ok(toasts.some(t => t.includes('모두 읽은 뒤')), '통독 미완료면 모두 읽은 뒤에 발급할 수 있다고 안내해야 합니다.');

// --- 7) 계획 완료 기록이 전역 통독 기록에 반영된다 (정적 확인) ---
const plansStorage = read('js/plans-storage.js');
assert.ok(plansStorage.includes('function mirrorChapterDoneGlobal'), '계획 완료를 전역 기록에 반영하는 함수가 있어야 합니다.');
const setPlanFn = plansStorage.slice(plansStorage.indexOf('function setPlanChapterDone'), plansStorage.indexOf('function togglePlanVerse'));
assert.ok(setPlanFn.includes('mirrorChapterDoneGlobal(key'), '계획으로 장을 완료하면 전역 통독 기록에도 반영되어야 합니다.');
assert.ok(plansStorage.includes('chapterRead[key]=true'), '전역 장 기록(chapterRead)이 함께 갱신되어야 합니다.');

// --- 8) 책별 진도는 순례 지도 책 행에서 본다 (통합 1단계: 통독 현황 삭제) ---
// 인증서 상태 표시(readBookCertHtml) 재사용과 증표 먼저 수여(checkBadgeAwards)는 그대로 둔다.
const appSrc = read('js/stats.js');
assert.ok(appSrc.includes('function getBookProgress('), '순례 지도에 책별 진도 모델이 있어야 합니다.');
assert.ok(!appSrc.includes('pilgrim-detail-plan'), '지도에 계획/누적 둘 다 표시 줄이 없어야 합니다.');
assert.ok(appSrc.includes('readBookCertHtml'), '통독 현황이 인증서 상태 표시를 재사용해야 합니다.');
assert.ok(appSrc.includes('checkBadgeAwards()'), '지도를 그릴 때 완료된 권의 증표가 먼저 수여되어야 합니다.');
assert.ok(!read('js/read-preview.js').includes('class="read-books-details'), '읽기 화면 미리보기에는 통독 현황이 없어야 한다');

// --- 9) 증표 상세 모달에 디자인 이미지·이름 입력란이 없다 (정적 확인) ---
const html = read('index.html');
assert.ok(!html.includes('id="badgeModalDesign"'), '증표 모달에 디자인 이미지가 없어야 합니다.');
assert.ok(!html.includes('id="badgeIssueName"'), '증표 모달에 성명 입력란이 없어야 합니다.');
assert.ok(!html.includes('id="badgeIssueBaptism"'), '증표 모달에 세례명 입력란이 없어야 합니다.');
assert.ok(!html.includes('id="badgeIssueNotice"'), '증표 모달에 발급 안내 문구가 없어야 합니다.');
assert.ok(html.includes('id="badgeIssueCertBtn"'), '증표 모달에 발급 버튼은 있어야 합니다.');
assert.ok(html.includes('id="badgeModalCertPanel"'), '발급 후 미리보기 패널은 있어야 합니다.');
assert.ok(html.includes('id="settingsMemberName"'), '환경 설정에 성명 입력란이 있어야 합니다.');

// --- 10) 통독 화면 발급/보기 버튼은 알약 형태다 ---
const pillReady = run("readBookCertHtml('book_0', 50, 50)");
assert.ok(pillReady.includes('class="badge-cert-chip read-cert-ready"'), '발급 버튼은 알약 클래스여야 합니다.');
assert.ok(!pillReady.includes('btn-compact-sm'), '발급하기 버튼에 큰 직사각형 버튼 클래스가 없어야 합니다.');
run(`certificateRecords={'LOGOS-2026-0001':{certificateNo:'LOGOS-2026-0001',defId:'book_0',count:1,issuedAt:'2026-12-01T09:00:00.000Z',memberName:'김요한'}};`);
const pillDone = run("readBookCertHtml('book_0', 50, 50)");
assert.ok(pillDone.includes('class="badge-cert-chip read-cert-done"'), '보기 버튼은 통독 완료 배지와 같은 클래스여야 합니다.');
assert.ok(!pillDone.includes('btn-compact-sm'), '보기 버튼에 큰 직사각형 버튼 클래스가 없어야 합니다.');
run(`certificateRecords={};`);
const css = require('./css-all').readCss();
assert.ok(css.includes('button.badge-cert-chip'), '알약 버튼 스타일이 있어야 합니다.');
assert.ok(css.includes('background:transparent'), '알약 버튼은 배지처럼 투명 배경이어야 합니다.');

// --- 11) 추가 발급 버튼이 모달에 없다 (정적 확인) ---
const badgesSrc = ['js/badge-definitions.js', 'js/badge-progress.js', 'js/certificate-issue.js', 'js/certificate-vault.js', 'js/certificate-share.js'].map(read).join('\n');
assert.ok(!badgesSrc.includes('추가 발급 · '), '증표 모달에 추가 발급 버튼이 없어야 합니다.');
assert.ok(!badgesSrc.includes('회차가 함께 표시됩니다'), '추가 발급 안내 문구가 없어야 합니다.');
assert.ok(!html.includes('추가 발급'), '화면에 추가 발급 버튼이 없어야 합니다.');
assert.ok(badgesSrc.includes('이미 발급된 인증서입니다'), '이미 발급된 경우 기존 인증서를 여는 가드가 있어야 합니다.');
// 관리자 재발급은 유지된다 (사용자 추가 발급과 다르다).
assert.ok(badgesSrc.includes('function reissueCertificateRecord'), '관리자 재발급 함수는 유지되어야 합니다.');

// --- 12) 이미 발급된 권을 통독 화면에서 다시 발급하면 새 기록이 생기지 않는다 ---
toasts.length = 0; views.length = 0;
for (let c = 1; c <= 50; c++) chapterRead['0:' + c] = true;
run("issueCertificateFromRead('book_0')");
assert.equal(run("Object.keys(certificateRecords).length"), 1, '첫 발급은 기록이 하나 생겨야 합니다.');
toasts.length = 0;
run("issueCertificateFromRead('book_0')");
assert.equal(run("Object.keys(certificateRecords).length"), 1, '다시 발급해도 새 기록이 생기면 안 됩니다.');
assert.ok(toasts.some(t => t.includes('이미 발급된 인증서입니다')), '다시 발급하면 이미 발급됐다고 안내해야 합니다.');

console.log('read-issue tests: OK (통독 화면 발급 버튼, 이름 없으면 설정 안내, 모달 입력란·디자인 이미지 없음, 알약 버튼, 추가 발급 없음)');
