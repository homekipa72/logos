/* app.js — 화면 전환·홈·통계·초기화 (plans/reader/notes 등과 협력) */
'use strict';
try{ if(typeof normalizeNotes==='function') normalizeNotes(); }catch(e){}
try{ if($('today')) $('today').textContent=new Date().toLocaleDateString('ko-KR',{year:'numeric',month:'long',day:'numeric',weekday:'long'}); }catch(e){}
try{
  if($('days')&&typeof days!=='undefined') $('days').value=days;
  if($('start')&&typeof start!=='undefined') $('start').value=start;
  if($('ndate')) $('ndate').value=new Date().toISOString().slice(0,10);
}catch(e){}
try{ refreshReadBookSelect(); }catch(e){ $('verseBook').innerHTML=books.map((b,n)=>'<option value="'+n+'">'+b[0]+'</option>').join(''); }
function appDialog({title, message, confirmLabel, cancelLabel, danger}){
  return new Promise(resolve=>{
    const m=$('appDialog'); if(!m){ resolve(window.confirm(message)); return; }
    $('appDialogTitle').textContent=title||'알림';
    $('appDialogMessage').textContent=message||'';
    const ok=$('appDialogOk'), cancel=$('appDialogCancel');
    ok.textContent=confirmLabel||'확인';
    if(cancelLabel){ cancel.classList.remove('hidden'); cancel.textContent=cancelLabel; }
    else cancel.classList.add('hidden');
    m.classList.remove('hidden');
    const done=(v)=>{ m.classList.add('hidden'); ok.onclick=null; cancel.onclick=null; resolve(v); };
    ok.onclick=()=>done(true);
    cancel.onclick=()=>done(false);
    m.onclick=(e)=>{ if(e.target===m && cancelLabel) done(false); };
  });
}
function appAlert(message, title){ return appDialog({title:title||'알림', message, confirmLabel:'확인'}); }
function appConfirm(message, title){ return appDialog({title:title||'확인', message, confirmLabel:'확인', cancelLabel:'취소'}); }

const ONBOARD_HIDE_KEY='onboardHideUntil_v1';
const LEGACY_ONBOARD_DONE_KEY='logos.guide.welcomeDismissed.v1';
let onboardHideTimer=null;
function nextMidnightTimestamp(){
  const d=new Date();
  d.setHours(24,0,0,0);
  return d.getTime();
}
function scheduleOnboardShow(delay){
  if(onboardHideTimer) clearTimeout(onboardHideTimer);
  onboardHideTimer=setTimeout(function(){
    onboardHideTimer=null;
    store.removeItem(ONBOARD_HIDE_KEY);
    maybeShowOnboard();
  },Math.max(0,delay));
}
function maybeShowOnboard(){
  const m=$('onboardModal'); if(!m) return;
  const hideUntil=Number(store.getItem(ONBOARD_HIDE_KEY)||0);
  const remaining=hideUntil-Date.now();
  if(remaining>0){ scheduleOnboardShow(remaining); return; }
  if(onboardHideTimer){ clearTimeout(onboardHideTimer); onboardHideTimer=null; }
  if(hideUntil) store.removeItem(ONBOARD_HIDE_KEY);
  // 이전 버전의 영구 닫기 플래그는 사용하지 않습니다. 접속할 때마다 안내를 다시 표시합니다.
  store.removeItem(LEGACY_ONBOARD_DONE_KEY);
  store.removeItem('onboardDone_v1');
  openOnboardModal();
}
// 환영 안내 대화상자: 열릴 때 첫 버튼으로 포커스 이동, Tab 순환, ESC 닫기.
// 닫힌 뒤 원래 요소로 포커스 복귀. '오늘 하루 창 닫기'만 자정까지 숨김을 저장합니다.
let onboardReturnFocus=null, onboardKeyHandler=null;
function onboardFocusable(m){
  return Array.prototype.filter.call(
    m.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled])'),
    function(el){ return el.getClientRects().length>0; });
}
function openOnboardModal(){
  const m=$('onboardModal'); if(!m) return;
  if(!m.classList.contains('hidden')) return;
  const active=document.activeElement;
  onboardReturnFocus=(active&&active!==document.body)?active:null;
  m.classList.remove('hidden');
  onboardKeyHandler=function(event){
    if(event.key==='Escape'){ event.preventDefault(); closeOnboardModal(true); return; }
    if(event.key!=='Tab') return;
    const items=onboardFocusable(m); if(!items.length) return;
    const first=items[0], last=items[items.length-1], inside=m.contains(document.activeElement);
    if(event.shiftKey&&(!inside||document.activeElement===first)){ event.preventDefault(); last.focus(); }
    else if(!event.shiftKey&&(!inside||document.activeElement===last)){ event.preventDefault(); first.focus(); }
  };
  document.addEventListener('keydown',onboardKeyHandler);
  const items=onboardFocusable(m); if(items.length) items[0].focus();
}
function closeOnboardModal(restoreFocus){
  const m=$('onboardModal'); if(m) m.classList.add('hidden');
  if(onboardKeyHandler){ document.removeEventListener('keydown',onboardKeyHandler); onboardKeyHandler=null; }
  const back=onboardReturnFocus; onboardReturnFocus=null;
  if(restoreFocus&&back&&document.contains(back)&&typeof back.focus==='function') back.focus();
}
function finishOnboard(target){
  const leaving=!!target&&target!=='home';
  closeOnboardModal(!leaving);
  if(leaving) view(target);
}
function dismissOnboardToday(){
  const until=nextMidnightTimestamp();
  store.setItem(ONBOARD_HIDE_KEY,String(until));
  closeOnboardModal(true);
  scheduleOnboardShow(until-Date.now());
}
function hideOnboardForDay(){ dismissOnboardToday(); }

/** data-pct / data-bg / data-color / data-border / data-style-* → element.style (CSP style attr 회피) */
function applyDataStyles(root){
  if(!root||!root.querySelectorAll) return;
  root.querySelectorAll('[data-pct]').forEach(function(el){
    const v=el.getAttribute('data-pct');
    if(v!=null&&v!=='') el.style.width=String(v).indexOf('%')>=0?v:(v+'%');
  });
  root.querySelectorAll('[data-bg]').forEach(function(el){
    el.style.background=el.getAttribute('data-bg')||'';
  });
  root.querySelectorAll('[data-color]').forEach(function(el){
    const v=el.getAttribute('data-color'); if(v) el.style.color=v;
  });
  root.querySelectorAll('[data-border]').forEach(function(el){
    const v=el.getAttribute('data-border'); if(v) el.style.border=v;
  });
  root.querySelectorAll('[data-border-color]').forEach(function(el){
    const v=el.getAttribute('data-border-color'); if(v) el.style.borderColor=v;
  });
  root.querySelectorAll('[data-border-left]').forEach(function(el){
    el.style.borderLeft=el.getAttribute('data-border-left')||'';
  });
}

/** 화면 전환 후 문서 제목을 갱신하고, 스크린리더·키보드 사용자가 새 화면을 알 수 있게 해당 화면의 h1로 초점을 옮깁니다. */
function announceView(id){
  try{
    const sec=$(id), h=sec&&sec.querySelector?sec.querySelector('h1'):null;
    document.title=(h&&h.textContent?h.textContent.trim()+' · ':'')+'Logos';
    const target=h||$('main');
    if(!target||typeof target.focus!=='function') return;
    if(typeof target.hasAttribute==='function'&&!target.hasAttribute('tabindex')) target.setAttribute('tabindex','-1');
    try{ target.focus({preventScroll:true}); }catch(e){ target.focus(); }
  }catch(e){}
}
function view(id,planId){
  if(id==='admin'&&!(window.cloudAccount&&window.cloudAccount.isAdmin)){ try{toast('관리자 화면 권한이 필요합니다.')}catch(e){} id='home'; }
  if(id==='certAdmin'&&!(window.cloudAccount&&window.cloudAccount.isAdmin)){ try{toast('관리자 화면 권한이 필요합니다.')}catch(e){} id='home'; }
  if(id==='verseShelf') id='notes';
  if(id!=='read'&&noteVerseTarget==='today') noteVerseTarget='';
  if(id==='read') activeReadPlanId=planId||'';
  document.querySelectorAll('main section').forEach(s=>s.classList.add('hidden'));
  $(id).classList.remove('hidden');
  document.querySelectorAll('.nav button, .bottom-nav button').forEach(b=>{
    const on=b.dataset.v===id;
    b.classList.toggle('active',on);
    if(on) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current');
  });
  document.body.classList.toggle('read-mode', id==='read');
  if(id==='home')dashboard();
  if(id==='missa'&&!missaLoaded)loadMissa();
  if(id==='plan'){onAutoModeChange();if($('autoEnd')&&!$('autoEnd').value){const d=new Date();d.setDate(d.getDate()+364);$('autoEnd').value=d.toISOString().slice(0,10)}renderRangePreview();renderSavedPlans();renderCompletedPlans();syncPeriodFromAuto();preview();}
  if(id==='notes'){renderNotes();try{renderVerseMeditations();}catch(e){}try{renderVerseShelf();}catch(e){}}
  if(id==='stats')stats();
  if(id==='admin'&&window.cloudAccount)window.cloudAccount.renderAdmin(false);
  if(id==='certAdmin'&&window.renderCertAdmin)window.renderCertAdmin();
  if(id==='badges'){checkBadgeAwards();renderBadges();}
  if(id==='settings'){ try{ applyTextStyle(); }catch(e){} if(window.syncSettingsIdentity) window.syncSettingsIdentity(); }
  if(id==='guide'&&window.renderGuide) window.renderGuide();
  if(id==='read'){refreshReadBookSelect(true);refreshReadChapterSelect(selectedChapter);loadChapter(false);renderReadPlanPreview();updateMarkButtons();}
  announceView(id);
  window.scrollTo(0,0);
}
/* 하단 네비: data-v 기반 (인라인 onclick 제거됨) */
document.querySelectorAll('.nav button[data-v], .bottom-nav button[data-v]').forEach(function(b){
  b.addEventListener('click', function(){ view(b.dataset.v); });
});

/* data-action 이벤트 위임 — 인라인 onclick 점진적 제거용
 * 사용법: <button data-action="view" data-arg="home"> 또는 data-action="markChapter"
 * 동적 HTML에도 data-action을 쓰면 추가 바인딩 없이 동작합니다.
 */
(function setupDataActionDelegation(){
  const ACTIONS = {
    view: function(el){ view(el.dataset.arg || el.dataset.v || 'home'); },
    openGuideTopic: function(el){ if(window.openGuideTopic) window.openGuideTopic(el.dataset.arg); },
    openGuideHome: function(){ if(window.openGuideHome) window.openGuideHome(); },
    openGuideDestination: function(el){ if(window.openGuideDestination) window.openGuideDestination(el.dataset.arg); },
    scrollGuideTopics: function(){ if(window.scrollGuideTopics) window.scrollGuideTopics(); },
    reopenGuideWelcome: function(){ if(window.reopenGuideWelcome) window.reopenGuideWelcome(); },
    installApp: function(){ if(window.promptPwaInstall) window.promptPwaInstall(); },
    showInstallHelp: function(){ if(window.togglePwaInstallHelp) window.togglePwaInstallHelp(); },
    markChapter: function(){ markChapter(); },
    moveChapter: function(el){ moveChapter(Number(el.dataset.arg || 0)); },
    exitReading: function(el){ exitReading(el.dataset.arg || 'home'); },
    loadMissa: function(el){ loadMissa(el.dataset.arg || undefined); },
    moveMissaDate: function(el){ moveMissaDate(Number(el.dataset.arg || 0)); },
    toggleFocusMode: function(el){
      if(el.dataset.arg === 'false') toggleFocusMode(false);
      else toggleFocusMode();
    },
    toggleSelectMode: function(){ toggleSelectMode(); },
    closeCard: function(){ closeCard(); },
    closeVerseNote: function(){ closeVerseNote(); },
    saveVerseNote: function(){ saveVerseNote(); },
    closeBadgeModal: function(){ closeBadgeModal(); },
    openBadgeDetail: function(el){
      const id = (el && (el.getAttribute('data-arg') || el.getAttribute('data-badge') || el.dataset.arg || el.dataset.badge)) || '';
      const fn = (typeof window.openBadgeDetail==='function' && window.openBadgeDetail) || (typeof openBadgeDetail==='function' ? openBadgeDetail : null);
      if(fn && id) fn(id);
      else console.warn('openBadgeDetail unavailable', id);
    },
    shareBadge: function(){ shareBadge(); },
    openAccount: function(){ if(window.cloudAccount) cloudAccount.openAccount(); },
    closeAccount: function(){ if(window.cloudAccount) cloudAccount.closeAccount(); },
    finishOnboard: function(el){ finishOnboard(el.dataset.arg || 'home'); },
    dismissOnboardToday: function(){ dismissOnboardToday(); },
    hideOnboardForDay: function(){ hideOnboardForDay(); },
    saveCard: function(){ saveCard(); },
    editSavedPlan: function(el){ editSavedPlan(el.dataset.planId || el.dataset.arg); },
    deleteSavedPlan: function(el){ deleteSavedPlan(Number(el.dataset.arg)); },
    selectAllVerses: function(){ selectAllVerses(); },
    nudgeFont: function(el){ nudgeFont(Number(el.dataset.arg || 0)); },
    prefetchBook: function(){ prefetchBook(); },
    jumpToFirstUnread: function(){ jumpToFirstUnread(); },
    loadChapter: function(){ loadChapter(true); },
    selectAllCustomBooks: function(el){
      const a = el.dataset.arg;
      if(a === 'true') selectAllCustomBooks(true);
      else if(a === 'false') selectAllCustomBooks(false);
      else selectAllCustomBooks(a);
    },
    toggleSundaySkip: function(){ toggleSundaySkip(); },
    setNoteFilter: function(el){ setNoteFilter(el.dataset.arg || 'all'); },
    setBadgeTab: function(el){ setBadgeTab(el.dataset.arg || 'range'); },
    setBadgeEra: function(el){ setBadgeEra(el.dataset.arg || 'all'); },
    // 증표함·인증서함 검색은 삭제됐다 (2026-12-04 직전 패키지의 되돌림). renderCertificateVault는 그대로 둔다.
    renderCertificateVault: function(){ renderCertificateVault(); },
    doCopyVerses: function(){ doCopyVerses(); },
    openSelectedVerseCard: function(){ openSelectedVerseCard(); },
    openSelectedVerseNote: function(){ openSelectedVerseNote(); },
    clearSelectMode: function(){ clearSelectMode(); },
    renderPlanCardPreview: function(){ renderPlanCardPreview(); },
    onPlanTypeChange: function(){ onPlanTypeChange(); },
    syncPeriodFromAuto: function(){ syncPeriodFromAuto(); },
    preview: function(){ preview(); },
    syncAndPreview: function(){ syncPeriodFromAuto(); preview(); },
    onAutoModeChange: function(){ onAutoModeChange(); },
    autoPlanPreset: function(el){ autoPlanPreset(el.dataset.arg); },
    savePlan: function(){ savePlan(); },
    cancelPlanEdit: function(){ cancelPlanEdit(); },
    exportPlanIcs: function(){ exportPlanIcs(); },
    chooseVerseForNote: function(){ chooseVerseForNote(); },
    saveNote: function(){ saveNote(); },
    renderNotes: function(){ renderNotes(); },
    setThemePref: function(el){ setThemePref(el.value || el.dataset.arg); },
    toggleNotes: function(){ toggleNotes(); },
    exportData: function(){ exportData(); },
    copySyncCode: function(){ copySyncCode(); },
    applySyncCode: function(){ applySyncCode(); },
    downloadRecovery: function(){
      if(downloadRecoverySnapshot()){
        if($('syncStatus')) $('syncStatus').textContent='복구 백업 파일을 다운로드했습니다.';
      }else{
        if($('syncStatus')) $('syncStatus').textContent='보관된 복구 백업이 없습니다.';
      }
    },
    applyTextStyle: function(){ applyTextStyle(); },
    // cloud account
    signInWithPassword: function(){ if(window.cloudAccount) cloudAccount.signInWithPassword(); },
    signInWithKakao: function(){ if(window.cloudAccount) cloudAccount.signInWithKakao(); },
    sendMagicLink: function(){ if(window.cloudAccount) cloudAccount.sendMagicLink(); },
    sendPasswordReset: function(){ if(window.cloudAccount) cloudAccount.sendPasswordReset(); },
    syncNow: function(){ if(window.cloudAccount) cloudAccount.syncNow(); },
    signOut: function(){ if(window.cloudAccount) cloudAccount.signOut(); },
    deleteAccount: function(){ if(window.cloudAccount) cloudAccount.deleteAccount(); },
    saveAccountPassword: function(){ if(window.cloudAccount) cloudAccount.saveAccountPassword(); },
    renderAdmin: function(){ if(window.cloudAccount) cloudAccount.renderAdmin(true); },
    closeAccountAndAdmin: function(){ if(window.cloudAccount) cloudAccount.closeAccount(); view('admin'); },
    viewAndCloseBadge: function(){ view('badges'); closeBadgeModal(); },
    issueCertificateFromBadge: function(){ issueCertificateFromBadge(); },
    issueCertificateFromRead: function(el){ issueCertificateFromRead(el.dataset.arg || ''); },
    updateVaultCertificateIdentity: function(){ updateVaultCertificateIdentity(); },
    setCertificateFilter: function(el){ setCertificateFilter(el.dataset.arg || 'all'); },
    setCertEra: function(el){ setCertEra(el.dataset.arg || 'all'); },
    updateBadgeCertificateIdentity: function(){ updateBadgeCertificateIdentity(); },
    setRecognitionTab: function(el){ setRecognitionTab(el.dataset.arg || 'badges'); },
    openCertificateRecord: function(el){ openCertificateRecord(el.dataset.arg || ''); },
    openLatestCertificate: function(el){ openLatestCertificate(el.dataset.arg || ''); },
    viewBadgeFromCertificate: function(){ viewBadgeFromCertificate(); },
    requestDeleteCertificateRecord: function(){ requestDeleteCertificateRecord(); },
    confirmDeleteCertificateRecord: function(){ confirmDeleteCertificateRecord(); },
    cancelDeleteCertificateRecord: function(){ cancelDeleteCertificateRecord(); },
    requestRestartPilgrimage: function(){ requestRestartPilgrimage(); },
    confirmRestartPilgrimage: function(){ confirmRestartPilgrimage(); },
    cancelRestartPilgrimage: function(){ cancelRestartPilgrimage(); },
    // 인증번호 관리 (로컬 관리자)
    openCertAdmin: function(){ openCertAdmin(); },
    showCertAdminDetail: function(el){ showCertAdminDetail(el.dataset.arg || ''); },
    requestCertAdminInvalidate: function(){ requestCertAdminInvalidate(); },
    requestCertAdminReissue: function(){ requestCertAdminReissue(); },
    cancelCertAdminConfirm: function(){ cancelCertAdminConfirm(); },
    closeCertAdminDetail: function(){ closeCertAdminDetail(); },
    confirmCertAdminInvalidate: function(){ confirmCertAdminInvalidate(); },
    confirmCertAdminReissue: function(){ confirmCertAdminReissue(); },
    setCertAdminSearch: function(el){ setCertAdminSearch(el.value || ''); },
    setCertAdminStatusFilter: function(el){ setCertAdminStatusFilter(el.value || 'all'); },
    setCertAdminCategoryFilter: function(el){ setCertAdminCategoryFilter(el.value || 'all'); },
    viewCertificateVault: function(el){ view('badges'); const arg=(el&&el.dataset&&el.dataset.arg)||'certificates'; const era=(el&&el.dataset&&el.dataset.era)||null; if(era) setCertEra(era); else if(arg==='book'||arg==='certificates-book') setCertEra('all'); setRecognitionTab('certificates'); try{closeBadgeModal()}catch(e){} },
    // dynamic plan/read
    openPlanReading: function(el){ openPlanReading(el.dataset.planId || el.dataset.arg, el.dataset.mode || 'today'); },
    openReading: function(el){
      const bi = Number(el.dataset.book);
      const ch = Number(el.dataset.chapter);
      const pid = el.dataset.planId;
      if(pid) openReading(bi, ch, pid);
      else openReading(bi, ch);
    },
    openChapterDetail: function(el){ openChapterDetail(Number(el.dataset.chapter || el.dataset.arg)); },
    readBacklog: function(el){ readBacklog(el.dataset.planId || el.dataset.arg); },
    setCatchUp: function(el){ setCatchUp(el.dataset.planId || el.dataset.arg, el.dataset.mode || 'follow'); },
    skipBacklog: function(el){ skipBacklog(el.dataset.planId || el.dataset.arg); },
    unskipPlan: function(el){ unskipPlan(el.dataset.planId || el.dataset.arg); },
    rebalanceRemainingPlan: function(el){ rebalanceRemainingPlan(el.dataset.planId || el.dataset.arg); },
    deleteCompletedPlan: function(el){ deleteCompletedPlan(el.dataset.planId || el.dataset.arg); },
    openCard: function(el){
      const t = el.dataset.cardType || 'progress';
      if(t === 'note') openCard({type:'note', id: el.dataset.arg});
      else if(t === 'progress') openCard({type:'progress', planId: el.dataset.planId || el.dataset.arg});
      else openCard({type: t, id: el.dataset.arg, planId: el.dataset.planId});
    },
    startEditNote: function(el){ startEditNote(el.dataset.arg); },
    deleteNote: function(el){ deleteNote(el.dataset.arg); },
    saveEditNote: function(el){ saveEditNote(el.dataset.arg); },
    cancelEditNote: function(){ cancelEditNote(); },
    deleteShelfRecord: function(el){ deleteShelfRecord(el.dataset.arg); },
    saveSelectedShelf: function(el){ saveSelectedShelf(el.dataset.arg); },
    setCardTheme: function(el){ setCardTheme(el.dataset.arg); },
    selectBookChapter: function(el){
      selectBook(Number(el.dataset.book));
      selectChapter(Number(el.dataset.chapter));
      renderReadPlanPreview();
    }
  };
  document.addEventListener('click', function(e){
    // backdrop close (modal dim area)
    const backdrop = e.target.closest('[data-backdrop-close]');
    if(backdrop && e.target === backdrop){
      const name = backdrop.getAttribute('data-backdrop-close');
      const fn = ACTIONS[name];
      if(typeof fn === 'function'){ try{ fn(backdrop); }catch(err){ console.warn('backdrop', name, err); } }
      return;
    }
    const el = e.target.closest('[data-action]');
    if(!el) return;
    const name = el.getAttribute('data-action');
    const fn = ACTIONS[name];
    if(typeof fn === 'function'){
      e.preventDefault();
      try{ fn(el); }catch(err){ console.warn('data-action', name, err); }
    }
  });

  document.addEventListener('change', function(e){
    const el = e.target;
    if(!el || !el.getAttribute) return;
    const name = el.getAttribute('data-change');
    if(!name) return;
    try{
      if(name === 'loadMissa') loadMissa(el.value);
      else if(name === 'selectBook') selectBook(+el.value);
      else if(name === 'selectChapter') selectChapter(+el.value);
      else if(name === 'onPlanTypeChange') onPlanTypeChange();
      else if(name === 'onAutoModeChange') onAutoModeChange();
      else if(name === 'setThemePref') setThemePref(el.value);
      else if(name === 'syncPeriodFromAuto') syncPeriodFromAuto();
      else if(name === 'syncAndPreview'){ syncPeriodFromAuto(); preview(); }
      else if(name === 'applyTextStyle') applyTextStyle();
      else if(name === 'preview') preview();
      else if(name === 'importData') importData(e);
      else if(name === 'renderNotes') renderNotes();
      else if(name === 'renderVerseShelf') renderVerseShelf();
      else if(name === 'toggleNotes') toggleNotes();
      else if(name === 'weeklyPlan'){ store.weeklyPlanId=el.value; renderWeeklySummary(); }
      else if(name === 'toggleCustomPeriod') toggleCustomPeriod(el.dataset.arg, el.checked);
      else if(name === 'toggleCustomBook') toggleCustomBook(Number(el.dataset.arg), el.checked);
      else if(ACTIONS[name]) ACTIONS[name](el);
    }catch(err){ console.warn('data-change', name, err); }
  });

  document.addEventListener('input', function(e){
    const el = e.target;
    if(!el || !el.getAttribute) return;
    const name = el.getAttribute('data-input');
    if(!name) return;
    try{
      if(name === 'updateVerseNoteCount') updateVerseNoteCount();
      else if(name === 'renderPlanCardPreview') renderPlanCardPreview();
      else if(name === 'renderNotes') renderNotes();
      else if(name === 'renderVerseShelf') renderVerseShelf();
      else if(ACTIONS[name]) ACTIONS[name](el);
    }catch(err){ console.warn('data-input', name, err); }
  });
})();

initSettingsControls();


/* read-scroll-pos */

function addVerseShelf(type,nums,text=''){const now=new Date().toISOString(),ref=verseRefLabel(selectedBook,selectedChapter,nums);const existing=verseShelf.find(x=>x.type===type&&x.book===books[selectedBook][3]&&x.chapter===selectedChapter&&JSON.stringify(x.verses)===JSON.stringify(nums));if(existing){existing.updatedAt=now;if(text)existing.text=text}else verseShelf.unshift({id:'v'+Date.now()+Math.random().toString(36).slice(2,7),type,book:books[selectedBook][3],bookIndex:selectedBook,chapter:selectedChapter,verses:[...nums],reference:ref,text,createdAt:now,updatedAt:now});persistVerseShelf();renderVerseShelf();toast(type==='bookmark'?'책갈피를 저장했습니다.':type==='highlight'?'밑줄을 저장했습니다.':'메모를 저장했습니다.')}
function saveSelectedShelf(type){const nums=[...selectSel].sort((a,b)=>a-b);if(!nums.length){toast('먼저 절을 선택해 주세요.');return}let text='';if(type==='note'){text=prompt('이 구절에 남길 메모를 입력하세요.')||'';if(!text)return}addVerseShelf(type,nums,text);clearSelectMode()}
function renderVerseShelf(){const host=$('verseShelfList');if(!host)return;const q=($('verseShelfSearch')?.value||'').trim().toLowerCase(),type=$('verseShelfFilter')?.value||'all';const rows=verseShelf.filter(x=>(type==='all'||x.type===type)&&(!q||[x.reference,x.text,x.book].join(' ').toLowerCase().includes(q)));if($('verseShelfCount'))$('verseShelfCount').textContent='('+verseShelf.length+')';host.innerHTML=rows.length?rows.map(x=>'<article class="card"><b>'+safe(x.reference)+'</b><span class="small muted"> · '+({bookmark:'책갈피',highlight:'밑줄',note:'메모'}[x.type]||'기록')+'</span>'+(x.text?'<p class="small pre-wrap-m-6">'+safe(x.text)+'</p>':'')+'<div class="row"><button type="button" class="alt" data-action="openReading" data-book="'+Number(x.bookIndex)+'" data-chapter="'+Number(x.chapter)+'">본문 열기</button><button type="button" class="alt" data-action="deleteShelfRecord" data-arg="'+safe(x.id)+'">삭제</button></div></article>').join(''):'<p class="small muted">'+(verseShelf.length?'조건에 맞는 보관 기록이 없습니다.':'아직 저장한 구절이 없습니다. 성경 읽기에서 구절을 선택해 책갈피·밑줄·메모를 남겨 보세요.')+'</p>'}
function deleteShelfRecord(id){verseShelf=verseShelf.filter(x=>x.id!==id);persistVerseShelf();renderVerseShelf()}
function clearSelectMode(){selectSel.clear();selectMode=false;if($('selectBar'))$('selectBar').classList.add('hidden');if($('selectHint'))$('selectHint').classList.add('hidden');document.body.classList.remove('verse-select-mode');if($('selectModeBtn'))$('selectModeBtn').classList.remove('on');renderChapter()}
function toggleSelectMode(force){
  selectMode=typeof force==='boolean'?force:!selectMode;selectSel.clear();
  copySel.clear();
  document.body.classList.toggle('verse-select-mode',selectMode);
  $('selectModeBtn')?.classList.toggle('on',selectMode);
  $('selectBar')?.classList.toggle('hidden',!selectMode);
  $('selectHint')?.classList.toggle('hidden',!selectMode);
  updateSelectBar();renderChapter();
}
function toggleSelectVerse(n){if(selectSel.has(n))selectSel.delete(n);else selectSel.add(n);updateSelectBar();renderChapter()}
function updateSelectBar(){if($('selectCount'))$('selectCount').textContent=selectSel.size+'절 선택';}
function toggleVerse(v){const key=verseKey(selectedBook,selectedChapter);if(activeReadPlanId)togglePlanVerse(activeReadPlanId,key,v);else{const arr=verseRead[key]||[];verseRead[key]=arr.includes(v)?arr.filter(x=>x!==v):[...arr,v].sort((a,b)=>a-b);if(currentVerses.length&&verseRead[key].length===currentVerses.length)chapterRead[key]=true;else if(verseRead[key].length<currentVerses.length)chapterRead[key]=false;saveVerseData()}renderChapter()}

let verseNoteTrigger=null, verseNotePreviousOverflow='', verseNoteText='';
function openVerseNote(verseNo,trigger){
  const nums=Array.isArray(verseNo)?verseNo:[verseNo];
  const verses=currentVerses.filter(item=>nums.includes(item.n));
  if(!verses.length){toast('먼저 성경 본문을 불러와 주세요.');return}
  const modal=$('verseNoteModal'),input=$('verseNoteInput');
  verseNoteTrigger=trigger||null;
  $('verseNoteRef').textContent=verseRefLabel(selectedBook,selectedChapter,verses.map(v=>v.n));
  $('verseNoteText').textContent=verses.map(v=>v.n+'. '+stripFootnotes(v.text)).join('\n');
  input.value='';updateVerseNoteCount();
  verseNotePreviousOverflow=document.body.style.overflow;
  document.body.style.overflow='hidden';
  modal.classList.remove('hidden');modal.setAttribute('aria-hidden','false');
  modal._keyHandler=event=>{if(event.key==='Escape'){event.preventDefault();closeVerseNote()}else if(event.key==='Enter'&&(event.ctrlKey||event.metaKey)){event.preventDefault();saveVerseNote()}};
  document.addEventListener('keydown',modal._keyHandler);input.focus();
}
function openSelectedVerseNote(){const nums=[...selectSel].sort((a,b)=>a-b);if(!nums.length){toast('구절을 먼저 선택해 주세요.');return}if(noteVerseTarget==='today'){const chosen=currentVerses.filter(v=>nums.includes(v.n));const ref=verseRefLabel(selectedBook,selectedChapter,nums);const body=chosen.map(v=>v.n+'. '+stripFootnotes(v.text)).join('\n');$('verse').value=ref;noteVerseText=body;if($('noteVersePreview'))$('noteVersePreview').textContent=ref+'\n'+body;noteVerseTarget='';clearSelectMode();view('notes');toast('오늘의 묵상에 성경 구절과 본문을 연결했습니다.');return}noteVerseTarget='verse';openVerseNote(nums);}
function openSelectedVerseCard(){const nums=[...selectSel].sort((a,b)=>a-b);if(!nums.length){toast('구절을 먼저 선택해 주세요.');return}copySel.clear();nums.forEach(n=>copySel.add(n));openCard({type:'verse'});}
function chooseVerseForNote(){noteVerseTarget='today';view('read');}
let noteVerseTarget='', noteVerseText='';
function chooseVerseForVerseMeditation(){noteVerseTarget='verse';view('read');}
function updateVerseNoteCount(){
  const input=$('verseNoteInput'),counter=$('verseNoteCount');
  if(input&&counter)counter.textContent=input.value.length+'/200';
}
function closeVerseNote(){
  const modal=$('verseNoteModal');
  if(!modal)return;
  modal.classList.add('hidden');modal.setAttribute('aria-hidden','true');
  document.body.style.overflow=verseNotePreviousOverflow;
  if(modal._keyHandler){document.removeEventListener('keydown',modal._keyHandler);delete modal._keyHandler}
  if(verseNoteTrigger&&document.contains(verseNoteTrigger))verseNoteTrigger.focus();
  verseNoteTrigger=null;
}
function saveVerseNote(){
  const text=$('verseNoteInput').value.trim();
  if(!text){toast('마음에 남은 한 줄을 입력해 주세요.');$('verseNoteInput').focus();return}
  const ref=$('verseNoteRef').textContent;
  const body=($('verseNoteText')&&$('verseNoteText').textContent||'').replace(/^[“"]|[”"]$/g,'').trim();
  addNote({verse:ref, verseText:body, reflection:text, kind:'verse'});
  closeVerseNote();
  if(noteVerseTarget==='today'){ $('verse').value=ref; noteVerseText=body; if($('noteVersePreview'))$('noteVersePreview').textContent=ref+'\n'+body; noteVerseTarget=''; }
  else if(noteVerseTarget==='verse'){ noteVerseTarget=''; }
  clearSelectMode();
  try{ renderVerseMeditations(); renderNotes(); }catch(e){}
  toast('구절 묵상을 저장했습니다.');
}

let focusMode=false;


function startItemsForPlan(p){
  const backlog=backlogForPlan(p).map(it=>({...it,done:false,planName:p.name||'',period:0}));
  const today=todayItemsForPlan(p);
  const mode=p.readOrder||'backlogFirst';
  if(mode==='todayFirst')return [...today,...backlog.filter(b=>!today.some(t=>t.key===b.key))];
  if(mode==='mix'){
    const old=backlog.filter(b=>!today.some(t=>t.key===b.key)),out=[];
    for(let i=0;i<Math.max(old.length,today.length);i++){if(old[i])out.push(old[i]);if(today[i])out.push(today[i]);}
    return out;
  }
  return [...backlog,...today.filter(t=>!backlog.some(b=>b.key===t.key))];
}
function dashboard(){
  const t=$('today');
  if(t) t.textContent=new Date().toLocaleDateString('ko-KR',{year:'numeric',month:'long',day:'numeric',weekday:'long'});
  try{ renderHomeTodayCta(); }catch(e){}
  renderHomePlans();
  // 와이어: 계획 0개면 ②·목록 안내는 숨기고 Primary CTA만
  const has=!!(savedPlans&&savedPlans.length);
  const sc=$('homePlanShortcut'); if(sc) sc.classList.toggle('hidden', !has);
  const hi=$('homeHint'); if(hi) hi.classList.toggle('hidden', !has);
  try{ renderVerseMeditations(); }catch(e){}
  try{renderCompletedPlans()}catch(e){}
}
function resumeLastRead(){
  const p=getActivePlan();
  if(!p){ view('read'); return; }
  openPlanReading(p.id,'last');
}
function renderReadPlanPreview(){
  const meta=$('readPlanMeta');
  const box=$('readPlanPreview');
  if(!box) return;
  // 다시 그릴 때 사용자가 접어 둔 상세 섹션이 강제로 펼쳐지지 않게, 현재 접힘 상태를 먼저 읽어 둔다.
  const wasOpen=(sel,def)=>{ const d=box.querySelector(sel); return d?d.open:def; };
  const todayOpen=wasOpen('.read-today-details',false);
  const backlogOpen=wasOpen('.read-backlog-details',false);
  const booksOpen=wasOpen('.read-books-details',false);
  const p=getActivePlan();
  if(!p){
    if(meta) meta.textContent='말씀의 길이 없습니다. 말씀의 길에서 「말씀의 길 만들기」로 저장해 주세요.';
    box.innerHTML='';
    return;
  }
  const pr=planProgress(p);
  if(meta) meta.innerHTML='<b class="color-navy">'+safe(p.name)+'</b> · '+pr.done+'/'+pr.total+' ('+pr.pct+'%) · '+safe(pr.status);

  let html='';

  // 여유 모드 안내 (일정 미리보기 없음)
  if(p.catchUp==='follow'){
    const left=pr.total-pr.done-pr.skipped;
    html+='<div class="notice mb-10">남은 <b>'+Math.max(0,left)+'</b>개를 남은 기간에 자동으로 나눕니다. 오늘 분량은 하루 동안 고정됩니다.</div>';
  }

  // 오늘 분량 — 밀린 분량과 같은 접기/펼치기 상세
  const today=todayItemsForPlan(p);
  html+='<details class="read-today-details"'+(todayOpen?' open':'')+'>';
  html+='<summary class="read-progress-label">오늘 분량'+(today.length?' · '+today.filter(x=>x.done).length+'/'+today.length:' · 배정 없음')+' · 자세히</summary>';
  html+='<div class="read-today-block mt-8">';
  if(today.length){
    html+='<div class="read-today-list">'+today.map(it=>
      '<button type="button" class="alt'+(it.done?' is-done':'')+' chip-margin" data-action="selectBookChapter" data-book="'+it.book+'" data-chapter="'+it.chapter+'">'+
      safe(it.label)+(it.done?' ✓':'')+'</button>'
    ).join('')+'</div>';
  } else {
    html+='<p class="small muted m-0">오늘 배정된 분량이 없습니다.</p>';
  }
  html+='</div></details>';

  // 밀린 분량 — 클릭(접기/펼치기)으로 상세
  if(pr.backlog && pr.backlog.length){
    html+='<details class="read-backlog-details mt-12"'+(backlogOpen?' open':'')+'>';
    html+='<summary class="read-progress-label">밀린 분량 '+pr.backlog.length+'개 · 자세히</summary>';
    html+='<div class="read-backlog-list mt-8">';
    html+=pr.backlog.map(it=>
      '<button type="button" class="alt chip-margin-gold" data-action="selectBookChapter" data-book="'+it.book+'" data-chapter="'+it.chapter+'">'+
      safe(it.label)+'</button>'
    ).join('');
    html+='</div>';
    html+='<div class="row flex-wrap-gap-6-mt-8">';
    html+='<button type="button" class="btn-compact" data-action="readBacklog" data-plan-id="'+p.id+'">밀린 분량부터 읽기</button>';
    html+='<button type="button" class="alt btn-compact" data-action="setCatchUp" data-plan-id="'+p.id+'" data-mode="follow">남은 기간에 다시 배분</button>';
    html+='<button type="button" class="alt btn-compact" data-action="skipBacklog" data-plan-id="'+p.id+'">건너뛰기</button>';
    html+='</div></details>';
  }

  // 나의 성경 통독 현황 — 책별 진도 + 인증서 발급
  // 완료된 권의 증표가 먼저 수여되게 한다 (그래야 발급 버튼이 바로 동작한다).
  try{ checkBadgeAwards(); }catch(e){}
  const seq=pr.seq||[];
  const byBook=new Map();
  for(const it of seq){
    if(!byBook.has(it.book)) byBook.set(it.book,{done:0,total:0});
    const o=byBook.get(it.book); o.total++;
    if(planChapterDone(p.id,verseKey(it.book,it.chapter))) o.done++;
  }
  if(byBook.size){
    html+='<details class="read-books-details mt-10"'+(booksOpen?' open':'')+'><summary class="read-progress-label">나의 성경 통독 현황</summary>';
    html+='<div class="mt-8">';
    for(const [bi,o] of [...byBook.entries()].sort((a,b)=>a[0]-b[0])){
      const done=o.done>=o.total;
      const bp=o.total?Math.round(o.done/o.total*100):0;
      html+='<div class="read-book-row">'+
        '<div class="row justify-between"><span><b>'+safe(books[bi][0])+'</b>'+(done?' <span class="badge-cert-chip read-cert-done">통독 완료</span>':'')+'</span>'+
        '<span class="muted">'+o.done+'/'+o.total+' · '+bp+'%</span></div>'+
        '<div class="progress"><span data-pct="'+bp+'" class="progress-fill"></span></div>'+
        (typeof readBookCertHtml==='function'?readBookCertHtml('book_'+bi,o.done,o.total):'')+
        '</div>';
    }
    html+='</div></details>';
  }

  box.innerHTML=html;
}

function renderPlanSchedulePreview(){
  const el=$('planSchedulePreview');if(!el)return;
  const seq=planSeq.slice(),total=seq.length,duration=Math.max(1,days||effectiveDays()),begin=new Date((start||$('start').value||new Date().toISOString().slice(0,10))+'T00:00:00');
  if(!total||isNaN(begin.getTime())){el.textContent='범위와 시작일을 선택하면 일정이 여기에 표시됩니다.';return;}
  let date=new Date(begin),readingDay=1,shown=0,guard=0,html='';
  const today=new Date();today.setHours(0,0,0,0);
  while(date<today&&readingDay<duration&&guard++<4000){if(!planSkipSundays||date.getDay()!==0)readingDay++;date.setDate(date.getDate()+1);}
  while(shown<7&&readingDay<=duration&&guard++<5000){
    if(!planSkipSundays||date.getDay()!==0){
      const {a,z}=chapterRangeForDay(readingDay,total,duration);
      const label=z>a?seq.slice(a,Math.min(z,total)).map(it=>chLabel(it.book,it.chapter)).join(' · '):'배정 분량 없음';
      html+='<div class="flex-gap-10-border"><b class="min-w-92">'+date.toLocaleDateString('ko-KR',{month:'numeric',day:'numeric',weekday:'short'})+'</b><span>'+safe(label)+'</span></div>';
      shown++;readingDay++;
    }
    date.setDate(date.getDate()+1);
  }
  el.innerHTML='<div class="muted mb-6">총 '+total+'장 · '+duration+' 읽기일'+(planSkipSundays?' · 주일 제외':'')+'</div>'+(html||'<div class="muted">기간이 끝났거나 미리 볼 날짜가 없습니다.</div>');
}


function saveNote(){
  const refl=$('reflection').value.trim(), res=$('resolution').value.trim();
  if(!refl&&!res){ toast('묵상 내용을 입력해 주세요.'); return; }
  addNote({kind:'note',date:$('ndate').value,verse:$('verse').value.trim(),verseText:noteVerseText||'',reflection:refl,resolution:res});
  noteVerseText=''; if($('noteVersePreview'))$('noteVersePreview').textContent='아직 선택한 성경 구절이 없습니다.';
  $('verse').value=$('reflection').value=$('resolution').value='';
  renderNotes(); toast('묵상을 저장했습니다.');
}
function safe(s){return String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
try{ window.safe = safe; }catch(e){}
// (renderNotes / deleteNote 는 [확장 3]에서 정의)

/* init form values & first paint */
if($('planType'))$('planType').value=planType;
if([90,180,365,730].includes(days)){if($('days'))$('days').value=String(days)}
else if($('days')){$('days').value='customDays';if($('customDays'))$('customDays').value=days;if($('customDaysWrap'))$('customDaysWrap').classList.add('hidden')}
if(planType==='custom'){if($('customPeriods'))$('customPeriods').classList.remove('hidden');renderPeriodChecks()}
if(planType==='customBooks'){if($('customBooksPanel'))$('customBooksPanel').classList.remove('hidden');renderBookChecks()}
selectBook(0);renderSavedPlans();renderRangePreview();dashboard();preview();

document.addEventListener('click',function(e){ const m=$('badgeModal'); if(m&&!m.classList.contains('hidden')&&e.target===m) closeBadgeModal(); });

document.addEventListener('DOMContentLoaded',function(){ try{ maybeShowOnboard(); }catch(e){} });

try{ applyTheme(); }catch(e){}

/* keydown-read-nav */
document.addEventListener('keydown',function(e){
  const read=$('read');
  if(!read||read.classList.contains('hidden')) return;
  if(e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if(e.key==='ArrowLeft'){ e.preventDefault(); moveChapter(-1); }
  else if(e.key==='ArrowRight'){ e.preventDefault(); moveChapter(1); }
  else if(e.key==='c'||e.key==='C'){
    if(!e.metaKey&&!e.ctrlKey){ e.preventDefault(); markChapter(); }
  }
});

/* read-scroll-listener */
(function(){
  let t=null;
  window.addEventListener('scroll', function(){
    const read=$('read');
    if(!read||read.classList.contains('hidden')) return;
    if(t) clearTimeout(t);
    t=setTimeout(function(){ try{ saveReadScrollPos(); }catch(e){} }, 200);
  }, {passive:true});
})();


/* 계정 전환 후 저장소 → 메모리 재로딩 (페이지 새로고침 없이) */

(function(){
  const obs = new MutationObserver(function(muts){
    for(const m of muts){
      if(m.type==='childList' && m.target && m.target.querySelectorAll){
        try{ applyDataStyles(m.target); }catch(e){}
      }
    }
  });
  if(document.body) obs.observe(document.body,{childList:true,subtree:true});
  else document.addEventListener('DOMContentLoaded',function(){ obs.observe(document.body,{childList:true,subtree:true}); });
})();

window.logosRehydrateFromStorage = function(){
  try{
    try{
      savedPlans = JSON.parse(store.savedPlans || '[]');
      if(!Array.isArray(savedPlans)) savedPlans = [];
    }catch(e){ savedPlans = []; }
    try{
      completedPlans = JSON.parse(store.completedPlans_v1 || store.completedPlans || '[]');
      if(!Array.isArray(completedPlans)) completedPlans = [];
    }catch(e){ completedPlans = []; }
    try{
      notes = jget('notes', [], Array.isArray);
    }catch(e){ notes = []; }
    try{
      verseRead = jget('verseRead_v1', {}, isPlainObj);
      chapterRead = jget('chapterRead_v1', {}, isPlainObj);
      verseTotal = jget('verseTotal_v1', {}, isPlainObj);
    }catch(e){}
    try{
      if(typeof planReadingState !== 'undefined'){
        planReadingState = jget('planReadingState_v1', {}, isPlainObj) || {};
      }
    }catch(e){}
    try{
      if(typeof cumulativeReading !== 'undefined'){
        cumulativeReading = jget('cumulativeReading_v1', {}, isPlainObj) || {};
      }
    }catch(e){}
    try{
      if(typeof verseShelf !== 'undefined'){
        verseShelf = jget('verseShelf_v1', [], Array.isArray) || [];
      }
    }catch(e){}
    try{
      activePlanId = store.activePlanId || (savedPlans[0] && savedPlans[0].id) || '';
    }catch(e){}
    try{ if(typeof dashboard === 'function') dashboard(); }catch(e){}
    try{ if(typeof renderHomePlans === 'function') renderHomePlans(); }catch(e){}
    try{ if(typeof renderHomeTodayCta === 'function') renderHomeTodayCta(); }catch(e){}
    try{ if(typeof renderNotes === 'function') renderNotes(); }catch(e){}
    try{ if(typeof renderCompletedPlans === 'function') renderCompletedPlans(); }catch(e){}
    try{ if(typeof renderChapter === 'function' && $('bibleText')) renderChapter(); }catch(e){}
  }catch(err){
    console.warn('logosRehydrateFromStorage', err);
  }
};

/* PWA 앱 설치 */
(function setupPwaInstall(){
  let deferredPrompt = null;
  const btn = () => document.getElementById('pwaInstallBtn');
  const status = () => document.getElementById('pwaInstallStatus');
  const help = () => document.getElementById('pwaInstallHelp');
  function setStatus(msg){ const el=status(); if(el) el.textContent=msg; }
  function isStandalone(){
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
      || window.navigator.standalone === true;
  }
  function refreshUi(){
    const b = btn();
    if(isStandalone()){
      if(b){ b.disabled = true; b.textContent = '이미 설치됨'; }
      setStatus('Logos가 홈 화면/앱으로 실행 중입니다.');
      return;
    }
    if(deferredPrompt){
      if(b){ b.disabled = false; b.textContent = '앱 설치하기'; }
      setStatus('이 기기에서 앱 설치를 지원합니다. 버튼을 눌러 설치할 수 있습니다.');
    } else {
      if(b){ b.disabled = true; b.textContent = '앱 설치하기'; }
      setStatus('자동 설치 프롬프트를 쓸 수 없습니다. 「설치 방법 안내」를 확인해 주세요.');
    }
  }
  window.promptPwaInstall = async function(){
    if(isStandalone()){ setStatus('이미 앱으로 실행 중입니다.'); return; }
    if(!deferredPrompt){
      const h = help(); if(h) h.hidden = false;
      setStatus('이 브라우저에서는 수동 설치가 필요합니다. 안내를 확인해 주세요.');
      return;
    }
    deferredPrompt.prompt();
    try{
      const choice = await deferredPrompt.userChoice;
      if(choice && choice.outcome === 'accepted') setStatus('설치를 수락했습니다. 잠시 후 홈 화면에서 확인할 수 있습니다.');
      else setStatus('설치가 취소되었습니다.');
    }catch(e){ setStatus('설치 요청 중 문제가 발생했습니다.'); }
    deferredPrompt = null;
    refreshUi();
  };
  window.togglePwaInstallHelp = function(){
    const h = help(); if(!h) return;
    h.hidden = !h.hidden;
  };
  window.addEventListener('beforeinstallprompt', function(e){
    e.preventDefault();
    deferredPrompt = e;
    refreshUi();
  });
  window.addEventListener('appinstalled', function(){
    deferredPrompt = null;
    setStatus('앱이 설치되었습니다.');
    refreshUi();
  });
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', refreshUi);
  else refreshUi();
})();
