'use strict';
/**
 * Supabase Auth + PostgREST + PostgreSQL RLS end-to-end integration test.
 *
 * This test is intentionally separate from the fast PostgreSQL-only RLS test.
 * It creates throwaway users through GoTrue's admin endpoint, signs in through
 * the password-grant endpoint, and sends data requests through Supabase's
 * PostgREST API using each user's access token. The service-role credential is
 * used only for test-user lifecycle; it is never used for data/API assertions.
 *
 * Safety: SUPABASE_URL and SUPABASE_DB_URL must point to loopback addresses.
 * This prevents accidentally creating users or changing schema on a hosted
 * project. Start the dedicated local stack first, then provide:
 *   SUPABASE_URL=http://127.0.0.1:54321
 *   SUPABASE_ANON_KEY=...
 *   SUPABASE_SERVICE_ROLE_KEY=...
 *   SUPABASE_DB_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres
 *
 * The database URL is used only to apply the repository's canonical
 * supabase-schema.sql and grant the test admin role. All policy assertions go
 * through Auth-issued access tokens and PostgREST.
 */
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { Client } = require('pg');

const ENV = {
  url: process.env.SUPABASE_URL || process.env.API_URL,
  anonKey: process.env.SUPABASE_ANON_KEY || process.env.ANON_KEY,
  serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SERVICE_ROLE_KEY,
  dbUrl: process.env.SUPABASE_DB_URL || process.env.DB_URL,
};
const PASSWORD = 'Logos-RLS-test-2026!';
const root = path.join(__dirname, '..', '..');

function assertLocalUrl(raw, name) {
  let url;
  try {
    url = new URL(raw);
  } catch (_) {
    throw new Error(name + ' must be a valid URL');
  }
  const host = url.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  const local = host === 'localhost' || host === '::1' || /^127(?:\.\d{1,3}){3}$/.test(host);
  assert.ok(local, name + ' must point to loopback; hosted Supabase projects are not allowed in this test');
  return url;
}

function loadConfig() {
  const missing = Object.entries(ENV).filter(([, value]) => !value).map(([name]) => name);
  assert.deepEqual(missing, [], 'Missing Supabase environment values: ' + missing.join(', '));
  assertLocalUrl(ENV.url, 'SUPABASE_URL/API_URL');
  assertLocalUrl(ENV.dbUrl, 'SUPABASE_DB_URL/DB_URL');
  assert.notEqual(ENV.anonKey, ENV.serviceRoleKey,
    'anon and service-role keys must be different');
  return {
    url: ENV.url.replace(/\/+$/, ''),
    anonKey: ENV.anonKey,
    serviceRoleKey: ENV.serviceRoleKey,
    dbUrl: ENV.dbUrl,
  };
}

async function requestJson(url, { method = 'GET', headers = {}, body } = {}) {
  const response = await fetch(url, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(15000),
  });
  const text = await response.text();
  let data = null;
  if (text) {
    try { data = JSON.parse(text); } catch (_) { data = { message: text }; }
  }
  return { status: response.status, ok: response.ok, data };
}

function authHeaders(apiKey, bearer = apiKey) {
  return {
    apikey: apiKey,
    Authorization: 'Bearer ' + bearer,
  };
}

async function adminCreateUser(config, email, fullName) {
  const result = await requestJson(config.url + '/auth/v1/admin/users', {
    method: 'POST',
    headers: authHeaders(config.serviceRoleKey),
    body: { email, password: PASSWORD, email_confirm: true, user_metadata: { full_name: fullName } },
  });
  assert.equal(result.status, 200, 'Auth admin user creation failed: ' + JSON.stringify(result.data));
  assert.ok(result.data && result.data.id, 'Auth admin response did not include the user id');
  return { id: result.data.id, email };
}

async function signIn(config, user, password = PASSWORD) {
  const result = await requestJson(config.url + '/auth/v1/token?grant_type=password', {
    method: 'POST',
    headers: { apikey: config.anonKey },
    body: { email: user.email, password },
  });
  assert.equal(result.status, 200, 'Auth password sign-in failed for ' + user.email + ': ' + JSON.stringify(result.data));
  assert.ok(result.data && result.data.access_token, 'Auth response did not include an access token');
  assert.equal(result.data.user && result.data.user.id, user.id, 'Auth returned a different user');
  return { id: user.id, email: user.email, accessToken: result.data.access_token };
}

async function deleteUser(config, id) {
  const result = await requestJson(config.url + '/auth/v1/admin/users/' + encodeURIComponent(id), {
    method: 'DELETE',
    headers: authHeaders(config.serviceRoleKey),
  });
  if (result.status !== 200 && result.status !== 204 && result.status !== 404) {
    throw new Error('Auth admin cleanup failed for test user ' + id + ': HTTP ' + result.status);
  }
}

async function rest(config, user, resource, { method = 'GET', query = '', body, prefer = 'return=representation' } = {}) {
  const url = config.url + '/rest/v1/' + resource + (query ? '?' + query : '');
  const headers = {
    ...authHeaders(config.anonKey, user ? user.accessToken : config.anonKey),
    ...(body === undefined ? {} : { Prefer: prefer }),
  };
  return requestJson(url, { method, headers, body });
}

function expectDenied(response, label) {
  assert.ok(response.status === 401 || response.status === 403,
    label + ' should be denied; got HTTP ' + response.status + ' ' + JSON.stringify(response.data));
  assert.ok(!response.ok, label + ' unexpectedly succeeded');
  if (response.data && response.data.code) {
    assert.equal(response.data.code, '42501', label + ' should be a PostgreSQL insufficient-privilege error');
  }
}

function expectRows(response, expectedCount, label) {
  assert.equal(response.status, 200, label + ' should return HTTP 200: ' + JSON.stringify(response.data));
  assert.ok(Array.isArray(response.data), label + ' should return a row array');
  assert.equal(response.data.length, expectedCount, label + ' row count');
}

async function main() {
  const config = loadConfig();
  const db = new Client({ connectionString: config.dbUrl, connectionTimeoutMillis: 10000 });
  const createdUsers = [];
  let connected = false;

  try {
    await db.connect();
    connected = true;

    const schemaSql = fs.readFileSync(path.join(root, 'supabase-schema.sql'), 'utf8');
    await db.query(schemaSql);
    await db.query("notify pgrst, 'reload schema'");
    await new Promise((resolve) => setTimeout(resolve, 500));

    const baselineUsers = Number((await db.query('select count(*)::int as n from auth.users')).rows[0].n);
    const nonce = crypto.randomUUID();
    const users = {};
    for (const [key, name] of [['alice', 'RLS Alice'], ['bob', 'RLS Bob'], ['admin', 'RLS Admin']]) {
      const email = key + '+' + nonce + '@example.test';
      users[key] = await adminCreateUser(config, email, name);
      createdUsers.push(users[key].id);
    }

    await db.query(
      "insert into public.user_roles (user_id, role) values ($1, 'admin') on conflict (user_id, role) do nothing",
      [users.admin.id],
    );

    const alice = await signIn(config, users.alice);
    const bob = await signIn(config, users.bob);
    const admin = await signIn(config, users.admin);

    // Wrong passwords must not produce a valid session.
    const badPassword = await requestJson(config.url + '/auth/v1/token?grant_type=password', {
      method: 'POST',
      headers: { apikey: config.anonKey },
      body: { email: users.alice.email, password: PASSWORD + '-wrong' },
    });
    assert.ok(badPassword.status === 400 || badPassword.status === 401,
      'Auth must reject an invalid password; got HTTP ' + badPassword.status);
    assert.ok(!badPassword.data || !badPassword.data.access_token, 'Invalid password must not return an access token');

    // Each account can write its own row through PostgREST.
    for (const [user, marker] of [[alice, 'alice'], [bob, 'bob']]) {
      const inserted = await rest(config, user, 'user_app_data', {
        method: 'POST',
        body: { user_id: user.id, payload: { marker } },
      });
      assert.equal(inserted.status, 201, marker + ' own user_app_data insert: ' + JSON.stringify(inserted.data));
      assert.equal(inserted.data[0].user_id, user.id, marker + ' insert returned its own user id');
    }

    let result = await rest(config, alice, 'user_app_data', { query: 'select=user_id,payload' });
    expectRows(result, 1, 'Alice sees only her user_app_data');
    assert.equal(result.data[0].user_id, alice.id);
    result = await rest(config, alice, 'user_app_data', {
      query: 'select=user_id&user_id=eq.' + encodeURIComponent(bob.id),
    });
    expectRows(result, 0, 'Alice cannot read Bob user_app_data');

    result = await rest(config, alice, 'user_app_data', {
      method: 'POST', body: { user_id: bob.id, payload: { marker: 'forbidden' } },
    });
    expectDenied(result, 'Alice inserting Bob user_app_data');

    result = await rest(config, alice, 'user_app_data', {
      method: 'PATCH',
      query: 'user_id=eq.' + encodeURIComponent(bob.id),
      body: { payload: { marker: 'forbidden-update' } },
    });
    expectRows(result, 0, 'Alice updating Bob user_app_data');

    result = await rest(config, alice, 'user_app_data', {
      method: 'PATCH',
      query: 'user_id=eq.' + encodeURIComponent(alice.id),
      body: { payload: { marker: 'alice-updated' } },
    });
    expectRows(result, 1, 'Alice updating her own user_app_data');
    assert.equal(result.data[0].payload.marker, 'alice-updated');

    // Auth's users trigger must create profiles; profile reads/updates remain owner-only.
    result = await rest(config, alice, 'profiles', { query: 'select=id,display_name' });
    expectRows(result, 1, 'Alice sees only her profile');
    assert.equal(result.data[0].id, alice.id);
    result = await rest(config, alice, 'profiles', {
      method: 'PATCH',
      query: 'id=eq.' + encodeURIComponent(bob.id),
      body: { display_name: 'forbidden-change' },
    });
    expectRows(result, 0, 'Alice cannot update Bob profile');
    result = await rest(config, alice, 'profiles', {
      method: 'PATCH',
      query: 'id=eq.' + encodeURIComponent(alice.id),
      body: { display_name: 'Alice updated' },
    });
    expectRows(result, 1, 'Alice can update her own profile');
    assert.equal(result.data[0].display_name, 'Alice updated');

    // A user cannot grant herself a role; the admin can read only via admin policy.
    result = await rest(config, alice, 'user_roles', { query: 'select=user_id,role' });
    expectRows(result, 0, 'Alice has no admin role');
    result = await rest(config, alice, 'user_roles', {
      method: 'POST', body: { user_id: alice.id, role: 'admin' },
    });
    expectDenied(result, 'Alice granting herself admin');
    result = await rest(config, admin, 'user_roles', {
      query: 'select=user_id,role&user_id=eq.' + encodeURIComponent(admin.id),
    });
    expectRows(result, 1, 'Admin can read the assigned role');
    assert.equal(result.data[0].role, 'admin');

    // Activity and error logging are owner-write/admin-read only.
    // return=minimal: with return=representation PostgREST SELECTs the inserted
    // row to return it, but the SELECT policy is admin-only, so the owner's
    // SELECT is denied (42501) and the whole INSERT fails. The insert itself
    // is verified below by the admin read.
    result = await rest(config, alice, 'activity_events', {
      method: 'POST', body: { user_id: alice.id, event_name: 'app_open', metadata: { source: 'rls-test' } },
      prefer: 'return=minimal',
    });
    assert.equal(result.status, 201, 'Alice can insert her own activity event: ' + JSON.stringify(result.data));
    result = await rest(config, alice, 'activity_events', {
      method: 'POST', body: { user_id: bob.id, event_name: 'app_open' },
    });
    expectDenied(result, 'Alice logging activity for Bob');
    result = await rest(config, alice, 'activity_events', { query: 'select=id&user_id=eq.' + encodeURIComponent(alice.id) });
    expectRows(result, 0, 'Alice cannot read activity events');
    result = await rest(config, admin, 'activity_events', { query: 'select=id&user_id=eq.' + encodeURIComponent(alice.id) });
    expectRows(result, 1, 'Admin can read Alice activity events');

    // Same return=minimal reason as activity_events above: the SELECT policy
    // is admin-only, so returning the inserted row would deny the owner.
    result = await rest(config, alice, 'client_error_events', {
      method: 'POST', body: { user_id: alice.id, operation: 'sync', error_code: 'RLS_TEST' },
      prefer: 'return=minimal',
    });
    assert.equal(result.status, 201, 'Alice can insert her own client error event: ' + JSON.stringify(result.data));
    result = await rest(config, alice, 'client_error_events', {
      query: 'select=id&user_id=eq.' + encodeURIComponent(alice.id),
    });
    expectRows(result, 0, 'Alice cannot read client error events');
    result = await rest(config, admin, 'client_error_events', {
      query: 'select=id&user_id=eq.' + encodeURIComponent(alice.id),
    });
    expectRows(result, 1, 'Admin can read Alice client error events');

    // Administrator RPCs are gated using the Auth-issued user JWT.
    result = await rest(config, alice, 'rpc/admin_dashboard_summary', { method: 'POST', body: {} });
    expectDenied(result, 'Alice calling admin_dashboard_summary');
    result = await rest(config, admin, 'rpc/admin_dashboard_summary', { method: 'POST', body: {} });
    assert.equal(result.status, 200, 'Admin dashboard RPC: ' + JSON.stringify(result.data));
    assert.equal(result.data.total_users, baselineUsers + 3, 'Admin RPC reports the baseline plus three test users');

    result = await rest(config, alice, 'rpc/admin_user_overview', { method: 'POST', body: { p_limit: 500 } });
    expectDenied(result, 'Alice calling admin_user_overview');
    result = await rest(config, admin, 'rpc/admin_user_overview', { method: 'POST', body: { p_limit: 500 } });
    assert.equal(result.status, 200, 'Admin user overview RPC: ' + JSON.stringify(result.data));
    assert.ok(Array.isArray(result.data), 'Admin user overview should return an array');
    assert.ok(result.data.some((row) => row.user_id === alice.id), 'Admin overview should include Alice');

    // The public/anon role cannot read protected tables without a user session.
    result = await rest(config, null, 'profiles', { query: 'select=id&id=eq.' + encodeURIComponent(alice.id) });
    expectDenied(result, 'anon reading profiles');

    console.log('supabase auth/postgrest RLS tests: OK (GoTrue password auth, PostgREST owner isolation, user roles, activity/error events, admin RPC, anon denial)');
  } finally {
    for (const id of createdUsers.reverse()) {
      try { await deleteUser(config, id); }
      catch (error) { console.warn('test user cleanup warning for ' + id + ': ' + error.message); }
    }
    if (connected) await db.end().catch(() => {});
  }
}

main().catch((error) => {
  console.error('supabase auth/postgrest RLS tests: FAIL');
  console.error(error && error.stack ? error.stack : error);
  process.exitCode = 1;
});
