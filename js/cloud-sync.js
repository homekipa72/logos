/* cloud-sync.js — Supabase 동기화: 수집·세 갈래 병합·적용·동기화·재시도·활동 기록
 * 모듈화 3차: cloud-account.js에서 분리. SYNC_KEYS allowlist와 충돌 해결 규칙은
 * 그대로 둔다. */
'use strict';

const SYNC_BASE_KEY = 'logos_cloud_sync_base_v1';
const MISSING = Object.freeze({ missing: true });

function parseRaw(raw) {
  if (raw == null) return null;
  try {
    return JSON.parse(raw);
  } catch (_) {
    return raw;
  }
}

function collectLocalData() {
  const result = {};

  SYNC_KEYS.forEach((key) => {
    try {
      let raw = safeStorageGet(key);
      if (raw == null && window.store && typeof store.getItem === 'function') {
        raw = store.getItem(key);
      }
      if (raw != null) result[key] = raw;
    } catch (_) {
      /* storage may be blocked in private browsing */
    }
  });

  return result;
}

function clearLocalSyncData() {
  const keepPrefix = ['sb-', 'supabase.auth'];
  const keepExact = new Set([LAST_USER_KEY]);

  function shouldKeep(key) {
    if (!key) return true;
    if (keepExact.has(key)) return true;
    if (key.indexOf('auth-token') >= 0) return true;
    if (key.indexOf('logos-auth') >= 0) return true;

    for (let i = 0; i < keepPrefix.length; i++) {
      if (key.indexOf(keepPrefix[i]) === 0 || key.indexOf(keepPrefix[i]) >= 0) {
        return true;
      }
    }

    return false;
  }

  const keys = SYNC_KEYS.concat([
    SYNC_BASE_KEY, LAST_SYNC_KEY,
    'planReadingMigrated_v1', 'badgeAwards', 'badgeCompleteSnap',
    'completedPlans', 'completedPlans_v1'
  ]);

  keys.forEach((key) => {
    try {
      if (window.store && typeof store.removeItem === 'function') {
        store.removeItem(key);
      }
    } catch (_) {}

    try {
      safeStorageRemove(key);
    } catch (_) {}
  });

  try {
    if (window.store && typeof store.removeItem === 'function') {
      const extra = [];

      try {
        const ls = window.localStorage;
        if (ls && typeof ls.length === 'number') {
          for (let i = 0; i < ls.length; i++) {
            let k = null;
            try { k = ls.key(i); } catch (_) { k = null; }
            if (k && !shouldKeep(k)) extra.push(k);
          }
        }
      } catch (_) {}

      extra.forEach((k) => {
        try { store.removeItem(k); } catch (_) {}
        try { safeStorageRemove(k); } catch (_) {}
      });
    }
  } catch (_) {}
}

async function loadCloudOnlyForCurrentUser() {
  if (!cloudState.client || !cloudState.currentUser) return false;

  try {
    const { data: row, error: readError } = await cloudState.client
      .from('user_app_data')
      .select('payload')
      .eq('user_id', cloudState.currentUser.id)
      .maybeSingle();

    if (readError) throw readError;

    const cloudPayload = (row && row.payload) ? row.payload : {};
    applyPayload(cloudPayload);

    try {
      safeStorageSet(SYNC_BASE_KEY, JSON.stringify(cloudPayload));
      safeStorageSet(LAST_SYNC_KEY, new Date().toISOString());
    } catch (_) {}

    cloudState.syncMessage = '계정 기록을 불러왔습니다.';
    return true;
  } catch (error) {
    console.error('계정 데이터 로드 오류:', error);
    cloudState.syncMessage = '계정 기록을 불러오지 못했습니다. 이 계정 클라우드가 비어 있을 수 있습니다.';
    applyPayload({});
    return false;
  }
}

function sameValue(a, b) {
  if (a === b) return true;
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch (_) {
    return false;
  }
}

function itemIdentity(item) {
  if (item && typeof item === 'object') {
    if (item.id != null) return 'id:' + item.id;
    if (item.key != null) return 'key:' + item.key;
    if (item.date != null) return 'date:' + item.date;
  }
  return 'value:' + JSON.stringify(item);
}

function mergeThreeWay(base, local, cloud) {
  if (sameValue(local, base)) return cloud;
  if (sameValue(cloud, base)) return local;
  if (local === MISSING && base !== MISSING) return MISSING;
  if (cloud === MISSING && base !== MISSING) return MISSING;

  if (Array.isArray(local) && Array.isArray(cloud)) {
    const b = Array.isArray(base) ? base : [];
    const bm = new Map(b.map((item) => [itemIdentity(item), item]));
    const lm = new Map(local.map((item) => [itemIdentity(item), item]));
    const cm = new Map(cloud.map((item) => [itemIdentity(item), item]));
    const keys = [...new Set([...lm.keys(), ...cm.keys(), ...bm.keys()])];
    const merged = [];

    keys.forEach((key) => {
      const bv = bm.has(key) ? bm.get(key) : MISSING;
      const lv = lm.has(key) ? lm.get(key) : MISSING;
      const cv = cm.has(key) ? cm.get(key) : MISSING;
      const value = mergeThreeWay(bv, lv, cv);
      if (value !== MISSING) merged.push(value);
    });

    return merged;
  }

  if (local && cloud && typeof local === 'object' && typeof cloud === 'object'
    && !Array.isArray(local) && !Array.isArray(cloud)) {
    const b = base && typeof base === 'object' && !Array.isArray(base) ? base : {};
    const keys = new Set([...Object.keys(b), ...Object.keys(local), ...Object.keys(cloud)]);
    const merged = {};

    keys.forEach((key) => {
      const bv = Object.prototype.hasOwnProperty.call(b, key) ? b[key] : MISSING;
      const lv = Object.prototype.hasOwnProperty.call(local, key) ? local[key] : MISSING;
      const cv = Object.prototype.hasOwnProperty.call(cloud, key) ? cloud[key] : MISSING;
      const value = mergeThreeWay(bv, lv, cv);
      if (value !== MISSING) merged[key] = value;
    });

    return merged;
  }

  return cloud;
}

function readSyncBase() {
  try {
    return JSON.parse(safeStorageGet(SYNC_BASE_KEY) || '{}');
  } catch (_) {
    return {};
  }
}

function mergePayload(localPayload, cloudPayload) {
  const basePayload = readSyncBase();
  const result = {};

  SYNC_KEYS.forEach((key) => {
    const baseRaw = Object.prototype.hasOwnProperty.call(basePayload, key) ? basePayload[key] : MISSING;
    const localRaw = Object.prototype.hasOwnProperty.call(localPayload, key) ? localPayload[key] : MISSING;
    const cloudRaw = Object.prototype.hasOwnProperty.call(cloudPayload || {}, key) ? cloudPayload[key] : MISSING;

    const baseValue = baseRaw === MISSING ? MISSING : parseRaw(baseRaw);
    const localValue = localRaw === MISSING ? MISSING : parseRaw(localRaw);
    const cloudValue = cloudRaw === MISSING ? MISSING : parseRaw(cloudRaw);

    const merged = mergeThreeWay(baseValue, localValue, cloudValue);

    if (merged !== MISSING) {
      result[key] = typeof merged === 'string' ? merged : JSON.stringify(merged);
    }
  });

  return result;
}

function applyPayload(payload) {
  cloudState.applyingCloud = true;

  try {
    const next = payload || {};

    SYNC_KEYS.forEach((key) => {
      if (!Object.prototype.hasOwnProperty.call(next, key)) {
        try {
          if (window.store && store.removeItem) store.removeItem(key);
        } catch (_) {}

        try {
          safeStorageRemove(key);
        } catch (_) {}
      }
    });

    Object.entries(next).forEach(([key, value]) => {
      if (!SYNC_KEYS.includes(key) || typeof value !== 'string') return;

      try {
        if (window.store && store.setItem) store.setItem(key, value);
        else safeStorageSet(key, value);
      } catch (_) {
        try {
          safeStorageSet(key, value);
        } catch (__) {}
      }
    });
  } finally {
    cloudState.applyingCloud = false;
  }
}

function scheduleSyncRetry() {
  if (!cloudState.currentUser || cloudState.retryTimer) return;

  if (cloudState.retryAttempt >= SYNC_RETRY_DELAYS.length) {
    cloudState.syncMessage = '자동 재시도가 종료되었습니다. 인터넷 연결을 확인한 뒤 다시 동기화해 주세요.';
    updateAccountUI();
    return;
  }

  const delay = SYNC_RETRY_DELAYS[cloudState.retryAttempt];
  cloudState.retryAttempt++;

  cloudState.syncMessage = Math.round(delay / 1000) + '초 후 동기화를 다시 시도합니다.';
  updateAccountUI();

  cloudState.retryTimer = setTimeout(() => {
    cloudState.retryTimer = null;
    syncNow();
  }, delay);
}

async function recordClientError(operation, error) {
  if (!cloudState.client || !cloudState.currentUser) return false;

  const allowed = [
    'sync',
    'activity_log',
    'login',
    'initialization',
    'admin_dashboard'
  ];

  if (!allowed.includes(operation)) return false;

  const errorCode = error && typeof error.code === 'string'
    ? error.code.slice(0, 40)
    : null;

  try {
    const { error: insertError } = await cloudState.client
      .from('client_error_events')
      .insert({
        user_id: cloudState.currentUser.id,
        operation,
        error_code: errorCode
      });

    if (insertError) throw insertError;
    return true;
  } catch (_) {
    console.warn('오류 기록을 저장하지 못했습니다.');
    return false;
  }
}

async function syncNow() {
  if (!cloudState.client || !cloudState.currentUser) return false;

  if (cloudState.syncing) {
    if (cloudState.syncTimer) clearTimeout(cloudState.syncTimer);
    cloudState.syncTimer = setTimeout(() => { syncNow(); }, 1600);
    return false;
  }

  cloudState.syncing = true;
  cloudState.syncMessage = '기록을 동기화하고 있습니다…';
  updateAccountUI();

  try {
    const { data: row, error: readError } = await cloudState.client
      .from('user_app_data')
      .select('payload')
      .eq('user_id', cloudState.currentUser.id)
      .maybeSingle();

    if (readError) throw readError;

    const cloudPayload = row && row.payload ? row.payload : readSyncBase();
    const merged = mergePayload(collectLocalData(), cloudPayload);

    applyPayload(merged);

    const { error: writeError } = await cloudState.client.from('user_app_data').upsert({
      user_id: cloudState.currentUser.id,
      payload: merged,
      updated_at: new Date().toISOString()
    }, { onConflict: 'user_id' });

    if (writeError) throw writeError;

    try {
      safeStorageSet(SYNC_BASE_KEY, JSON.stringify(merged));
      safeStorageSet(LAST_SYNC_KEY, new Date().toISOString());
    } catch (_) {}

    if (cloudState.retryTimer) clearTimeout(cloudState.retryTimer);
    cloudState.retryTimer = null;
    cloudState.retryAttempt = 0;

    cloudState.syncMessage = '동기화 완료 · ' + new Date().toLocaleTimeString('ko-KR', {
      hour: '2-digit',
      minute: '2-digit'
    });

    updateAccountUI();
    return true;
  } catch (error) {
    console.error('Logos 동기화 오류:', error);
    await recordClientError('sync', error);
    cloudState.syncMessage = '동기화에 실패했습니다. 이 기기의 기록은 그대로 보존됩니다.';
    scheduleSyncRetry();
    return false;
  } finally {
    cloudState.syncing = false;
  }
}

function queueSync(key) {
  if (cloudState.applyingCloud || !cloudState.currentUser || !cloudState.ready || !SYNC_KEYS.includes(key)) return;

  if (cloudState.syncTimer) clearTimeout(cloudState.syncTimer);
  cloudState.syncTimer = setTimeout(() => { syncNow(); }, 1800);

  const eventMap = {
    planReadingState_v1: 'reading_progress_updated',
    verseRead_v1: 'reading_progress_updated',
    chapterRead_v1: 'reading_progress_updated',
    notes: 'meditation_saved',
    verseShelf_v1: 'verse_meditation_saved'
  };

  if (eventMap[key]) trackEvent(eventMap[key]);
}

async function trackEvent(eventName, metadata) {
  if (!cloudState.client || !cloudState.currentUser) return false;

  const now = Date.now();

  if (cloudState.lastEventAt[eventName] &&
    now - cloudState.lastEventAt[eventName] < EVENT_COOLDOWN_MS) {
    return false;
  }

  cloudState.lastEventAt[eventName] = now;

  try {
    const { error } = await cloudState.client.from('activity_events').insert({
      user_id: cloudState.currentUser.id,
      event_name: eventName,
      metadata: metadata || {}
    });

    if (error) throw error;
    return true;
  } catch (error) {
    delete cloudState.lastEventAt[eventName];
    console.warn('활동 기록을 저장하지 못했습니다:', error);
    await recordClientError('activity_log', error);
    return false;
  }
}
