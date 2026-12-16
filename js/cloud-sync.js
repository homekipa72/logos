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
  // v167: 계정 전환 시 동기화 대상 키와 레거시 동기화 키만 지운다.
  // 복구 백업(recoveryBackup*)·인증 토큰·마지막 사용자 등 무관한
  // localStorage는 건드리지 않는다.
  const keys = SYNC_KEYS.concat([
    SYNC_BASE_KEY, LAST_SYNC_KEY,
    'planReadingMigrated_v1', 'badgeAwards', 'badgeCompleteSnap',
    'completedPlans'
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

/* v180: 성경통독 40주간 상태 병합. 영상 진행은 더 많이 본 쪽, 완료는
 * 한쪽이라도 완료면 유지, 발급 기록은 합집합, 날짜는 먼저 기록된 쪽을
 * 유지해 두 기기에서 진행해도 기록이 뒤로 돌아가지 않는다. */
function mergeProgram40State(local, cloud) {
  const a = local && typeof local === 'object' && !Array.isArray(local) ? local : null;
  const b = cloud && typeof cloud === 'object' && !Array.isArray(cloud) ? cloud : null;
  if (!a) return b === null ? MISSING : b;
  if (!b) return a;
  const earlier = (x, y) => {
    if (!x) return y || null;
    if (!y) return x;
    return String(x) <= String(y) ? x : y;
  };
  const later = (x, y) => {
    if (!x) return y || null;
    if (!y) return x;
    return String(x) >= String(y) ? x : y;
  };
  const progressOf = (state) => !!(state.startedAt || state.completedAt ||
    Object.keys(state.video || {}).length || Object.keys(state.issued || {}).length ||
    Object.keys(state.completedDays || {}).length);
  const runIdOf = (state) => state.runId || (progressOf(state) ? 'legacy-program40' : null);
  const deletedRuns = { ...(a.deletedRuns || {}) };
  Object.entries(b.deletedRuns || {}).forEach(([runId, deletedAt]) => {
    deletedRuns[runId] = later(deletedRuns[runId], deletedAt);
  });
  const weekdaySetting = (() => {
    const at = typeof a.weekdaySettingUpdatedAt === 'string' ? a.weekdaySettingUpdatedAt : '';
    const bt = typeof b.weekdaySettingUpdatedAt === 'string' ? b.weekdaySettingUpdatedAt : '';
    const chosen = bt > at ? b : a;
    const start = Number(chosen.startWeekday);
    return {
      showWeekday: chosen.showWeekday === true,
      startWeekday: Number.isInteger(start) && start >= 1 && start <= 7 ? start : 1,
      weekdaySettingUpdatedAt: bt > at ? bt : (at || null)
    };
  })();
  const aRun = runIdOf(a), bRun = runIdOf(b);
  const deletedState = (deletedAt) => ({
    runId: null, status: 'deleted', startedAt: null, pausedAt: null,
    completedDays: {}, video: {}, issued: {}, completedAt: null,
    completedCertificateNo: '', deletedRuns,
    runUpdatedAt: later(deletedAt, later(a.runUpdatedAt, b.runUpdatedAt)),
    ...weekdaySetting
  });
  if (aRun && bRun && aRun !== bRun) {
    const aDeleted = deletedRuns[aRun], bDeleted = deletedRuns[bRun];
    if (aDeleted && !bDeleted) return { ...b, deletedRuns, ...weekdaySetting };
    if (bDeleted && !aDeleted) return { ...a, deletedRuns, ...weekdaySetting };
    const aAt = String(a.runUpdatedAt || a.startedAt || '');
    const bAt = String(b.runUpdatedAt || b.startedAt || '');
    return { ...(bAt > aAt ? b : a), deletedRuns, ...weekdaySetting };
  }
  const runId = aRun || bRun;
  if (runId && deletedRuns[runId]) return deletedState(deletedRuns[runId]);
  if (!runId) {
    const chosen = String(b.runUpdatedAt || '') > String(a.runUpdatedAt || '') ? b : a;
    return { ...chosen, runId: null, deletedRuns, ...weekdaySetting };
  }
  const video = {};
  const weeks = new Set([...Object.keys(a.video || {}), ...Object.keys(b.video || {})]);
  weeks.forEach((w) => {
    const va = (a.video || {})[w] || {};
    const vb = (b.video || {})[w] || {};
    const progress = Math.max(Number(va.progress || 0), Number(vb.progress || 0));
    video[w] = {
      progress,
      done: Boolean(va.done || vb.done || progress >= 0.9),
      updatedAt: later(va.updatedAt, vb.updatedAt)
    };
  });
  const statusChosen = String(b.runUpdatedAt || '') > String(a.runUpdatedAt || '') ? b : a;
  const completedAt = earlier(a.completedAt, b.completedAt);
  return {
    runId,
    status: completedAt ? 'completed' : (statusChosen.status || 'in_progress'),
    startedAt: earlier(a.startedAt, b.startedAt),
    pausedAt: statusChosen.status === 'paused' ? (statusChosen.pausedAt || null) : null,
    completedDays: { ...(a.completedDays || {}), ...(b.completedDays || {}) },
    video,
    issued: { ...(a.issued || {}), ...(b.issued || {}) },
    completedAt,
    completedCertificateNo: a.completedCertificateNo || b.completedCertificateNo || '',
    deletedRuns,
    runUpdatedAt: later(a.runUpdatedAt, b.runUpdatedAt),
    ...weekdaySetting
  };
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

    const merged = key === 'program40weeks_v1'
      ? mergeProgram40State(
          localValue === MISSING ? null : localValue,
          cloudValue === MISSING ? null : cloudValue)
      : mergeThreeWay(baseValue, localValue, cloudValue);

    if (merged !== MISSING) {
      result[key] = typeof merged === 'string' ? merged : JSON.stringify(merged);
    }
  });

  // v189 (A1): 이 기기가 모르는 클라우드 키는 해석하지 않고 그대로 보존한다.
  // 구버전 기기가 동기화할 때 새 버전이 만든 키(예: 새 프로그램 상태)를
  // 지우지 않기 위해서다. 아는 키의 삭제 의도는 위 병합이 그대로 반영한다.
  Object.keys(cloudPayload || {}).forEach((key) => {
    if (SYNC_KEYS.includes(key)) return;
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') return;
    result[key] = cloudPayload[key];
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
    // v167: updated_at 낙관적 잠금. 읽기→병합 뒤 쓰기 전에 다시 읽어
    // 다른 기기가 그사이 썼으면(updated_at 변경) 최신 클라우드와
    // 재병합해 재시도한다(최대 3회). 로컬 스냅샷은 처음 것만 쓴다.
    const localPayload = collectLocalData();
    let merged = null;
    let stable = false;

    for (let attempt = 0; attempt < 3 && !stable; attempt++) {
      const { data: row, error: readError } = await cloudState.client
        .from('user_app_data')
        .select('payload, updated_at')
        .eq('user_id', cloudState.currentUser.id)
        .maybeSingle();

      if (readError) throw readError;

      const seenUpdatedAt = row ? (row.updated_at || null) : null;
      const cloudPayload = row && row.payload ? row.payload : readSyncBase();
      merged = mergePayload(localPayload, cloudPayload);

      const { data: checkRow, error: checkError } = await cloudState.client
        .from('user_app_data')
        .select('updated_at')
        .eq('user_id', cloudState.currentUser.id)
        .maybeSingle();

      if (checkError) throw checkError;

      const checkUpdatedAt = checkRow ? (checkRow.updated_at || null) : null;
      stable = checkUpdatedAt === seenUpdatedAt;
    }

    if (!stable) {
      throw new Error('동시 동기화 경합으로 재시도 한도를 넘었습니다.');
    }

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
