/* cloud-core.js — 계정·동기화 공유 상태·상수·저수준 도우미
 * 모듈화 3차: cloud-account.js(IIFE)에서 분리. `$`는 js/data.js 전역과
 * 같은 구현이라 여기서 다시 선언하지 않는다. */
'use strict';

const SYNC_KEYS = [
  'activePlanId', 'savedPlans', 'completedPlans_v1', 'planReadingState_v1',
  'cumulativeReading_v1', 'lastReadByPlan', 'verseRead_v1', 'chapterRead_v1',
  'verseTotal_v1', 'verseShelf_v1', 'notes', 'themePref', 'fontFamily',
  'fontSize', 'lineHeight', 'hideNotes', 'days', 'start', 'planType',
  'customPeriods', 'customBooks', 'weeklyPlanId', 'readScrollMap_v1',
  'icsAlarm', 'icsRange', 'icsTime',
  // v167: 증표·인증서·카드 테마도 동기화해 JSON 백업 범위와 맞춘다.
  'badgeAwards_v1', 'badgeCompleteSnap_v1', 'pathCertificates_v1',
  'badgeCertificateName', 'badgeCertificateBaptismName', 'certificateSeq_v1',
  'cardTheme',
  // v180: 성경통독 40주간 상태(영상 진행·주간 마스터 발급)도 동기화한다.
  'program40weeks_v1'
];

const EVENT_COOLDOWN_MS = 8000;

const SYNC_RETRY_DELAYS = [5000, 15000, 60000];

const LAST_SYNC_KEY = 'logos_last_sync_at_v1';

const LAST_USER_KEY = 'logos_last_user_id_v1';

const cloudState = {
  client: null,
  currentUser: null,
  isAdmin: false,
  ready: false,
  syncing: false,
  applyingCloud: false,
  syncTimer: null,
  retryTimer: null,
  retryAttempt: 0,
  lastEventAt: Object.create(null),
  syncMessage: '이 기기에 기록을 저장하고 있습니다.'
};

function safeStorageGet(key) {
  try {
    if (window.store && typeof store.getItem === 'function') return store.getItem(key);
  } catch (_) {}
  try { return window.localStorage.getItem(key); } catch (_) { return null; }
}
function safeStorageSet(key, value) {
  try {
    if (window.store && typeof store.setItem === 'function') return store.setItem(key, value);
  } catch (_) {}
  try { window.localStorage.setItem(key, value); return true; } catch (_) { return false; }
}
function safeStorageRemove(key) {
  try {
    if (window.store && typeof store.removeItem === 'function') store.removeItem(key);
  } catch (_) {}
  try { window.localStorage.removeItem(key); } catch (_) {}
}

const escapeHtml = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c]);
const formatDate = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('ko-KR', { dateStyle: 'short', timeStyle: 'short' });
};

function setMessage(message, error) {
  ['accountMessage', 'accountSignedInMessage'].forEach(id => {
    const el = $(id);
    if (el) {
      el.textContent = message;
      el.classList.toggle('error', !!error);
    }
  });
}
