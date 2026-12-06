/* cloud-admin.js — 관리자 대시보드: 가입자 목록·오류 기록
 * 모듈화 3차: cloud-account.js에서 분리. 관리자 여부는 cloudState.isAdmin으로 본다. */
'use strict';

let adminUsersCache = [];
let adminRoleIds = new Set();
let adminFiltersBound = false;

function bindAdminFilters() {
  if (adminFiltersBound) return;

  adminFiltersBound = true;

  ['adminUserSearch', 'adminRoleFilter', 'adminVerifyFilter'].forEach((id) => {
    const el = $(id);
    if (!el) return;

    el.addEventListener('input', () => renderAdminUserList());
    el.addEventListener('change', () => renderAdminUserList());
  });
}

function renderAdminUserList() {
  const list = $('adminUserList');
  const count = $('adminUserCount');
  if (!list) return;

  const q = (($('adminUserSearch') && $('adminUserSearch').value) || '').trim().toLowerCase();
  const role = (($('adminRoleFilter') && $('adminRoleFilter').value) || 'all');
  const verify = (($('adminVerifyFilter') && $('adminVerifyFilter').value) || 'all');

  let rows = Array.isArray(adminUsersCache) ? adminUsersCache.slice() : [];

  rows = rows.filter((row) => {
    const email = String(row.email || '').toLowerCase();
    const name = String(row.display_name || '').toLowerCase();

    if (q && !email.includes(q) && !name.includes(q)) return false;

    const isAdm = adminRoleIds.has(row.user_id);

    if (role === 'admin' && !isAdm) return false;
    if (role === 'user' && isAdm) return false;

    const confirmed = row.email_confirmed === true || row.email_confirmed_at;

    if (verify === 'yes' && !confirmed) return false;
    if (verify === 'no' && confirmed) return false;

    return true;
  });

  if (count) count.textContent = rows.length + '명';

  if (!rows.length) {
    list.innerHTML = '<p class="small muted">조건에 맞는 가입자가 없습니다.</p>';
    return;
  }

  list.innerHTML =
    '<div class="admin-table-wrap"><table class="admin-table"><thead><tr>' +
    '<th>이메일</th><th>권한</th><th>가입일</th><th>최근 로그인</th><th>최근 활동</th><th>30일 활동</th>' +
    '</tr></thead><tbody>' +
    rows.map((row) => {
      const isAdm = adminRoleIds.has(row.user_id);

      return '<tr>' +
        '<td>' + escapeHtml(row.email || row.display_name || row.user_id || '—') + '</td>' +
        '<td>' + (isAdm ? '관리자' : '일반') + '</td>' +
        '<td>' + escapeHtml(formatDate(row.created_at)) + '</td>' +
        '<td>' + escapeHtml(formatDate(row.last_sign_in_at)) + '</td>' +
        '<td>' + escapeHtml(formatDate(row.last_activity_at)) + '</td>' +
        '<td>' + Number(row.events_30d || 0).toLocaleString('ko-KR') + '</td>' +
        '</tr>';
    }).join('') +
    '</tbody></table></div>';
}

async function renderAdminErrors() {
  const list = $('adminErrorList');
  const count = $('adminErrorCount');

  if (!list || !count) return;

  list.innerHTML = '<p class="small muted">오류 기록을 불러오는 중…</p>';

  try {
    const { data, error } = await cloudState.client
      .from('client_error_events')
      .select('id, operation, error_code, created_at')
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) throw error;

    const rows = Array.isArray(data) ? data : [];

    count.textContent = rows.length + '건';

    list.innerHTML = rows.length
      ? '<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>발생 시각</th><th>오류 종류</th><th>오류 코드</th></tr></thead><tbody>' +
        rows.map((row) =>
          '<tr><td>' + escapeHtml(formatDate(row.created_at)) +
          '</td><td>' + escapeHtml(row.operation || '') +
          '</td><td>' + escapeHtml(row.error_code || '-') +
          '</td></tr>'
        ).join('') +
        '</tbody></table></div>'
      : '<p class="small muted">저장된 오류 기록이 없습니다.</p>';

  } catch (error) {
    console.error('오류 기록 조회 오류:', error);
    count.textContent = '조회 실패';
    list.innerHTML = '<p class="small error">오류 기록을 불러오지 못했습니다. 테이블과 관리자 권한을 확인해 주세요.</p>';
  }
}

async function renderAdmin(force) {
  if (!cloudState.isAdmin || !cloudState.client) {
    if (typeof window.toast === 'function') window.toast('관리자 화면 권한이 필요합니다.');
    if (typeof window.view === 'function') window.view('home');
    return;
  }

  const list = $('adminUserList');

  if (list) {
    list.innerHTML = '<p class="small muted">사용 현황을 불러오는 중…</p>';
  }

  try {
    const [summaryResult, usersResult, rolesResult] = await Promise.all([
      cloudState.client.rpc('admin_dashboard_summary'),
      cloudState.client.rpc('admin_user_overview', { p_limit: 100 }),
      cloudState.client.from('user_roles').select('user_id').eq('role', 'admin')
    ]);

    if (summaryResult.error) throw summaryResult.error;
    if (usersResult.error) throw usersResult.error;

    const summary = summaryResult.data || {};

    const metrics = {
      adminTotalUsers: summary.total_users,
      adminActiveToday: summary.active_today,
      adminActive7d: summary.active_7d,
      adminActive30d: summary.active_30d
    };

    Object.entries(metrics).forEach(([id, value]) => {
      if ($(id)) $(id).textContent = Number(value || 0).toLocaleString('ko-KR');
    });

    adminUsersCache = Array.isArray(usersResult.data) ? usersResult.data : [];

    adminRoleIds = new Set(
      (!rolesResult.error && Array.isArray(rolesResult.data))
        ? rolesResult.data.map((r) => r.user_id)
        : []
    );

    bindAdminFilters();
    renderAdminUserList();
    await renderAdminErrors();

    if (force) {
      cloudState.syncMessage = '관리자 통계를 새로고침했습니다.';
      updateAccountUI();
    }
  } catch (error) {
    console.error('관리자 통계 조회 오류:', error);
    await recordClientError('admin_dashboard', error);

    const detail = (error && (error.message || error.details || error.hint || error.code)) || '';

    if (list) {
      list.innerHTML =
        '<p class="small error">관리자 통계를 불러오지 못했습니다.</p>' +
        (detail ? '<p class="small muted">오류: ' + escapeHtml(String(detail)) + '</p>' : '') +
        '<p class="small muted">Supabase SQL Editor에서 supabase-schema.sql을 다시 실행하고, user_roles에 관리자 권한이 있는지 확인해 주세요.</p>';
    }
  }
}
