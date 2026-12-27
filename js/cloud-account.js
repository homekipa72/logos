/* cloud-account.js — 계정 UI·초기화·window.cloudAccount 공개 API
 * 모듈화 3차: 동기화·인증·관리자 기능을 cloud-sync.js / cloud-auth.js /
 * cloud-admin.js로 나누고, 이 파일에는 계정 화면과 조립만 남겼다.
 * 공개 이름(cloudAccount 메서드·getter)은 그대로 둔다. */
'use strict';

function ensureNicknameEditor() {
  const signedIn = $('accountSignedIn');
  if (!signedIn || $('accountNicknameEditor')) return;

  const editor = document.createElement('div');
  editor.id = 'accountNicknameEditor';
  editor.className = 'notice';
  editor.style.margin = '10px 0';
  editor.innerHTML =
    '<label for="accountNicknameInput" class="small block-mb-5-label">닉네임 변경</label>' +
    '<div class="row flex-align-gap-6">' +
    '<input id="accountNicknameInput" type="text" maxlength="30" autocomplete="nickname" placeholder="사용할 닉네임 (최대 30자)" class="min-w-0">' +
    '<button id="accountNicknameSave" type="button" class="alt">저장</button></div>' +
    '<p class="small muted m-6-0-0">Logos 계정에 표시되는 닉네임입니다.</p>';

  const notice = signedIn.querySelector('.notice');
  if (notice && notice.parentNode) {
    notice.parentNode.insertBefore(editor, notice.nextSibling);
  } else {
    signedIn.insertBefore(editor, signedIn.firstChild);
  }

  const saveButton = $('accountNicknameSave');
  if (saveButton) saveButton.addEventListener('click', saveAccountNickname);

  const input = $('accountNicknameInput');
  if (input) {
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') saveAccountNickname();
    });
  }
}

function updateAccountUI() {
  const buttonLabel = $('accountButtonLabel');
  const hint = $('accountButtonHint');
  const signedOut = $('accountSignedOut');
  const signedIn = $('accountSignedIn');
  const adminNav = $('adminNavButton');
  const narrow = typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 760px)').matches;

  if (buttonLabel) {
    buttonLabel.textContent = cloudState.currentUser
      ? (narrow ? '계정' : '계정 · 동기화')
      : (narrow ? '동기화' : '기록 동기화 · 로그인');
  }

  if (hint) {
    hint.textContent = cloudState.currentUser
      ? (cloudState.isAdmin ? '관리자 계정' : '계정 연결됨 · 기록 동기화')
      : '가입 없이 바로 이용할 수 있습니다.';
  }

  if (signedOut) signedOut.classList.toggle('hidden', !!cloudState.currentUser);
  if (signedIn) signedIn.classList.toggle('hidden', !cloudState.currentUser);

  if ($('accountUserEmail')) {
    $('accountUserEmail').textContent = cloudState.currentUser
      ? (cloudState.currentUser.email || '연결된 계정')
      : '';
  }

  const metadata = cloudState.currentUser && cloudState.currentUser.user_metadata
    ? cloudState.currentUser.user_metadata : {};

  const kakaoProfile = metadata.kakao_account && metadata.kakao_account.profile
    ? metadata.kakao_account.profile : {};

  const displayName =
    metadata.nickname ||
    metadata.name ||
    metadata.full_name ||
    metadata.preferred_username ||
    metadata.user_name ||
    metadata.display_name ||
    kakaoProfile.nickname ||
    '';

  const nameEl = $('accountUserName');

  if (nameEl) {
    nameEl.textContent = displayName
      ? '닉네임: ' + displayName
      : '닉네임 정보가 전달되지 않았습니다.';
    nameEl.classList.toggle('muted', !displayName);
  }

  if (cloudState.currentUser) {
    ensureNicknameEditor();

    const nicknameInput = $('accountNicknameInput');
    if (nicknameInput && document.activeElement !== nicknameInput) {
      nicknameInput.value = metadata.nickname || displayName || '';
    }
  }

  const lastSyncAt = safeStorageGet(LAST_SYNC_KEY);

  if ($('accountSyncStatus')) {
    $('accountSyncStatus').textContent = cloudState.syncMessage +
      ' · 마지막 성공: ' + (lastSyncAt ? formatDate(lastSyncAt) : '기록 없음');
  }
  // 설계 2-4번: 동기화 상태가 바뀌면 순례 지도·환경 설정의 공유 표시기도
  // 함께 갱신한다. 계정 모달과 같은 "마지막 성공" 형식을 쓴다.
  try{ if(typeof renderBackupStatus==='function') renderBackupStatus(); }catch(e){}

  if (adminNav) adminNav.classList.toggle('hidden', !cloudState.isAdmin);

  const certAdminBtn = $('certAdminVaultButton');
  if (certAdminBtn) certAdminBtn.classList.toggle('hidden', !cloudState.isAdmin);

  const adminShortcut = $('adminAccountShortcut');
  if (adminShortcut) adminShortcut.classList.toggle('hidden', !cloudState.isAdmin);
}

function openAccount() {
  const modal = $('accountModal');
  if (!modal) return;
  modal.classList.remove('hidden');
  modal.setAttribute('aria-hidden', 'false');
  updateAccountUI();
  if (!cloudState.currentUser && $('accountEmail')) $('accountEmail').focus();
}

function closeAccount() {
  const modal = $('accountModal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.setAttribute('aria-hidden', 'true');
}

async function initialize() {
  updateAccountUI();

  if (window.store && typeof store.onWrite === 'function') {
    store.onWrite((key) => queueSync(key));
  }

  try {
    const response = await fetch('/api/config', { cache: 'no-store' });

    if (!response.ok) throw new Error('설정 API 오류');

    const config = await response.json();

    if (!config.supabaseUrl || !config.supabaseAnonKey) {
      cloudState.ready = true;
      setMessage('계정 연결은 아직 설정되지 않았습니다. 회원가입 없이 모든 기본 기능을 사용할 수 있습니다.');
      return;
    }

    const loaded = await loadSupabaseLibrary();

    if (!loaded) {
      throw new Error('로그인 모듈을 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.');
    }

    cloudState.client = window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storage: {
        getItem: (key) => safeStorageGet(key),
        setItem: (key, value) => { safeStorageSet(key, value); },
        removeItem: (key) => { safeStorageRemove(key); }
      },
        storageKey: 'logos-auth-v1',
        flowType: 'pkce'
      }
    });

    cloudState.ready = true;

    const { data, error } = await cloudState.client.auth.getSession();

    if (error) throw error;

    await onSessionChanged(data.session && data.session.user);

    cloudState.client.auth.onAuthStateChange((event, session) => {
      setTimeout(async () => {
        await onSessionChanged(session && session.user);

        if (event === 'PASSWORD_RECOVERY') {
          openAccount();
          setMessage('새 비밀번호를 입력한 뒤 저장해 주세요.');

          if ($('accountNewPassword')) {
            $('accountNewPassword').focus();
          }
        }
      }, 0);
    });

  } catch (error) {
    console.warn('계정 기능을 초기화하지 못했습니다. 게스트 모드로 계속합니다.', error);
    await recordClientError('initialization', error);

    cloudState.ready = true;
    cloudState.client = null;

    setMessage('계정 서버에 연결하지 못했습니다. 이 기기의 기록은 그대로 사용할 수 있습니다.', true);
  }
}

window.cloudAccount = {
  openAccount,
  closeAccount,
  sendMagicLink,
  signInWithPassword,
  signInWithKakao,
  saveAccountNickname,
  saveAccountPassword,
  sendPasswordReset,
  signOut,
  deleteAccount,
  syncNow,
  renderAdmin,
  trackEvent,
  async issueCertificate(payload){ if(!cloudState.client||!cloudState.currentUser) return null; const {data,error}=await cloudState.client.rpc('issue_certificate',payload); if(error) throw error; return data; },
  get user() {
    return cloudState.currentUser;
  },
  get isAdmin() {
    return cloudState.isAdmin;
  },
  get configured() {
    return !!cloudState.client;
  }
};

window.addEventListener('online', () => {
  if (!cloudState.client || !cloudState.currentUser) return;

  if (cloudState.retryTimer) clearTimeout(cloudState.retryTimer);
  cloudState.retryTimer = null;
  cloudState.retryAttempt = 0;

  cloudState.syncMessage = '인터넷 연결이 복구되었습니다. 동기화를 시작합니다.';
  updateAccountUI();
  syncNow();
});

document.addEventListener('DOMContentLoaded', () => {
  const modal = $('accountModal');

  if (modal) {
    modal.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeAccount();
    });
  }

  initialize();
});
