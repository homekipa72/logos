/* cloud-auth.js — Supabase 인증: 세션·역할 확인·로그인·닉네임·비밀번호·회원 탈퇴
 * 모듈화 3차: cloud-account.js에서 분리. */
'use strict';

function loadSupabaseLibrary() {
  if (window.supabase && window.supabase.createClient) return Promise.resolve(true);

  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = '/js/vendor/supabase.umd.js';
    script.async = true;
    script.onload = () => resolve(!!(window.supabase && window.supabase.createClient));
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}

async function refreshRole() {
  cloudState.isAdmin = false;
  if (!cloudState.client || !cloudState.currentUser) return;

  const { data, error } = await cloudState.client
    .from('user_roles')
    .select('role')
    .eq('user_id', cloudState.currentUser.id)
    .eq('role', 'admin')
    .maybeSingle();

  if (!error && data) cloudState.isAdmin = true;
}

async function onSessionChanged(user) {
  const prevUserId = (() => {
    try {
      return safeStorageGet(LAST_USER_KEY) || '';
    } catch (_) {
      return '';
    }
  })();

  const nextUser = user || null;
  const nextUserId = nextUser ? nextUser.id : '';
  // v167: 이전 사용자가 없을 때의 첫 로그인은 전환이 아니다.
  // 이 기기의 게스트 기록을 지우지 않고 syncNow 병합으로 클라우드와 합친다.
  const switched = !!(nextUserId && prevUserId && prevUserId !== nextUserId);

  cloudState.currentUser = nextUser;
  cloudState.isAdmin = false;

  if (cloudState.currentUser) {
    if (switched) {
      clearLocalSyncData();

      try {
        safeStorageSet(LAST_USER_KEY, cloudState.currentUser.id);
      } catch (_) {}

      await refreshRole();
      await loadCloudOnlyForCurrentUser();

      try {
        if (typeof window.logosRehydrateFromStorage === 'function') {
          window.logosRehydrateFromStorage();
        }
      } catch (e) {
        console.warn(e);
      }

      await trackEvent('app_open');
      updateAccountUI();
      return;
    }

    try {
      safeStorageSet(LAST_USER_KEY, cloudState.currentUser.id);
    } catch (_) {}

    await refreshRole();
    await syncNow();
    await trackEvent('app_open');

    try {
      if (typeof window.logosRehydrateFromStorage === 'function') {
        window.logosRehydrateFromStorage();
      }
    } catch (e) {}
  } else {
    cloudState.syncMessage = '이 기기에 기록을 저장하고 있습니다.';
  }

  updateAccountUI();
}

function accountEmailValue() {
  return ($('accountEmail') && $('accountEmail').value || '').trim();
}

function validAccountEmail(email) {
  return /^\S+@\S+\.\S+$/.test(email);
}

async function signInWithPassword() {
  if (!cloudState.client) return setMessage('계정 서버에 연결되지 않았습니다.', true);

  const email = accountEmailValue();
  const password = $('accountPassword') && $('accountPassword').value || '';

  if (!validAccountEmail(email)) return setMessage('올바른 이메일 주소를 입력해 주세요.', true);
  if (!password) return setMessage('비밀번호를 입력해 주세요.', true);

  const button = $('accountPasswordLogin');
  if (button) button.disabled = true;

  setMessage('로그인하고 있습니다…');

  try {
    const { error } = await cloudState.client.auth.signInWithPassword({ email, password });
    if (error) throw error;

    if ($('accountPassword')) $('accountPassword').value = '';
    setMessage('로그인되었습니다.');
  } catch (error) {
    setMessage('로그인하지 못했습니다. 이메일과 비밀번호를 확인해 주세요.', true);
    await recordClientError('login', error);
  } finally {
    if (button) button.disabled = false;
  }
}

async function sendMagicLink() {
  if (!cloudState.client) {
    setMessage('계정 기능이 아직 연결되지 않았습니다.', true);
    return;
  }

  const email = accountEmailValue();

  if (!validAccountEmail(email)) {
    setMessage('올바른 이메일 주소를 입력해 주세요.', true);
    return;
  }

  const button = $('accountSendLink');
  if (button) button.disabled = true;

  setMessage('로그인 링크를 전송하고 있습니다…');

  try {
    const { error } = await cloudState.client.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin }
    });

    if (error) throw error;

    setMessage('로그인 링크를 이메일로 보냈습니다. 링크를 누르면 계정이 연결됩니다.');
  } catch (error) {
    setMessage(error.message || '로그인 링크를 보내지 못했습니다.', true);
    await recordClientError('login', error);
  } finally {
    if (button) button.disabled = false;
  }
}

async function signInWithKakao() {
  if (!cloudState.client) {
    setMessage('계정 서버에 연결되지 않았습니다.', true);
    return;
  }

  const button = $('accountKakaoLogin');
  if (button) button.disabled = true;

  setMessage('카카오 로그인으로 이동합니다…');

  try {
    const { error } = await cloudState.client.auth.signInWithOAuth({
      provider: 'kakao',
      options: {
        redirectTo: window.location.origin
      }
    });

    if (error) throw error;
  } catch (error) {
    setMessage(error.message || '카카오 로그인을 시작하지 못했습니다.', true);
    await recordClientError('login', error);
    if (button) button.disabled = false;
  }
}

async function saveAccountNickname() {
  if (!cloudState.client || !cloudState.currentUser) {
    setMessage('먼저 로그인해 주세요.', true);
    return;
  }

  const input = $('accountNicknameInput');
  const nickname = input ? input.value.trim() : '';

  if (!nickname) {
    setMessage('닉네임을 입력해 주세요.', true);
    if (input) input.focus();
    return;
  }

  if (nickname.length > 30) {
    setMessage('닉네임은 30자 이하로 입력해 주세요.', true);
    if (input) input.focus();
    return;
  }

  const button = $('accountNicknameSave');
  if (button) button.disabled = true;

  setMessage('닉네임을 저장하고 있습니다…');

  try {
    const existingMetadata = cloudState.currentUser.user_metadata || {};

    const { data, error } = await cloudState.client.auth.updateUser({
      data: {
        ...existingMetadata,
        nickname
      }
    });

    if (error) throw error;

    if (data && data.user) {
      cloudState.currentUser = data.user;
    }

    updateAccountUI();
    setMessage('닉네임이 변경되었습니다.');
  } catch (error) {
    console.error('닉네임 저장 오류:', error);
    setMessage(error.message || '닉네임을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.', true);
  } finally {
    if (button) button.disabled = false;
  }
}

async function saveAccountPassword() {
  if (!cloudState.client || !cloudState.currentUser) return setMessage('먼저 로그인해 주세요.', true);

  const password = $('accountNewPassword') && $('accountNewPassword').value || '';

  if (password.length < 8) {
    return setMessage('비밀번호는 8자 이상 입력해 주세요.', true);
  }

  setMessage('비밀번호를 저장하고 있습니다…');

  try {
    const { error } = await cloudState.client.auth.updateUser({ password });
    if (error) throw error;

    $('accountNewPassword').value = '';
    setMessage('비밀번호가 설정되었습니다. 다음 로그인부터 이메일과 비밀번호를 사용할 수 있습니다.');
  } catch (error) {
    setMessage(error.message || '비밀번호를 저장하지 못했습니다.', true);
    await recordClientError('login', error);
  }
}

async function sendPasswordReset() {
  if (!cloudState.client) return setMessage('계정 서버에 연결되지 않았습니다.', true);

  const email = accountEmailValue();

  if (!validAccountEmail(email)) {
    return setMessage('비밀번호 재설정 안내를 받을 이메일 주소를 입력해 주세요.', true);
  }

  const button = $('accountPasswordReset');
  if (button) button.disabled = true;

  setMessage('비밀번호 재설정 링크를 보내고 있습니다…');

  try {
    const { error } = await cloudState.client.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin
    });

    if (error) throw error;

    setMessage('비밀번호 재설정 링크를 이메일로 보냈습니다.');
  } catch (error) {
    setMessage(error.message || '재설정 링크를 보내지 못했습니다.', true);
    await recordClientError('login', error);
  } finally {
    if (button) button.disabled = false;
  }
}

async function signOut() {
  if (!cloudState.client) return;

  if (cloudState.currentUser && cloudState.currentUser.id) {
    try {
      safeStorageSet(LAST_USER_KEY, cloudState.currentUser.id);
    } catch (_) {}
  }

  const { error } = await cloudState.client.auth.signOut();

  if (error) {
    cloudState.syncMessage = '로그아웃하지 못했습니다: ' + error.message;
    updateAccountUI();
    return;
  }

  closeAccount();
}

async function deleteAccount() {
  if (!cloudState.client || !cloudState.currentUser) {
    setMessage('로그인이 필요합니다.', true);
    return;
  }

  /* v172: 회원 탈퇴 확인은 브라우저 기본 창이 아니라 앱 대화상자로 한다.
   * 첫 확인은 appConfirm, '탈퇴' 입력 확인은 appPrompt(대화상자 안 입력란)이다.
   * 실제 탈퇴 로직(서버 삭제 호출)은 그대로 둔다. */
  const confirmed = await appConfirm(
    '회원 탈퇴를 진행하시겠습니까?\n\n' +
    '서버에 저장된 계정과 해당 계정의 클라우드 기록이 삭제됩니다.\n' +
    '이 기기에 저장된 통독 진도와 묵상 기록은 삭제하지 않습니다.\n\n' +
    '중요한 기록은 먼저 JSON으로 백업해 주세요.',
    '회원 탈퇴'
  );

  if (!confirmed) return;

  const finalConfirm = await appPrompt(
    '정말 탈퇴하려면 아래에 탈퇴라고 입력하세요.',
    '회원 탈퇴 확인',
    { label: '확인 입력', placeholder: '탈퇴' }
  );

  if (finalConfirm !== '탈퇴') {
    setMessage('회원 탈퇴가 취소되었습니다.');
    return;
  }

  try {
    setMessage('계정 삭제를 요청하고 있습니다.');

    const { data: sessionData, error: sessionError } =
      await cloudState.client.auth.getSession();

    if (sessionError) throw sessionError;

    const accessToken = sessionData &&
      sessionData.session &&
      sessionData.session.access_token;

    if (!accessToken) {
      throw new Error('로그인 정보를 확인할 수 없습니다. 다시 로그인해 주세요.');
    }

    const response = await fetch('/api/account-delete', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + accessToken
      }
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(result.error || '계정 삭제에 실패했습니다.');
    }

    await cloudState.client.auth.signOut({ scope: 'local' });

    cloudState.currentUser = null;
    cloudState.isAdmin = false;
    cloudState.syncMessage = '이 기기에 저장된 기록은 그대로 보존됩니다.';

    updateAccountUI();
    closeAccount();

    window.alert(
      '회원 탈퇴가 완료되었습니다.\n' +
      '이 기기에 저장된 통독 진도와 묵상 기록은 유지됩니다.'
    );
  } catch (error) {
    setMessage(error.message || '회원 탈퇴를 처리하지 못했습니다.', true);
  }
}
