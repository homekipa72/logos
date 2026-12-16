'use strict';
/**
 * 모듈화 3차: cloud-account.js 분리 회귀 테스트.
 * vm에 cloud-core/sync/auth/admin/account 5개 파일을 순서대로 올리고
 * 동기화 allowlist·세 갈래 병합·적용·삭제 격리·게스트 동작·역할 확인·
 * 사용자 전환·관리자 목록·공개 API를 확인한다. (앱 코드 변경 없음)
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

function makeEl(id) {
  const classes = new Set();
  return {
    id: id || '',
    textContent: '',
    innerHTML: '',
    value: '',
    style: {},
    dataset: {},
    classList: {
      toggle: (name, force) => { if (force === undefined) { classes.has(name) ? classes.delete(name) : classes.add(name); } else if (force) classes.add(name); else classes.delete(name); },
      add: (name) => classes.add(name),
      remove: (name) => classes.delete(name),
      contains: (name) => classes.has(name),
    },
    _classes: classes,
    listeners: {},
    addEventListener: function (type, fn) { (this.listeners[type] = this.listeners[type] || []).push(fn); },
    focus: function () {},
    click: function () {},
    querySelector: () => null,
    insertBefore: function () {},
    appendChild: function () {},
    parentNode: null,
    firstChild: null,
  };
}

function makeContext() {
  const map = new Map();
  const elements = new Map();
  const timers = [];
  let timerId = 0;
  const localStorageStub = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    key: (i) => [...map.keys()][i] || null,
    get length() { return map.size; },
  };
  const storeStub = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    onWrite: function (fn) { this._onWrite = fn; },
  };
  const documentStub = {
    getElementById: (id) => {
      if (!elements.has(id)) elements.set(id, makeEl(id));
      return elements.get(id);
    },
    createElement: () => makeEl(''),
    addEventListener: function () {},
  };
  const ctx = {
    console,
    setTimeout: (fn, ms) => { const id = ++timerId; timers.push({ id, fn, ms }); return id; },
    clearTimeout: (id) => { const i = timers.findIndex((t) => t.id === id); if (i >= 0) timers.splice(i, 1); },
    Promise,
    JSON, Math, Date, Map, Set, Object, Array, String, Number, Boolean, Error,
    document: documentStub,
    localStorage: localStorageStub,
    store: storeStub,
    addEventListener: function () {},
    location: { origin: 'http://localhost:3000' },
    matchMedia: () => ({ matches: false }),
    confirm: () => true,
    prompt: () => '',
    alert: () => {},
    toast: () => {},
    view: () => {},
    logosRehydrateFromStorage: null,
  };
  ctx.window = ctx;
  ctx.$ = (id) => documentStub.getElementById(id);
  ctx._map = map;
  ctx._elements = elements;
  ctx._timers = timers;
  vm.createContext(ctx);
  for (const f of ['js/cloud-core.js', 'js/cloud-sync.js', 'js/cloud-auth.js', 'js/cloud-admin.js', 'js/cloud-account.js']) {
    vm.runInContext(read(f), ctx, { filename: f });
  }
  return ctx;
}

const run = (ctx, code) => vm.runInContext(code, ctx);
const get = (ctx, code) => vm.runInContext(code, ctx);

async function main() {
  // --- 1) SYNC_KEYS allowlist: 34개(v180 성경통독 40주간 상태 추가), 중복 없음 ---
  {
    const ctx = makeContext();
    const keys = get(ctx, 'SYNC_KEYS.slice()');
    // vm 경계를 넘는 배열은 호스트 배열로 바꿔서 비교한다.
    assert.deepEqual([...keys], [
      'activePlanId', 'savedPlans', 'completedPlans_v1', 'planReadingState_v1',
      'cumulativeReading_v1', 'lastReadByPlan', 'verseRead_v1', 'chapterRead_v1',
      'verseTotal_v1', 'verseShelf_v1', 'notes', 'themePref', 'fontFamily',
      'fontSize', 'lineHeight', 'hideNotes', 'days', 'start', 'planType',
      'customPeriods', 'customBooks', 'weeklyPlanId', 'readScrollMap_v1',
      'icsAlarm', 'icsRange', 'icsTime',
      'badgeAwards_v1', 'badgeCompleteSnap_v1', 'pathCertificates_v1',
      'badgeCertificateName', 'badgeCertificateBaptismName', 'certificateSeq_v1',
      'cardTheme', 'program40weeks_v1',
    ]);
    assert.equal(new Set(keys).size, keys.length, 'SYNC_KEYS must not have duplicates');
    assert.equal(get(ctx, 'cloudState.client'), null);
    assert.equal(get(ctx, 'cloudState.currentUser'), null);
    assert.equal(get(ctx, 'cloudState.isAdmin'), false);
    assert.equal(get(ctx, 'cloudState.ready'), false);
    assert.equal(get(ctx, 'cloudState.syncing'), false);
    assert.equal(get(ctx, 'cloudState.syncMessage'), '이 기기에 기록을 저장하고 있습니다.');
  }

  // --- 2) collectLocalData는 allowlist 키만 모은다 ---
  {
    const ctx = makeContext();
    ctx._map.set('notes', JSON.stringify([{ id: 'n1' }]));
    ctx._map.set('themePref', 'dark');
    ctx._map.set('notSyncedKey', 'must-not-sync');
    ctx._map.set('badgeAwards', JSON.stringify([]));
    const collected = get(ctx, 'collectLocalData()');
    assert.deepEqual(Object.keys(collected).sort(), ['notes', 'themePref']);
  }

  // --- 3) applyPayload: allowlist 문자열만 쓰고, 없는 키는 지우고, 나머지는 무시 ---
  {
    const ctx = makeContext();
    ctx._map.set('notes', 'old');
    ctx._map.set('themePref', 'light');
    ctx._map.set('fontSize', '18');
    run(ctx, `applyPayload({ notes: JSON.stringify([{id:'n2'}]), evilKey: 'x', themePref: 42 })`);
    assert.equal(ctx._map.get('notes'), JSON.stringify([{ id: 'n2' }]));
    assert.equal(ctx._map.has('evilKey'), false, 'non-allowlist key must be ignored');
    assert.equal(ctx._map.get('themePref'), 'light', 'non-string value must be ignored');
    assert.equal(ctx._map.has('fontSize'), false, 'key missing from payload must be removed');
    assert.equal(get(ctx, 'cloudState.applyingCloud'), false, 'applyingCloud must reset');
  }

  // --- 4) 세 갈래 병합: 삭제가 이기고, 바뀐 쪽이 이기고, 배열·객체는 항목별로 합친다 ---
  {
    const ctx = makeContext();
    // base에 있던 키를 로컬에서 지우면 결과에서 빠진다 (5단계 회귀).
    run(ctx, `safeStorageSet(SYNC_BASE_KEY, JSON.stringify({ notes: JSON.stringify([{id:'n1'}]), themePref: 'dark' }))`);
    const merged = get(ctx, `mergePayload(
      { themePref: 'dark' },
      { notes: JSON.stringify([{id:'n1'}]), themePref: 'light' }
    )`);
    assert.equal('notes' in merged, false, 'local delete must win over cloud');
    assert.equal(merged.themePref, 'light', 'unchanged local takes cloud value');
    // 로컬만 바꾼 값은 로컬이 이긴다.
    const merged2 = get(ctx, `mergePayload(
      { themePref: 'sepia' },
      { themePref: 'dark' }
    )`);
    assert.equal(merged2.themePref, 'sepia', 'unchanged cloud takes local value');
    // 둘 다 바꾼 스칼라는 클라우드가 이긴다.
    const merged3 = get(ctx, `mergePayload(
      { fontSize: '20' },
      { fontSize: '22' }
    )`);
    assert.equal(merged3.fontSize, '22', 'both-changed scalar takes cloud value');
    // 배열은 id 기준으로 합치고, 한쪽에서 지운 항목은 빠진다.
    run(ctx, `safeStorageSet(SYNC_BASE_KEY, JSON.stringify({ notes: JSON.stringify([{id:'a'},{id:'b'}]) }))`);
    const merged4 = get(ctx, `mergePayload(
      { notes: JSON.stringify([{id:'a'},{id:'c'}]) },
      { notes: JSON.stringify([{id:'a'},{id:'b'},{id:'d'}]) }
    )`);
    assert.deepEqual(JSON.parse(merged4.notes).map((x) => x.id).sort(), ['a', 'c', 'd']);
    // 객체는 키별로 합친다.
    run(ctx, `safeStorageSet(SYNC_BASE_KEY, JSON.stringify({ planReadingState_v1: JSON.stringify({x:1,y:2}) }))`);
    const merged5 = get(ctx, `mergePayload(
      { planReadingState_v1: JSON.stringify({x:1,y:9}) },
      { planReadingState_v1: JSON.stringify({x:1,y:2,z:3}) }
    )`);
    assert.deepEqual(JSON.parse(merged5.planReadingState_v1), { x: 1, y: 9, z: 3 });
    // v180: 프로그램 상태는 진행률 최대·완료 유지·발급 합집합으로 합친다.
    const merged6 = get(ctx, `mergePayload(
      { program40weeks_v1: JSON.stringify({ startedAt:'2026-12-01', video:{1:{progress:0.95,done:true},2:{progress:0.4,done:false}}, issued:{1:'2026-12-07'}, completedAt:null, showWeekday:true, startWeekday:3, weekdaySettingUpdatedAt:'2026-12-12T10:00:00.000Z' }) },
      { program40weeks_v1: JSON.stringify({ startedAt:'2026-12-03', video:{1:{progress:0.5,done:false},2:{progress:0.92,done:false}}, issued:{2:'2026-12-14'}, completedAt:null, showWeekday:false, startWeekday:1, weekdaySettingUpdatedAt:'2026-12-12T11:00:00.000Z' }) }
    )`);
    const prog = JSON.parse(merged6.program40weeks_v1);
    assert.equal(prog.startedAt, '2026-12-01', 'earliest start date wins');
    assert.deepEqual(prog.video['1'], { progress: 0.95, done: true, updatedAt: null }, 'video completion is kept');
    assert.deepEqual(prog.video['2'], { progress: 0.92, done: true, updatedAt: null }, 'higher progress wins and completes at 90%');
    assert.deepEqual(Object.keys(prog.issued).sort(), ['1', '2'], 'issued weeks are unioned');
    assert.equal(prog.showWeekday, false, 'latest weekday display setting wins');
    assert.equal(prog.startWeekday, 1, 'latest start weekday wins');
  }

  // --- 4b) v189 A1: 모르는 클라우드 키는 보존하고, 아는 키 삭제는 그대로 반영 ---
  {
    const ctx = makeContext();
    run(ctx, `safeStorageSet(SYNC_BASE_KEY, JSON.stringify({ notes: JSON.stringify([{id:'n1'}]) }))`);
    const merged = get(ctx, `mergePayload(
      {},
      { notes: JSON.stringify([{id:'n1'}]), futureProgram_v1: JSON.stringify({step:3}), anotherNewKey: 'raw' }
    )`);
    assert.equal(merged.futureProgram_v1, JSON.stringify({ step: 3 }), 'unknown cloud key must be preserved as-is');
    assert.equal(merged.anotherNewKey, 'raw', 'unknown raw cloud key must be preserved');
    assert.equal('notes' in merged, false, 'known-key local delete must still win');
    // 클라우드에 없는 모르는 키는 만들지 않고, 위험한 키 이름은 건너뛴다.
    const merged2 = get(ctx, `mergePayload({}, JSON.parse('{"__proto__":{"polluted":true},"themePref":"dark"}'))`);
    assert.equal(Object.prototype.polluted, undefined, 'proto key must not pollute');
    assert.equal(merged2.themePref, 'dark');
    // 빈 클라우드에서도 동작한다.
    const merged3 = get(ctx, `mergePayload({ themePref: 'sepia' }, null)`);
    assert.equal(merged3.themePref, 'sepia');
  }

  // --- 5) clearLocalSyncData: 동기화 키는 지우고, 인증·마지막 사용자 키는 남긴다 ---
  {
    const ctx = makeContext();
    for (const k of ['savedPlans', 'notes', 'verseRead_v1', 'planReadingMigrated_v1', 'badgeAwards', 'completedPlans_v1', 'logos_cloud_sync_base_v1', 'logos_last_sync_at_v1']) {
      ctx._map.set(k, 'x');
    }
    ctx._map.set('logos_last_user_id_v1', 'u1');
    ctx._map.set('sb-abc-auth-token', 'tok');
    ctx._map.set('supabase.auth.token', 'tok2');
    ctx._map.set('logos-auth-v1', 'tok3');
    ctx._map.set('otherJunk', 'junk');
    ctx._map.set('recoveryBackup_v1', 'keep');
    ctx._map.set('badgeAwards_v1', 'x');
    run(ctx, 'clearLocalSyncData()');
    for (const k of ['savedPlans', 'notes', 'verseRead_v1', 'planReadingMigrated_v1', 'badgeAwards', 'badgeAwards_v1', 'completedPlans_v1', 'logos_cloud_sync_base_v1', 'logos_last_sync_at_v1']) {
      assert.equal(ctx._map.has(k), false, k + ' must be cleared');
    }
    assert.equal(ctx._map.get('logos_last_user_id_v1'), 'u1', 'last user id must be kept');
    assert.equal(ctx._map.get('sb-abc-auth-token'), 'tok', 'supabase auth token must be kept');
    assert.equal(ctx._map.get('otherJunk'), 'junk', 'v167: unrelated local keys must be kept');
    assert.equal(ctx._map.get('recoveryBackup_v1'), 'keep', 'v167: recovery backup must be kept');
  }

  // --- 6) queueSync 가드: 게스트·미준비·허용 외 키·적용 중에는 예약하지 않는다 ---
  {
    const ctx = makeContext();
    run(ctx, `queueSync('notes')`);
    assert.equal(ctx._timers.length, 0, 'guest must not schedule a sync');
    run(ctx, `cloudState.currentUser = { id: 'u1' }; queueSync('notes')`);
    assert.equal(ctx._timers.length, 0, 'not-ready must not schedule a sync');
    run(ctx, `cloudState.ready = true; queueSync('notSyncedKey')`);
    assert.equal(ctx._timers.length, 0, 'non-allowlist key must not schedule a sync');
    run(ctx, `cloudState.applyingCloud = true; queueSync('notes')`);
    assert.equal(ctx._timers.length, 0, 'applying cloud must not schedule a sync');
    run(ctx, `cloudState.applyingCloud = false; queueSync('notes')`);
    assert.equal(ctx._timers.length, 1, 'ready user + allowlist key must schedule a sync');
    assert.equal(ctx._timers[0].ms, 1800);
  }

  // --- 7) 게스트 동작: 클라이언트·사용자 없으면 동기화·활동 기록·역할 확인이 조용히 실패한다 ---
  {
    const ctx = makeContext();
    assert.equal(await run(ctx, 'syncNow()'), false);
    assert.equal(await run(ctx, `trackEvent('app_open')`), false);
    await run(ctx, 'refreshRole()');
    assert.equal(get(ctx, 'cloudState.isAdmin'), false);
    await run(ctx, 'signOut()'); // must not throw without a client
    assert.equal(get(ctx, 'cloudState.currentUser'), null);
  }

  // --- 8) refreshRole: user_roles에 admin 행이 있으면 관리자, 없으면 일반 ---
  {
    const ctx = makeContext();
    run(ctx, `cloudState.currentUser = { id: 'u1' }`);
    run(ctx, `cloudState.client = {
      from: (table) => ({
        select: () => ({ eq: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { role: 'admin' }, error: null }) }) }) }),
      }),
    }`);
    await run(ctx, 'refreshRole()');
    assert.equal(get(ctx, 'cloudState.isAdmin'), true, 'admin row must grant admin');
    run(ctx, `cloudState.client = {
      from: (table) => ({
        select: () => ({ eq: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) }),
      }),
    }`);
    await run(ctx, 'refreshRole()');
    assert.equal(get(ctx, 'cloudState.isAdmin'), false, 'no admin row must revoke admin');
  }

  // --- 9) 사용자 전환: 다른 계정으로 바뀌면 로컬 동기화 데이터를 비우고 클라우드만 불러온다 ---
  {
    const ctx = makeContext();
    let rehydrated = false;
    ctx.logosRehydrateFromStorage = () => { rehydrated = true; };
    run(ctx, `cloudState.client = {
      from: (table) => ({
        select: () => ({ eq: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }), maybeSingle: async () => ({ data: null, error: null }) }) }),
        upsert: async (row) => ({ error: null }),
        insert: async (row) => ({ error: null }),
      }),
    }`);
    ctx._map.set('logos_last_user_id_v1', 'old-user');
    ctx._map.set('savedPlans', JSON.stringify([{ id: 'p1' }]));
    ctx._map.set('notes', JSON.stringify([{ id: 'n1' }]));
    await run(ctx, `onSessionChanged({ id: 'new-user', email: 'n@example.com', user_metadata: {} })`);
    assert.equal(ctx._map.has('savedPlans'), false, 'switch must clear previous user local data');
    assert.equal(ctx._map.has('notes'), false, 'switch must clear previous user notes');
    assert.equal(ctx._map.get('logos_last_user_id_v1'), 'new-user');
    assert.equal(get(ctx, 'cloudState.currentUser.id'), 'new-user');
    assert.equal(rehydrated, true, 'switch must rehydrate from storage');
    assert.equal(get(ctx, 'cloudState.isAdmin'), false, 'switch must reset admin');
  }

  // --- 9-1) v167 첫 로그인: 이전 사용자가 없으면 로컬 기록을 지우지 않고 병합한다 ---
  {
    const ctx = makeContext();
    let upserted = null;
    run(ctx, `cloudState.client = {
      from: (table) => ({
        select: () => ({ eq: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }), maybeSingle: async () => ({ data: null, error: null }) }) }),
        upsert: async (row) => { globalThis.__upserted = row; return { error: null }; },
        insert: async (row) => ({ error: null }),
      }),
    }`);
    ctx.__upserted = null;
    ctx._map.set('notes', JSON.stringify([{ id: 'guest-note' }]));
    ctx._map.set('badgeAwards_v1', JSON.stringify({ plans: { count: 1 } }));
    await run(ctx, `onSessionChanged({ id: 'first-user', email: 'f@example.com', user_metadata: {} })`);
    assert.equal(ctx._map.get('notes'), JSON.stringify([{ id: 'guest-note' }]), 'first login must keep guest notes');
    assert.ok(ctx._map.has('badgeAwards_v1'), 'first login must keep badge awards');
    assert.equal(ctx._map.get('logos_last_user_id_v1'), 'first-user');
    upserted = ctx.__upserted;
    assert.ok(upserted && upserted.payload.notes.includes('guest-note'), 'merged payload must upload guest notes');
    assert.ok(upserted.payload.badgeAwards_v1, 'merged payload must include badge awards');
  }

  // --- 9-2) v167 낙관적 잠금: 쓰기 전 updated_at이 바뀌면 재병합 후 재시도한다 ---
  {
    const ctx = makeContext();
    run(ctx, `cloudState.currentUser = { id: 'u1' }`);
    ctx._map.set('notes', JSON.stringify([{ id: 'local' }]));
    const reads = [
      { payload: { notes: JSON.stringify([{ id: 'cloud-old' }]) }, updated_at: 't1' },
      { updated_at: 't2' },
      { payload: { notes: JSON.stringify([{ id: 'cloud-new' }]) }, updated_at: 't2' },
      { updated_at: 't2' },
    ];
    let readCount = 0;
    ctx.__reads = reads;
    ctx.__upserts = [];
    run(ctx, `cloudState.client = {
      from: (table) => ({
        select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: globalThis.__reads[globalThis.__readCount++], error: null }) }) }),
        upsert: async (row) => { globalThis.__upserts.push(row); return { error: null }; },
        insert: async (row) => ({ error: null }),
      }),
    }`);
    ctx.__readCount = 0;
    const ok = await run(ctx, 'syncNow()');
    assert.equal(ok, true, 'sync must succeed after re-merge retry');
    assert.equal(ctx.__readCount, 4, 'must re-read before write and retry once');
    assert.equal(ctx.__upserts.length, 1, 'must write only once, after stable check');
    const ids = JSON.parse(ctx.__upserts[0].payload.notes).map((x) => x.id).sort();
    assert.deepEqual(ids, ['cloud-new', 'local'], 'retry must merge with the newest cloud payload');
  }

  // --- 10) 관리자 목록: 검색·권한 필터가 동작한다 ---
  {
    const ctx = makeContext();
    run(ctx, `adminUsersCache = [
      { user_id: 'a1', email: 'admin@example.com', display_name: '관리자', created_at: '2026-01-01', email_confirmed: true, events_30d: 5 },
      { user_id: 'u1', email: 'user@example.com', display_name: '일반', created_at: '2026-01-02', email_confirmed: true, events_30d: 2 }
    ]; adminRoleIds = new Set(['a1']);`);
    run(ctx, 'renderAdminUserList()');
    const list = ctx._elements.get('adminUserList');
    assert.equal(ctx._elements.get('adminUserCount').textContent, '2명');
    assert.match(list.innerHTML, /admin@example\.com/);
    assert.match(list.innerHTML, /user@example\.com/);
    ctx._elements.get('adminRoleFilter').value = 'admin';
    run(ctx, 'renderAdminUserList()');
    assert.equal(ctx._elements.get('adminUserCount').textContent, '1명');
    assert.match(list.innerHTML, /admin@example\.com/);
    assert.doesNotMatch(list.innerHTML, /user@example\.com/);
  }

  // --- 11) 공개 API: window.cloudAccount 메서드·getter가 그대로 있다 ---
  {
    const ctx = makeContext();
    const api = get(ctx, 'window.cloudAccount');
    for (const name of ['openAccount', 'closeAccount', 'sendMagicLink', 'signInWithPassword', 'signInWithKakao', 'saveAccountNickname', 'saveAccountPassword', 'sendPasswordReset', 'signOut', 'deleteAccount', 'syncNow', 'renderAdmin', 'trackEvent']) {
      assert.equal(typeof api[name], 'function', 'cloudAccount.' + name + ' must exist');
    }
    assert.equal(api.user, null);
    assert.equal(api.isAdmin, false);
    assert.equal(api.configured, false);
    run(ctx, `cloudState.client = {}; cloudState.currentUser = { id: 'u1' }; cloudState.isAdmin = true;`);
    assert.equal(api.user.id, 'u1');
    assert.equal(api.isAdmin, true);
    assert.equal(api.configured, true);
  }

  console.log('modular-3-cloud-account tests: OK (allowlist, merge, apply, clear, queue guards, guest, role, user switch, admin list, public API)');
}

main().catch((error) => { console.error(error); process.exit(1); });
