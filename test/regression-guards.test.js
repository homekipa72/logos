'use strict';
/**
 * 파일 분리 후 누락·CSP 회귀를 잡는 가드 테스트
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

// --- persistVerseShelf 정의·호출 ---
const plansSrc = read('js/plans-storage.js') + '\n' + read('js/plans-ui.js');
const appSrc = read('js/app.js');
const verseShelfSrc = read('js/verse-shelf.js');
const backupSrc = read('js/backup.js');
assert.match(plansSrc, /function\s+persistVerseShelf\s*\(/, 'persistVerseShelf must be defined in plans-storage.js');
assert.match(verseShelfSrc, /persistVerseShelf\s*\(/, 'verse-shelf.js still calls persistVerseShelf');
assert.match(backupSrc, /persistVerseShelf\s*\(/, 'backup.js still calls persistVerseShelf');

// 동작: mock store에서 직렬화
const store = {};
const context = {
  store,
  verseShelf: [{ id: 'v1', type: 'bookmark' }],
  console
};
vm.runInNewContext(
  plansSrc.match(/function persistVerseShelf\(\)\{[^}]+\}/)[0] +
    '; persistVerseShelf();',
  context
);
assert.equal(store.verseShelf_v1, JSON.stringify([{ id: 'v1', type: 'bookmark' }]));

// --- badges: onclick 금지, data-action 사용 ---
const badgesSrc = ['js/badge-definitions.js', 'js/badge-progress.js', 'js/certificate-issue.js', 'js/certificate-vault.js', 'js/certificate-share.js'].map(read).join('\n');
assert.doesNotMatch(badgesSrc, /\sonclick\s*=/, 'badges.js must not emit onclick= attributes');
assert.match(badgesSrc, /data-action="openBadgeDetail"/, 'badge tiles use data-action');
assert.match(badgesSrc, /function\s+openBadgeDetail\s*\(/, 'openBadgeDetail defined');
assert.match(badgesSrc, /window\.openBadgeDetail\s*=/, 'openBadgeDetail exported on window');
assert.match(appSrc, /openBadgeDetail\s*:\s*function/, 'ACTIONS has openBadgeDetail');

// --- 전체 js 소스에서 HTML 속성형 onclick 금지 (api·test·vendor 제외) ---
const jsDir = path.join(root, 'js');
for (const name of fs.readdirSync(jsDir)) {
  if (!name.endsWith('.js') || name === 'vendor') continue;
  const src = read(path.join('js', name));
  // 문자열로 주입되는 onclick="..." 만 금지 (.onclick= 프로퍼티 할당은 허용)
  const attrOnclick = src.match(/onclick\s*=\s*["']/g) || [];
  assert.equal(attrOnclick.length, 0, `js/${name} must not contain onclick="..." strings`);
}

// --- index.html 인라인 핸들러·style ---
const html = read('index.html');
assert.doesNotMatch(html, /\s(on\w+)\s*=\s*["']/i, 'index.html no inline event attrs');
assert.doesNotMatch(html, /\sstyle\s*=\s*["']/, 'index.html no style attrs');

// --- 외부 CDN 의존 제거: CSP·로더 ---
for (const f of ['server.js', 'vercel.json']) {
  assert.doesNotMatch(read(f), /cdn\.jsdelivr\.net/, f + ' CSP must not allow the jsDelivr CDN');
}
const cloudSrc = read('js/cloud-account.js');
assert.doesNotMatch(cloudSrc, /https?:\/\/cdn\./, 'cloud-account.js must not load scripts from a CDN');
assert.match(cloudSrc, /script\.src = '\/js\/vendor\/supabase\.umd\.js'/, 'supabase-js loads from the local vendor file');
assert.match(read('server.js'), /req\.method !== 'GET' && req\.method !== 'HEAD'/, 'server allows GET and HEAD');

// --- E2E spec이 참조하는 id는 index.html에 있어야 한다 ---
// #badgeDeleteCancelBtn이 index.html에 없어 E2E 삭제 테스트가 30초 타임아웃으로 실패했다.
// (취소 버튼은 data-action만 있고 id가 없었다.) JS가 런타임에 만드는 id는 허용 목록에 둔다.
const certSpecIds = [...new Set([...read('test/certificate-image.spec.js').matchAll(/locator\(['"]#([A-Za-z][A-Za-z0-9_-]+)['"]\)/g)].map(m => m[1]))];
const dynamicIds = new Set([]); // 예: guideTopics는 js/guide.js가 런타임에 만든다
for (const id of certSpecIds) {
  if (dynamicIds.has(id)) continue;
  assert.ok(html.includes(`id="${id}"`), `certificate-image.spec.js uses #${id} but index.html has no id="${id}"`);
}

// --- 인증서 모달: 공유·저장은 하나의 버튼으로 ---
// #badgeShareBtn(공유)과 #badgeDownloadBtn(저장)을 #badgeShareSaveBtn 하나로 합쳤다.
// 공유가 안 되는 기기에서는 shareBadge가 바로 저장으로 넘어간다.
assert.ok(html.includes('id="badgeShareSaveBtn"'), 'certificate modal must have the combined #badgeShareSaveBtn');
assert.doesNotMatch(html, /id="badgeShareBtn"/, 'old separate share button must be gone');
assert.doesNotMatch(html, /id="badgeDownloadBtn"/, 'old separate download button must be gone');
assert.doesNotMatch(badgesSrc, /function\s+downloadBadgeCertificate\s*\(/, 'downloadBadgeCertificate must be removed (shareBadge covers download)');

console.log('regression-guards tests: OK (persistVerseShelf, badges data-action, no onclick attrs, E2E spec ids, single share-save button)');
