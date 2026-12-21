'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.join(__dirname, '..');
const domain = fs.readFileSync(path.join(root, 'js/plans-domain.js'), 'utf8');
const match = domain.match(/function ymdLocal\(d\)\{[^\n]+\}/);
assert.ok(match, '공통 ymdLocal helper가 존재한다');
const helper = match[0];

for (const zone of ['Pacific/Kiritimati', 'Asia/Seoul', 'UTC', 'America/Los_Angeles']) {
  const result = spawnSync(
    process.execPath,
    ['-e', `${helper}; process.stdout.write(ymdLocal(new Date(2027, 11, 5, 0, 30)));`],
    { encoding: 'utf8', env: { ...process.env, TZ: zone } }
  );
  assert.equal(result.status, 0, `${zone} helper 실행 성공`);
  assert.equal(result.stdout, '2027-12-05', `${zone}에서 로컬 달력 날짜 유지`);
}

assert.match(domain, /baseEndStr=isNaN\(baseEnd\.getTime\(\)\)\?'':ymdLocal\(baseEnd\)/);
assert.match(domain, /endStr=isNaN\(end\.getTime\(\)\)\?'':ymdLocal\(end\)/);

const jsFiles = fs.readdirSync(path.join(root, 'js')).filter(name => name.endsWith('.js'));
for (const name of jsFiles) {
  const source = fs.readFileSync(path.join(root, 'js', name), 'utf8');
  assert.doesNotMatch(
    source,
    /toISOString\(\)\.slice\(0,\s*10\)/,
    `${name}: 날짜만 쓰는 값에 UTC 직렬화를 쓰지 않는다`
  );
}

console.log('date-local-v210 tests: OK (UTC+14, KST, UTC, Los Angeles local dates)');
