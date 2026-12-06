'use strict';
/**
 * Supabase RLS 통합 테스트 (진단 1번).
 *
 * 지금까지는 test/account-schema.test.js가 스키마 SQL 문자열만 검사했습니다.
 * 이 테스트는 실제 PostgreSQL에 스키마를 적용하고, 두 명의 일반 사용자와
 * 한 명의 관리자 계정으로 RLS 정책이 실제로 동작하는지 검증합니다.
 * service_role 키는 쓰지 않습니다. RLS를 우회하는 키로 검증하면
 * 정책 자체를 검증한 게 아니기 때문입니다.
 *
 * 방법: 일반 PostgreSQL + auth 스텁.
 * 스키마는 Supabase 전용 `auth.users` 테이블과 `auth.uid()` 함수를 쓰므로,
 * 테스트가 먼저 최소한의 auth 스키마를 만듭니다.
 * - `auth.users(id, email, raw_user_meta_data, created_at, last_sign_in_at)`
 * - `auth.uid()`는 현재 연결의 `request.jwt.claims` 설정에서 `sub`을 읽어
 *   uuid로 돌려줍니다. PostgREST가 실제 요청에서 하는 역할과 같습니다.
 * 그 뒤 `supabase-schema.sql`을 그대로 적용합니다. 스키마 파일 자체는
 * 이 테스트를 위해 바꾸지 않습니다.
 *
 * 실행:
 *   DATABASE_URL=postgres://postgres:postgres@localhost:5432/postgres \
 *     npm run test:rls
 * DATABASE_URL이 없으면 기본값(위 주소)을 씁니다.
 * Postgres에 연결할 수 없으면 건너뜁니다(SKIP, 종료 코드 0). 단,
 * RLS_TEST_REQUIRE_DB=1이면 연결 실패를 오류로 처리합니다. CI는 이 값을
 * 켜서 테스트가 실제로 돌았는지 보장합니다.
 *
 * 이 파일은 test/integration/에 있습니다. `npm test` 실행기는 test/ 바로
 * 아래 파일만 보므로, DB가 필요한 이 테스트는 `npm test`에 포함되지 않습니다.
 */
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const { Client } = require('pg');

const ADMIN_URL = process.env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/postgres';
const TEST_DB = process.env.RLS_TEST_DB || 'logos_rls_test';
const REQUIRE_DB = process.env.RLS_TEST_REQUIRE_DB === '1';

const AUTH_STUB_SQL = `
create schema if not exists auth;
create table if not exists auth.users (
  id uuid primary key,
  email text,
  raw_user_meta_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  last_sign_in_at timestamptz
);
create or replace function auth.uid() returns uuid
language sql stable as $$
  select (coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb ->> 'sub')::uuid;
$$;
`;

function dbUrl(dbName) {
  const url = new URL(ADMIN_URL);
  url.pathname = '/' + dbName;
  return url.toString();
}

async function connect(url) {
  const client = new Client({ connectionString: url });
  await client.connect();
  return client;
}

/**
 * 한 사용자로 트랜잭션 안에서 질의합니다. 역할과 JWT claims를
 * SET LOCAL로만 바꿔 연결 풀 오염을 막고, 오류가 나면 롤백합니다.
 * 성공하면 { rows, rowCount }를, Postgres 오류가 나면 { error }를 돌려줍니다.
 */
async function asUser(client, userId, text, params = []) {
  const claims = JSON.stringify({ sub: userId, role: 'authenticated' });
  await client.query('begin');
  try {
    await client.query('set local role authenticated');
    // SET 문에는 $1 같은 바인딩 변수를 쓸 수 없어서(Postgres 문법 오류),
    // claims JSON을 리터럴로 이스케이프해 직접 넣습니다.
    // claims는 테스트가 만든 uuid만 들어 있어 안전합니다.
    await client.query(`set local "request.jwt.claims" = ${client.escapeLiteral(claims)}`);
    const result = await client.query(text, params);
    await client.query('commit');
    return { rows: result.rows, rowCount: result.rowCount };
  } catch (error) {
    await client.query('rollback').catch(() => {});
    return { error };
  }
}

function expectPgError(result, code, what) {
  assert.ok(result.error, what + ': 오류가 나야 합니다');
  assert.equal(result.error.code, code, what + ': 오류 코드가 ' + code + '여야 합니다 (실제: ' + result.error.code + ')');
}

async function main() {
  let admin;
  try {
    admin = await connect(ADMIN_URL);
  } catch (error) {
    if (REQUIRE_DB) throw new Error('RLS 테스트용 Postgres에 연결할 수 없습니다: ' + error.message);
    console.log('rls test: SKIP (Postgres에 연결할 수 없습니다: ' + ADMIN_URL.replace(/:[^:@/]+@/, ':***@') + ')');
    console.log('로컬에서 돌리려면 Postgres를 띄우고 DATABASE_URL을 지정하세요. CI는 RLS_TEST_REQUIRE_DB=1로 실행합니다.');
    return;
  }

  const userA = crypto.randomUUID();
  const userB = crypto.randomUUID();
  const adminUser = crypto.randomUUID();

  try {
    await admin.query('drop database if exists ' + TEST_DB);
    await admin.query('create database ' + TEST_DB);
    await admin.end();
    admin = null;

    const db = await connect(dbUrl(TEST_DB));
    try {
      // 스키마가 grant/revoke 대상으로 쓰는 역할이 먼저 있어야 합니다.
      await db.query("do $$ begin if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if; if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if; end $$;");
      await db.query(AUTH_STUB_SQL);
      const schemaSql = fs.readFileSync(path.join(__dirname, '..', '..', 'supabase-schema.sql'), 'utf8');
      await db.query(schemaSql);

      // 사용자 3명을 만듭니다. auth.users 트리거가 profiles 행도 만듭니다.
      for (const [id, email] of [[userA, 'a@example.com'], [userB, 'b@example.com'], [adminUser, 'admin@example.com']]) {
        await db.query('insert into auth.users (id, email) values ($1, $2)', [id, email]);
      }
      // 관리자는 SQL로만 지정합니다. 클라이언트로는 역할을 줄 수 없습니다.
      await db.query("insert into public.user_roles (user_id, role) values ($1, 'admin')", [adminUser]);

      // 트리거가 프로필 3개를 만들었는지 확인합니다.
      const profiles = await db.query('select count(*)::int as n from public.profiles');
      assert.equal(profiles.rows[0].n, 3, 'auth.users 트리거가 profiles 행 3개를 만들어야 합니다');

      // --- 1) user_app_data: 본인 것만 읽고 쓰고, 타인 것은 안 됩니다 ---
      let r = await asUser(db, userA, 'insert into public.user_app_data (user_id, payload) values ($1, $2)', [userA, { progress: 1 }]);
      assert.ok(!r.error, '본인 user_app_data 저장은 되어야 합니다' + (r.error ? ': ' + r.error.message : ''));
      r = await asUser(db, userA, 'select user_id from public.user_app_data');
      assert.equal(r.rows.length, 1, '본인 user_app_data만 보여야 합니다');
      assert.equal(r.rows[0].user_id, userA);
      r = await asUser(db, userA, 'insert into public.user_app_data (user_id, payload) values ($1, $2)', [userB, { progress: 9 }]);
      expectPgError(r, '42501', '타인 user_app_data 저장은 막아야 합니다');
      r = await asUser(db, userA, 'update public.user_app_data set payload = $2 where user_id = $1', [userB, { progress: 9 }]);
      assert.equal(r.rowCount, 0, '타인 user_app_data 수정은 0건이어야 합니다');
      r = await asUser(db, userA, 'update public.user_app_data set payload = $2 where user_id = $1 returning payload', [userA, { progress: 2 }]);
      assert.equal(r.rowCount, 1, '본인 user_app_data 수정은 1건이어야 합니다');

      // --- 2) profiles: 본인은 읽고, 타인은 안 보이고, 타인 수정은 안 됩니다 ---
      r = await asUser(db, userA, 'select id from public.profiles');
      assert.deepEqual(r.rows.map((row) => row.id), [userA], '일반 사용자에게는 본인 프로필만 보여야 합니다');
      r = await asUser(db, userA, 'update public.profiles set display_name = $2 where id = $1', [userB, 'hacked']);
      assert.equal(r.rowCount, 0, '타인 프로필 수정은 0건이어야 합니다');
      r = await asUser(db, adminUser, 'select id from public.profiles order by id');
      assert.equal(r.rows.length, 3, '관리자는 모든 프로필을 볼 수 있어야 합니다');
      r = await asUser(db, adminUser, 'update public.profiles set display_name = $2 where id = $1', [userB, 'hacked']);
      assert.equal(r.rowCount, 0, '관리자도 클라이언트 정책으로는 타인 프로필을 수정할 수 없습니다');

      // --- 3) user_roles: 클라이언트로는 역할을 줄 수 없습니다 ---
      r = await asUser(db, userA, "insert into public.user_roles (user_id, role) values ($1, 'admin')", [userA]);
      expectPgError(r, '42501', '일반 사용자의 역할 부여는 막아야 합니다');
      r = await asUser(db, userA, 'select user_id from public.user_roles');
      assert.equal(r.rows.length, 0, '일반 사용자에게는 본인 역할이 없으면 아무것도 안 보여야 합니다');
      r = await asUser(db, adminUser, 'select user_id from public.user_roles');
      assert.deepEqual(r.rows.map((row) => row.user_id), [adminUser], '관리자는 역할 목록을 볼 수 있어야 합니다');

      // --- 4) activity_events: 본인 것만 기록하고, 조회는 관리자만 합니다 ---
      r = await asUser(db, userA, "insert into public.activity_events (user_id, event_name) values ($1, 'app_open')", [userA]);
      assert.ok(!r.error, '본인 활동 기록은 되어야 합니다' + (r.error ? ': ' + r.error.message : ''));
      r = await asUser(db, userA, "insert into public.activity_events (user_id, event_name) values ($1, 'app_open')", [userB]);
      expectPgError(r, '42501', '타인 활동 기록은 막아야 합니다');
      r = await asUser(db, userA, 'select id from public.activity_events');
      assert.equal(r.rows.length, 0, '일반 사용자는 활동 기록을 조회할 수 없습니다');
      r = await asUser(db, adminUser, 'select user_id from public.activity_events');
      assert.equal(r.rows.length, 1, '관리자는 활동 기록을 조회할 수 있어야 합니다');

      // --- 5) client_error_events: 본인 것만 기록하고, 조회는 관리자만 합니다 ---
      r = await asUser(db, userA, "insert into public.client_error_events (user_id, operation) values ($1, 'sync')", [userA]);
      assert.ok(!r.error, '본인 오류 기록은 되어야 합니다' + (r.error ? ': ' + r.error.message : ''));
      r = await asUser(db, userA, "insert into public.client_error_events (user_id, operation) values ($1, 'sync')", [userB]);
      expectPgError(r, '42501', '타인 오류 기록은 막아야 합니다');
      r = await asUser(db, userA, 'select id from public.client_error_events');
      assert.equal(r.rows.length, 0, '일반 사용자는 오류 기록을 조회할 수 없습니다');
      r = await asUser(db, adminUser, 'select user_id from public.client_error_events');
      assert.equal(r.rows.length, 1, '관리자는 오류 기록을 조회할 수 있어야 합니다');

      // --- 6) 관리자 RPC: 일반 사용자는 42501, 관리자는 성공합니다 ---
      r = await asUser(db, userA, 'select public.admin_dashboard_summary() as summary');
      expectPgError(r, '42501', '일반 사용자의 관리자 요약 RPC는 막아야 합니다');
      r = await asUser(db, adminUser, 'select public.admin_dashboard_summary() as summary');
      assert.ok(!r.error, '관리자의 관리자 요약 RPC는 되어야 합니다' + (r.error ? ': ' + r.error.message : ''));
      assert.equal(r.rows[0].summary.total_users, 3, '관리자 요약의 전체 사용자 수는 3이어야 합니다');
      r = await asUser(db, userA, 'select * from public.admin_user_overview(10)');
      expectPgError(r, '42501', '일반 사용자의 관리자 사용자 목록 RPC는 막아야 합니다');
      r = await asUser(db, adminUser, 'select user_id from public.admin_user_overview(10)');
      assert.equal(r.rows.length, 3, '관리자는 사용자 목록 RPC로 3명을 볼 수 있어야 합니다');

      // --- 7) anon(비로그인)은 아무것도 읽을 수 없습니다 ---
      await db.query('begin');
      try {
        await db.query('set local role anon');
        await db.query('select user_id from public.user_app_data');
        assert.fail('anon의 user_app_data 조회는 막아야 합니다');
      } catch (error) {
        assert.equal(error.code, '42501', 'anon 조회는 권한 오류(42501)여야 합니다 (실제: ' + error.code + ')');
      } finally {
        await db.query('rollback').catch(() => {});
      }

      console.log('rls test: OK (user_app_data·profiles·user_roles·activity_events·client_error_events 격리, 관리자 RPC 게이팅, anon 차단)');
    } finally {
      await db.end();
    }
  } finally {
    if (admin) await admin.end().catch(() => {});
    // 테스트용 DB와 스키마가 만든 역할을 정리합니다.
    try {
      const cleanup = await connect(ADMIN_URL);
      try {
        await cleanup.query('drop database if exists ' + TEST_DB);
        await cleanup.query('drop role if exists authenticated');
        await cleanup.query('drop role if exists anon');
      } finally {
        await cleanup.end();
      }
    } catch (_) {
      // 정리는 실패해도 테스트 결과를 바꾸지 않습니다.
    }
  }
}

main().catch((error) => {
  console.error('rls test: FAIL');
  console.error(error);
  process.exit(1);
});
