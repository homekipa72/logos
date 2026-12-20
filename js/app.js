/* app.js — 초기화 조정자: 최상위 초기화·이벤트 위임(ACTIONS)·첫 페인트 (화면 전환은 navigation.js, 기능은 각 모듈) */

'use strict';

try{ if(typeof normalizeNotes==='function') normalizeNotes(); }catch(e){}

try{
  if($('days')&&typeof days!=='undefined') $('days').value=days;
  if($('start')&&typeof start!=='undefined') $('start').value=start;
}catch(e){}

try{ refreshReadBookSelect(); }catch(e){ $('verseBook').innerHTML=books.map((b,n)=>'<option value="'+n+'">'+b[0]+'</option>').join(''); }

/** data-pct / data-bg / data-color / data-border / data-style-* → element.style (CSP style attr 회피)
 * data-border-color는 4단계 지도 문법에서 증표 카드 테두리의 증표별 색을 없애며 함께 제거했다. */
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
  root.querySelectorAll('[data-border-left]').forEach(function(el){
    el.style.borderLeft=el.getAttribute('data-border-left')||'';
  });
}

/* data-action 이벤트 위임 — 인라인 onclick 점진적 제거용
 * 사용법: <button data-action="view" data-arg="home"> 또는 data-action="markChapter"
 * 동적 HTML에도 data-action을 쓰면 추가 바인딩 없이 동작합니다.
 */
(function setupDataActionDelegation(){
  const ACTIONS = {
    view: function(el){ view(el.dataset.arg || el.dataset.v || 'home'); },
    openGuideDestination: function(el){ if(window.openGuideDestination) window.openGuideDestination(el.dataset.arg); },
    setGuideMode: function(el){ if(window.setGuideMode) window.setGuideMode(el.dataset.arg); },
    setGuideStep: function(el){ if(window.setGuideStep) window.setGuideStep(el.dataset.arg); },
    setGuideHelpCategory: function(el){ if(window.setGuideHelpCategory) window.setGuideHelpCategory(el.dataset.arg); },
    openGuideStart: function(){ if(window.openGuideStart) window.openGuideStart(); else view('guide'); },
    gotoSettingsSection: function(el){
      const target=$(el.dataset.arg); if(!target) return;
      let behavior='smooth';
      try{ if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches) behavior='auto'; }catch(e){}
      target.scrollIntoView({behavior,block:'start'});
    },
    openNoteWriteGuide: function(){
      let active=null;
      try{ active=(typeof activeReadingPrograms==='function')?activeReadingPrograms()[0]:null; }catch(e){}
      if(active&&(active.id==='malssumgil'||active.id==='chrono')&&typeof openPilgrimWeeks==='function'){ openPilgrimWeeks(active.id); return; }
      if(active&&active.id==='program40'&&typeof openProgram40Weeks==='function'){ openProgram40Weeks(); return; }
      view('home');
    },
    installApp: function(){ if(window.promptPwaInstall) window.promptPwaInstall(); },
    showInstallHelp: function(){ if(window.togglePwaInstallHelp) window.togglePwaInstallHelp(); },
    markChapter: function(){ markChapter(); },
    moveChapter: function(el){ moveChapter(Number(el.dataset.arg || 0)); },
    exitReading: function(el){ exitReading(el.dataset.arg || 'home'); },
    loadMissa: function(el){ loadMissa(el.dataset.arg || undefined); },
    moveMissaDate: function(el){ moveMissaDate(Number(el.dataset.arg || 0)); },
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
    saveCard: function(){ saveCard(); },
    editSavedPlan: function(el){ editSavedPlan(el.dataset.planId || el.dataset.arg); },
    deleteSavedPlan: function(el){ deleteSavedPlan(Number(el.dataset.arg)); },
    selectAllVerses: function(){ selectAllVerses(); },
    nudgeFont: function(el){ nudgeFont(Number(el.dataset.arg || 0)); },
    // 말씀의 길 2단계 읽기(C): 글꼴 바의 크기 보통·명조/고딕·숨기기
    setReadingFont: function(el){ setReadingFont(el.dataset.arg || 'serif'); },
    resetFontSize: function(){ resetFontSize(); },
    hideReadTypebar: function(){ hideReadTypebar(); },
    // 말씀의 길 2단계 오늘의 말씀 보기: 뒤로 가기와 같은 동작으로 홈으로 돌아간다.
    backFromMissa: function(){ navBack(); },
    navBack: function(){ navBack(); },
    toggleSundaySkip: function(){ toggleSundaySkip(); },
    onPlanDurationSelect: function(){ onPlanDurationSelect(); },
    setBadgeView: function(el){ setBadgeView(el.dataset.arg || 'all'); },
    resetBadgeFilters: function(){ resetBadgeFilters(); },
    setNoteFilter: function(el){ setNoteFilter(el.dataset.arg || 'all'); },
    setNoteProgramFilter: function(el){ setNoteProgramFilter(el.dataset.arg || 'all'); },
    setBadgeTab: function(el){ setBadgeTab(el.dataset.arg || 'range'); },
    setBadgeEra: function(el){ setBadgeEra(el.dataset.arg || 'all'); },
    // 증표함·인증서함 검색은 삭제됐다 (2026-12-04 직전 패키지의 되돌림). renderCertificateVault는 그대로 둔다.
    renderCertificateVault: function(){ renderCertificateVault(); },
    doCopyVerses: function(){ doCopyVerses(); },
    openSelectedVerseCard: function(){ openSelectedVerseCard(); },
    openSelectedVerseNote: function(){ openSelectedVerseNote(); },
    completeNoteVerseSelection: function(){ openSelectedVerseNote(); },
    clearSelectMode: function(){ clearSelectMode(); },
    toggleVerseSelect: function(){ toggleSelectMode(); },
    expandPlanCard: function(){ expandPlanCard(); },
    renderPlanCardPreview: function(){ renderPlanCardPreview(); },
    onPlanTypeChange: function(){ onPlanTypeChange(); },
    syncPeriodFromAuto: function(){ syncPeriodFromAuto(); },
    preview: function(){ preview(); },
    syncAndPreview: function(){ syncPeriodFromAuto(); preview(); },
    onAutoModeChange: function(){ onAutoModeChange(); },
    savePlan: function(){ savePlan(); },
    cancelPlanEditReturn: function(){ cancelPlanEditReturn(); },
    exportPlanIcs: function(){ exportPlanIcs(); },
    writeTodayNote: function(){ writeTodayNote(); },
    closeNoteSheet: function(){ closeNoteSheet(); },
    saveNoteSheet: function(){ saveNoteSheet(); },
    noteDraftInput: function(el){ noteDraftInput(el); },
    renderNotes: function(){ renderNotes(); },
    openNoteRecords: function(el){ view('notes'); if(typeof setNoteFilters==='function') setNoteFilters(el.dataset.arg||'all','all'); else setNoteFilter(el.dataset.arg||'all'); },
    openNoteProgramScope: function(el){
      const scope=el.dataset.arg||'all';
      if(scope==='all'){
        view('notes');
        if(typeof setNoteFilters==='function') setNoteFilters('all','all');
      }else if(scope==='program40'){
        if(typeof openProgram40Notes==='function') openProgram40Notes();
      }else if(typeof openProgramRecords==='function'){
        openProgramRecords(scope);
      }
    },
    /* v177 성경통독 40주간: data-arg "동작:주:일" — weeks(주 목록), week:N, day:N:D,
     * video:N, certs(증표·인증서), read:N:D, verse:N:D, diary:N:D,
     * weekday-display:on|off, start-weekday:N */
    program40: function(el){
      const parts=(el.dataset.arg||'').split(':');
      const kind=parts[0]||'weeks';
      const w=Number(parts[1]||0), d=Number(parts[2]||0);
      if(['read','video','verse','diary','complete-day'].includes(kind)){
        const st=(typeof program40State==='function')?program40State():null;
        if(!st||st.status!=='in_progress'){
          try{ toast('성경통독 40주간을 시작하거나 이어서 시작한 뒤 진행할 수 있습니다.'); }catch(e){}
          if(typeof openProgram40Weeks==='function') openProgram40Weeks();
          return;
        }
      }
      if(kind==='week') openProgram40Week(w);
      else if(kind==='day') openProgram40Day(w,d);
      else if(kind==='video') openProgram40Video(w);
      else if(kind==='notes') openProgram40Notes();
      else if(kind==='certs'||kind==='puzzle') openProgram40Certs();
      else if(kind==='read') openProgram40DayReading(w,d);
      else if(kind==='verse') chooseVerseForProgram40Day(w,d);
      else if(kind==='diary') writeProgram40Diary(w,d);
      else if(kind==='complete-day') completeProgram40Day(w,d);
      else if(kind==='notes-type') setProgram40NoteTypeFilter(parts[1]||'all');
      else if(kind==='weekday-display') setProgram40WeekdayDisplay(parts[1]==='on');
      else if(kind==='start-weekday') setProgram40StartWeekday(w);
      else openProgram40Weeks();
    },
    setThemePref: function(el){ setThemePref(el.value || el.dataset.arg); },
    toggleNotes: function(){ toggleNotes(); },
    exportData: function(){ exportData(); },
    // 화면 정리 A: 순례 지도 상단 백업 안내에서 백업·동기화 설정으로 이동한다.
    gotoSettingsBackup: function(){
      view('settings');
      setTimeout(()=>{
        const el=$('settingsBackup'); if(!el) return;
        let behavior='smooth';
        try{ if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches) behavior='auto'; }catch(e){}
        el.scrollIntoView({behavior,block:'start'});
      },40);
    },
    gotoSettingsSync: function(){
      view('settings');
      setTimeout(()=>{
        const el=$('settingsSync'); if(!el) return;
        let behavior='smooth';
        try{ if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches) behavior='auto'; }catch(e){}
        el.scrollIntoView({behavior,block:'start'});
      },40);
    },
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
    viewAndCloseBadge: function(){ openAllAlbum('badges'); closeBadgeModal(); },
    issueCertificateFromBadge: function(){ issueCertificateFromBadge(); },
    issueCertificateFromRead: function(el){ issueCertificateFromRead(el.dataset.arg || ''); },
    updateVaultCertificateIdentity: function(){ updateVaultCertificateIdentity(); },
    setCertificateFilter: function(el){ setCertificateFilter(el.dataset.arg || 'all'); },
    setCertEra: function(el){ setCertEra(el.dataset.arg || 'all'); },
    updateBadgeCertificateIdentity: function(){ updateBadgeCertificateIdentity(); },
    setRecognitionTab: function(el){ setRecognitionTab(el.dataset.arg || 'badges'); },
    openCertificateRecord: function(el){ openCertificateRecord(el.dataset.arg || ''); },
    openProgram40Certs: function(){ openProgram40Certs(); },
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
    viewCertificateVault: function(el){ setAlbumProgramScope('all',true); view('badges'); const arg=(el&&el.dataset&&el.dataset.arg)||'certificates'; const era=(el&&el.dataset&&el.dataset.era)||null; if(era) setCertEra(era); else if(arg==='book'||arg==='certificates-book') setCertEra('all'); setRecognitionTab('certificates'); try{closeBadgeModal()}catch(e){} },
    // dynamic plan/read
    openPlanReading: function(el){ openPlanReading(el.dataset.planId || el.dataset.arg, el.dataset.mode || 'today'); },
    // 말씀의 길 2단계b 홈 버튼 단일화 + 설계 3 단계 1 상태별 대표 버튼: 히어로 하단
    // 대표 버튼 하나(문구·목적지는 homeHeroState()가 정한다). 분기는 goHomeHeroPlan이 하고,
    // 상태별 보조 버튼(순례 만들기 / 순례 지도 보기)은 goHomeHeroSub이 한다.
    homeHeroPlan: function(){ goHomeHeroPlan(); },
    // v187 Logos 홈 프로그램 카드 진입 (말씀의 길 · 성경통독 40주간)
    openProgram: function(el){ openProgram(el.dataset.arg || 'malssumgil'); },
    openProgramEntry: function(el){ openProgramEntry(el.dataset.arg || 'malssumgil'); },
    selectLibraryBook: function(el){ selectLibraryBook(el.dataset.arg || 'malssumgil'); },
    openLibraryCase: function(el){ openLibraryCase(el.dataset.arg || 'certificates'); },
    programPrimary: function(el){ programPrimary(el.dataset.arg || 'malssumgil'); },
    pauseProgram: function(el){ pauseProgram(el.dataset.arg || 'malssumgil'); },
    deleteProgram: function(el){ deleteProgram(el.dataset.arg || 'malssumgil'); },
    restartProgram: function(el){ restartProgram(el.dataset.arg || 'program40'); },
    openProgramRecords: function(el){ openProgramRecords(el.dataset.arg || 'malssumgil'); },
    openProgramAlbum: function(el){ openProgramAlbum(el.dataset.arg || 'malssumgil'); },
    openAllAlbum: function(el){ openAllAlbum(el.dataset.arg || 'badges'); },
    setAlbumFilter: function(el){ setAlbumFilter(el.dataset.arg || 'all'); },
    openAlbumProgramScope: function(el){
      const scope=el.dataset.arg||'all';
      if(scope==='program40'&&typeof currentViewId!=='undefined'&&currentViewId==='program40'){
        if(typeof openProgram40Certs==='function') openProgram40Certs();
        return;
      }
      if(typeof setAlbumProgramScope==='function') setAlbumProgramScope(scope,scope==='all');
      view('badges');
      if(typeof setRecognitionTab==='function') setRecognitionTab('badges');
      if(typeof renderBadges==='function') renderBadges();
    },
    openPilgrimMap: function(el){ openPilgrimMap(el.dataset.arg || 'malssumgil'); },
    openPilgrimWeeks: function(el){ openPilgrimWeeks(el.dataset.arg || 'malssumgil'); },
    togglePlanCard: function(el){ togglePlanCard(el.dataset.arg || 'malssumgil'); },
    openPilgrimWeek: function(el){ const p=(el.dataset.arg||'').split(':'); openPilgrimWeek(p[0]||'malssumgil',Number(p[1]||1)); },
    openPilgrimDayReading: function(el){ const p=(el.dataset.arg||'').split(':'); openPilgrimDayReading(p[0]||'malssumgil',Number(p[1]||1),Number(p[2]||1)); },
    writePilgrimDayDiary: function(el){ const p=(el.dataset.arg||'').split(':'); writePilgrimDayDiary(p[0]||'malssumgil',Number(p[1]||1),Number(p[2]||1)); },
    programRecordType: function(el){ const p=(el.dataset.arg||'').split(':'); openProgramRecords(p[0]||'malssumgil',p[1]||'all'); },
    homeHeroSub: function(){ goHomeHeroSub(); },
    // v150: 순례 지도 스티키 목차에서 해당 섹션으로 이동한다.
    gotoStatsSection: function(el){
      const target=$(el.dataset.arg); if(!target) return;
      let behavior='smooth';
      try{ if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches) behavior='auto'; }catch(e){}
      target.scrollIntoView({behavior,block:'start'});
    },
    openReading: function(el){
      const bi = Number(el.dataset.book);
      const ch = Number(el.dataset.chapter);
      const pid = el.dataset.planId;
      if(pid) openReading(bi, ch, pid);
      else openReading(bi, ch);
    },
    openChapterDetail: function(el){ openChapterDetail(Number(el.dataset.chapter || el.dataset.arg)); },
    readBacklog: function(el){ readBacklog(el.dataset.planId || el.dataset.arg); },
    openTodayPortion: function(){ openTodayPortion(); },
    setCatchUp: function(el){ setCatchUp(el.dataset.planId || el.dataset.arg, el.dataset.mode || 'follow'); },
    skipBacklog: function(el){ skipBacklog(el.dataset.planId || el.dataset.arg); },
    unskipPlan: function(el){ unskipPlan(el.dataset.planId || el.dataset.arg); },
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
      /* v202: 순례 계획/통독 계획에서 분량을 고르면 계획만 보이던 화면을 닫고 본문으로 간다. */
      if(typeof applyReadEntry==='function') applyReadEntry('continue');
    },
    // 말씀의 길 순례 지도: 책 행·범위/시대 알약의 "이어서 읽기"로 읽기 화면에 들어간다.
    openPilgrimBook: function(el){ openPilgrimBook(Number(el.dataset.book)); },
    // 순례 지도 통합 2단계: 진행 중 카드의 "지도에서 보기" — 해당 계획의 첫 미완독 책을 선택해 순례 지도로 간다.
    viewPilgrimMapForPlan: function(el){ viewPilgrimMapForPlan(el.dataset.planId); },
    // 순례 지도 통합 2단계: 범위·시대 카드 펼치기·접기.
    togglePilgrimRange: function(el){ togglePilgrimRange(el.dataset.era); },
    togglePilgrimPeriod: function(el){ togglePilgrimPeriod(Number(el.dataset.period)); }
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
      else if(name === 'assignNoteSource') assignNoteSource(el.dataset.arg, el.value);
      else if(name === 'renderVerseShelf') renderVerseShelf();
      else if(name === 'toggleNotes') toggleNotes();
      else if(name === 'weeklyPlan'){ store.weeklyPlanId=el.value; renderWeeklySummary(); }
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
      else if(name === 'assignNoteSource') assignNoteSource(el.dataset.arg, el.value);
      else if(name === 'renderVerseShelf') renderVerseShelf();
      else if(ACTIONS[name]) ACTIONS[name](el);
    }catch(err){ console.warn('data-input', name, err); }
  });
})();

initSettingsControls();

function safe(s){return String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}

try{ window.safe = safe; }catch(e){}

// (renderNotes / deleteNote 는 [확장 3]에서 정의)

/* init form values & first paint */
/* 설계 2-1번 §5.3 값 가드: 옛 종류가 들어 있어도 선택 상자가 비지 않게
 * setPlanTypeSelectValue()로 'all'로 떨어뜨린다. 시대·개별 선택 패널은
 * 삭제했으므로 첫 진입 때 패널을 펼치지 않는다. 안내 카드는 chrono일 때
 * 보인다(조건 chrono||custom은 그대로 — 옛 custom은 가드로 all이 된다). */
if(typeof setPlanTypeSelectValue==='function') setPlanTypeSelectValue(planType);
else if($('planType'))$('planType').value=planType;
if([90,180,365,730].includes(days)){if($('days'))$('days').value=String(days)}
else if($('days')){$('days').value='customDays';if($('customDays'))$('customDays').value=days;if($('customDaysWrap'))$('customDaysWrap').classList.add('hidden')}
if(planType==='chrono'||planType==='custom'){if($('chronoInfoCard'))$('chronoInfoCard').classList.remove('hidden')}
selectBook(0);renderSavedPlans();
/* v187 딥링크 첫 진입: 주소가 가리키는 화면을 연다. 홈이면 기존처럼
 * dashboard()만 부르고, 다른 화면이면 view()가 그 화면을 그린다
 * (currentViewId가 이미 그 화면이라 history 기록은 늘지 않는다). */
if(typeof currentViewId!=='undefined'&&currentViewId&&currentViewId!=='home') view(currentViewId);
else dashboard();
preview();

document.addEventListener('click',function(e){ const m=$('badgeModal'); if(m&&!m.classList.contains('hidden')&&e.target===m) closeBadgeModal(); });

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
    try{ if(typeof renderNotes === 'function') renderNotes(); }catch(e){}
    try{ if(typeof renderCompletedPlans === 'function') renderCompletedPlans(); }catch(e){}
    try{ if(typeof renderChapter === 'function' && $('bibleText')) renderChapter(); }catch(e){}
  }catch(err){
    console.warn('logosRehydrateFromStorage', err);
  }
};
