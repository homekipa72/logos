'use strict';
// @supabase/supabase-js UMD 빌드를 js/vendor/supabase.umd.js 로 복사합니다.
// CSP에서 외부 CDN(cdn.jsdelivr.net)을 제거했으므로, 로그인·동기화를 쓰려면 이 파일이 있어야 합니다.
// 사용: npm install --no-save @supabase/supabase-js@2 && npm run vendor:supabase
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const pkgDir = path.join(root, 'node_modules', '@supabase', 'supabase-js');
const candidates = ['dist/umd/supabase.js', 'dist/umd/supabase.min.js'].map((f) => path.join(pkgDir, f));
const src = candidates.find((f) => fs.existsSync(f));
if (!src) {
  console.error('@supabase/supabase-js UMD 빌드를 찾지 못했습니다.');
  console.error('먼저 실행하세요: npm install --no-save @supabase/supabase-js@2');
  process.exit(1);
}
const dest = path.join(root, 'js', 'vendor', 'supabase.umd.js');
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.copyFileSync(src, dest);
let version = 'unknown';
try { version = JSON.parse(fs.readFileSync(path.join(pkgDir, 'package.json'), 'utf8')).version; } catch (_) {}
console.log('복사 완료: js/vendor/supabase.umd.js (supabase-js ' + version + ', ' + fs.statSync(dest).size + ' bytes)');
console.log('앱 파일이 바뀌었으니 sw.js의 CACHE_VERSION을 올린 뒤 npm run check:cache 를 실행하세요.');
