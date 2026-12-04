'use strict';
// 서비스 워커가 캐시하는 앱 파일이 바뀌었는데 CACHE_VERSION이 그대로면 배포를 막습니다.
// 통과하면 현재 상태를 .shell-hash.json에 기록해 다음 배포의 기준으로 삼습니다.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = path.join(__dirname, '..');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const versionMatch = sw.match(/CACHE_VERSION\s*=\s*['"]([^'"]+)/);
if (!versionMatch) { console.error('CACHE_VERSION not found in sw.js'); process.exit(1); }
const version = versionMatch[1];

const shellBlock = sw.match(/const SHELL = \[([\s\S]*?)\];/);
if (!shellBlock) { console.error('SHELL list not found in sw.js'); process.exit(1); }
const urls = [...shellBlock[1].matchAll(/'([^']+)'/g)].map(m => m[1]);

const hash = crypto.createHash('sha256');
for (const url of urls) {
  const rel = url === '/' ? 'index.html' : decodeURIComponent(url.replace(/^\//, ''));
  const file = path.join(root, rel);
  if (!fs.existsSync(file)) { console.error('SHELL file missing: ' + url); process.exit(1); }
  hash.update(url + '\0').update(fs.readFileSync(file));
}
hash.update('sw-shell-list\0' + urls.join('|'));
const digest = hash.digest('hex');

const recordPath = path.join(root, '.shell-hash.json');
const record = fs.existsSync(recordPath) ? JSON.parse(fs.readFileSync(recordPath, 'utf8')) : null;

if (record && record.hash !== digest && record.version === version) {
  console.error('앱 파일이 바뀌었지만 CACHE_VERSION(' + version + ')이 그대로입니다.');
  console.error('sw.js 맨 위의 CACHE_VERSION을 올린 뒤 다시 실행하세요.');
  process.exit(1);
}
fs.writeFileSync(recordPath, JSON.stringify({ version, hash: digest }, null, 2) + '\n');
console.log('CACHE_VERSION=' + version + (record && record.hash === digest ? ' (변경 없음)' : ' (기록 갱신)'));
