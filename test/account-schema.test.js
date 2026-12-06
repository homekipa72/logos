'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const sql = fs.readFileSync(path.join(__dirname, '..', 'supabase-schema.sql'), 'utf8');
// 모듈화 3차: cloud-account.js가 5개 파일로 나뉘었다. 스키마 검사는 합친 소스를 본다.
const cloudFiles = ['cloud-core.js', 'cloud-sync.js', 'cloud-auth.js', 'cloud-admin.js', 'cloud-account.js'];
const client = cloudFiles.map((f) => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8')).join('\n');
assert.match(sql, /enable row level security/i);
assert.match(sql, /user_id = auth\.uid\(\)/i);
assert.match(sql, /admin_dashboard_summary/);
assert.match(sql, /admin_user_overview/);
assert.match(sql, /No client insert\/update\/delete policy for user_roles/);
assert.doesNotMatch(client, /SUPABASE_SERVICE_ROLE_KEY/);
assert.match(client, /signInWithOtp/);
assert.match(client, /user_app_data/);
assert.match(client, /activity_events/);
console.log('account schema tests: OK (RLS, owner isolation, admin RPC, optional magic-link auth)');
