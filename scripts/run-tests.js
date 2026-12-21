'use strict';
/**
 * npm test 실행기 (진단 5번).
 *
 * 예전에는 package.json의 "test" 스크립트에 테스트 파일 48개를 긴 `&&` 체인으로
 * 직접 나열했습니다. 파일을 추가·이동할 때 스크립트 갱신을 놓치면 그 테스트가
 * 조용히 실행되지 않았습니다. 이제 목록은 이 파일의 TEST_FILES 한곳에서 관리하고,
 * `npm test`는 이 실행기를 부릅니다.
 *
 * 동작:
 * 1. test/ 폴더를 스캔해 테스트 파일 목록을 구합니다.
 *    (`*.test.js`, `*.test.mjs`, `*.node.js`. Playwright `*.spec.js`는
 *    `npm run test:e2e`가 돌리므로 여기서 제외합니다.)
 * 2. 스캔 결과가 TEST_FILES와 다르면 실패합니다. 새 테스트 파일을 추가했으면
 *    TEST_FILES에도 추가해야 하고, 파일을 지웠으면 여기서도 지워야 합니다.
 *    이렇게 해야 테스트가 조용히 빠지는 일이 없습니다.
 * 3. TEST_FILES 순서대로 `node <파일>`을 실행합니다. 실패해도 다음 파일까지
 *    전부 돌린 뒤 요약을 출력하고, 실패가 하나라도 있으면 종료 코드 1로 끝냅니다.
 *    (예전 `&&` 체인은 첫 실패에서 멈춰 뒤 테스트 결과를 볼 수 없었습니다.)
 *
 * 사용법:
 *   npm test                              # 전체 실행
 *   npm run test:list                     # 실행할 파일 목록만 출력
 *   node scripts/run-tests.js test/guide.test.js   # 파일 하나만 실행
 */
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');

// 실행 순서: 예전 package.json "test" 체인과 같은 순서입니다. 순서를 바꾸면
// 순서에 의존하는 테스트가 깨질 수 있으므로, 순서 변경은 별도 PR로 다룹니다.
const TEST_FILES = [
  'test/missa-parse.test.js',
  'test/extract-verses.test.js',
  'test/bible-content.test.js',
  'test/certificate-number.test.js',
  'test/certificate-assets.test.js',
  'test/vault-admin.test.js',
  'test/certificate-identity.test.js',
  'test/read-issue.test.js',
  'test/vault-cleanup.test.js',
  'test/restart-guard.test.js',
  'test/cert-admin-gate.test.js',
  'test/certificate-issue.test.js',
  'test/bible-reader-workflow.test.js',
  'test/schedule-range.test.js',
  'test/completed-plan-recovery.test.js',
  'test/notes-domain.test.js',
  'test/notes-workflow.test.js',
  'test/note-sheet-v192.test.js',
  'test/note-separation-v193.test.js',
  'test/logos-library-v194.test.js',
  'test/program-pause-records-v196.test.js',
  'test/library-c-home-v197.test.js',
  'test/direct-navigation-v198.test.js',
  'test/program-records-weeks-v199.test.js',
  'test/pilgrim-note-library-v200.test.js',
  'test/library-menu-signature-v201.test.js',
  'test/album-chrono-labels-v202.test.js',
  'test/guide-start-help-v203.test.js',
  'test/first-entry-nav-polish-v204.test.js',
  'test/album-label-menu-trim-v205.test.js',
  'test/plan-menu-rename-v206.test.js',
  'test/note-menu-font-size-v207.test.js',
  'test/today-note-web-simplify-v208.test.js',
  'test/plan-map-hide-v209.test.js',
  'test/date-local-v210.test.js',
  'test/backup-restore-v210.test.js',
  'test/unused-safe-cleanup-v211.test.js',
  'test/settings-domain.test.js',
  'test/settings-workflow.test.js',
  'test/account-config.test.js',
  'test/account-schema.test.js',
  'test/modular-3-cloud-account.test.js',
  'test/modular-4-css-split.test.js',
  'test/api-cache.test.js',
  'test/bible-handler.test.js',
  'test/server-routes.test.js',
  'test/client-ip.test.js',
  'test/regression-guards.test.js',
  'test/guide.test.js',
  'test/start-window.test.js',
  'test/beta-fixes-v169.test.js',
  'test/read-entry-v170.test.js',
  'test/verse-select-v171.test.js',
  'test/phone-header-v176.test.js',
  'test/post-beta-v172.test.js',
  'test/malssumgil-step9-plan-restore.test.js',
  'test/malssumgil-step10-plan-fixes.test.js',
  'test/pilgrim-create.test.js',
  'test/map-integration-step1.test.js',
  'test/map-integration-step2.test.js',
  'test/map-integration-step3.test.js',
  'test/map-integration-step4.test.js',
  'test/map-fixes.test.js',
  'test/malssumgil-step1-home.test.js',
  'test/malssumgil-step2-reading.test.js',
  'test/malssumgil-step2b-home-button.test.js',
  'test/malssumgil-step3-map.test.js',
  'test/malssumgil-step3b-map-polish.test.js',
  'test/malssumgil-step4-vaults.test.js',
  'test/malssumgil-step5-map-plan-fix.test.js',
  'test/malssumgil-step6-phone-map-create.test.js',
  'test/malssumgil-step7-buttons-guide.test.js',
  'test/malssumgil-step8-cert-yellow-nav.test.js',
  'test/ui-smoke.node.js',
  'test/a11y-markup.test.js',
  'test/contrast.test.js',
  'test/vendor-supabase.test.js',
  'test/badge-definitions.test.mjs',
  'test/logos-brand-v2.test.js',
  'test/design2-5-weekly-summary.test.js',
  'test/design2-all-remaining.test.js',
  'test/design3-step1-home-button.test.js',
  'test/home-button-v186.test.js',
  'test/logos-home-v187.test.js',
  'test/logos-home-stats-read.test.js',
  'test/dst-calendar-days.test.js',
  'test/program-40weeks-v177.test.js',
];

function isTestFile(name) {
  return /\.test\.(js|mjs)$/.test(name) || /\.node\.js$/.test(name);
}

function discoverTestFiles() {
  return fs.readdirSync(path.join(root, 'test')).filter(isTestFile).sort();
}

function checkList() {
  const discovered = discoverTestFiles();
  const listed = new Set(TEST_FILES.map((f) => path.basename(f)));
  const missing = TEST_FILES.filter((f) => !fs.existsSync(path.join(root, f)));
  const unlisted = discovered.filter((f) => !listed.has(f));
  const problems = [];
  if (missing.length > 0) {
    problems.push('목록에는 있으나 파일이 없습니다: ' + missing.join(', '));
  }
  if (unlisted.length > 0) {
    problems.push(
      'test/에 있으나 TEST_FILES에 없습니다: ' + unlisted.join(', ') +
      ' — scripts/run-tests.js의 TEST_FILES에 추가하세요.'
    );
  }
  if (TEST_FILES.length !== new Set(TEST_FILES).size) {
    problems.push('TEST_FILES에 중복된 파일이 있습니다.');
  }
  return problems;
}

function runOne(file) {
  const result = spawnSync(process.execPath, [file], { cwd: root, stdio: 'inherit' });
  if (result.error) {
    console.error('실행 실패: ' + file + ' (' + result.error.message + ')');
    return false;
  }
  return result.status === 0;
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes('--list')) {
    TEST_FILES.forEach((f) => console.log(f));
    console.log('총 ' + TEST_FILES.length + '개');
    return 0;
  }
  const only = args.filter((a) => !a.startsWith('--'));
  const problems = checkList();
  if (problems.length > 0) {
    problems.forEach((p) => console.error('run-tests: ' + p));
    return 1;
  }
  const targets = only.length > 0 ? only : TEST_FILES;
  const failed = [];
  for (const file of targets) {
    console.log('\n=== ' + file + ' ===');
    if (!runOne(file)) failed.push(file);
  }
  console.log('\n--- npm test 결과: ' + (targets.length - failed.length) + '/' + targets.length + '개 통과 ---');
  if (failed.length > 0) {
    console.log('실패:');
    failed.forEach((f) => console.log('  - ' + f));
    return 1;
  }
  return 0;
}

process.exitCode = main();
