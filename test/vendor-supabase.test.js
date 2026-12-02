'use strict';
/**
 * CSP에서 외부 CDN을 뺐으므로, 로그인·동기화에 쓰는 supabase-js 번들이 저장소에 있어야 합니다.
 * 없으면 배포 후 동기화 로그인이 조용히 실패하므로 predeploy(npm test)에서 막습니다.
 * 만드는 법: npm install --no-save @supabase/supabase-js@2 && npm run vendor:supabase
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const file = path.join(__dirname, '..', 'js', 'vendor', 'supabase.umd.js');
assert.ok(
  fs.existsSync(file),
  'js/vendor/supabase.umd.js 가 없습니다. 실행하세요: npm install --no-save @supabase/supabase-js@2 && npm run vendor:supabase'
);
const src = fs.readFileSync(file, 'utf8');
assert.ok(src.length > 20000, 'supabase.umd.js 가 비정상적으로 작습니다 (' + src.length + ' bytes)');
assert.match(src, /createClient/, 'supabase.umd.js 에 createClient 가 있어야 합니다');
console.log('vendor-supabase test: OK (' + src.length + ' bytes)');
