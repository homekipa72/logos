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
let onboardHideTimer=null;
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
  // 구버전의 영구 dismiss 플래그는 더 이상 사용하지 않습니다.
  store.removeItem('onboardDone_v1');
  m.classList.remove('hidden');
}
function finishOnboard(target){
  const m=$('onboardModal'); if(m) m.classList.add('hidden');
  if(target&&target!=='home') view(target);
}
function hideOnboardForDay(){
  const hideUntil=Date.now()+24*60*60*1000;
  store.setItem(ONBOARD_HIDE_KEY,String(hideUntil));
  const m=$('onboardModal'); if(m) m.classList.add('hidden');
  scheduleOnboardShow(hideUntil-Date.now());
}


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

function view(id,planId){
  if(id==='admin'&&!(window.cloudAccount&&window.cloudAccount.isAdmin)){ try{toast('관리자 권한이 필요합니다.')}catch(e){} id='home'; }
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
  if(id==='notes'){renderNotes();try{renderVerseMeditations();}catch(e){}}
  if(id==='stats')stats();
  if(id==='admin'&&window.cloudAccount)window.cloudAccount.renderAdmin(false);
  if(id==='badges'){checkBadgeAwards();renderBadges();}
  if(id==='settings'){ try{ applyTextStyle(); }catch(e){} }
  if(id==='read'){refreshReadBookSelect(true);refreshReadChapterSelect(selectedChapter);loadChapter(false);renderReadPlanPreview();updateMarkButtons();}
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
      else if(ACTIONS[name]) ACTIONS[name](el);
    }catch(err){ console.warn('data-input', name, err); }
  });
})();

(function initReadingStyle(){
  const setSel=(id,v,def)=>{const el=$(id);el.value=v;if(el.value!==String(v))el.value=def;};
  setSel('fontFamily',store.fontFamily||"'Noto Serif KR',serif","'Noto Serif KR',serif");
  setSel('fontSize',store.fontSize||'18','18');
  setSel('lineHeight',store.lineHeight||'2.05','2.05');
  applyTextStyle();
})();


/* read-scroll-pos */

function toggleNotes(){store.hideNotes=$('hideNotes').checked?'1':'0';renderChapter()}
function addVerseShelf(type,nums,text=''){const now=new Date().toISOString(),ref=verseRefLabel(selectedBook,selectedChapter,nums);const existing=verseShelf.find(x=>x.type===type&&x.book===books[selectedBook][3]&&x.chapter===selectedChapter&&JSON.stringify(x.verses)===JSON.stringify(nums));if(existing){existing.updatedAt=now;if(text)existing.text=text}else verseShelf.unshift({id:'v'+Date.now()+Math.random().toString(36).slice(2,7),type,book:books[selectedBook][3],bookIndex:selectedBook,chapter:selectedChapter,verses:[...nums],reference:ref,text,createdAt:now,updatedAt:now});persistVerseShelf();renderVerseShelf();toast(type==='bookmark'?'책갈피를 저장했습니다.':type==='highlight'?'밑줄을 저장했습니다.':'메모를 저장했습니다.')}
function saveSelectedShelf(type){const nums=[...selectSel].sort((a,b)=>a-b);if(!nums.length){toast('먼저 절을 선택해 주세요.');return}let text='';if(type==='note'){text=prompt('이 구절에 남길 메모를 입력하세요.')||'';if(!text)return}addVerseShelf(type,nums,text);clearSelectMode()}
function renderVerseShelf(){const host=$('verseShelfList');if(!host)return;const q=($('verseShelfSearch')?.value||'').trim().toLowerCase(),type=$('verseShelfFilter')?.value||'all';const rows=verseShelf.filter(x=>(type==='all'||x.type===type)&&(!q||[x.reference,x.text,x.book].join(' ').toLowerCase().includes(q)));host.innerHTML=rows.length?rows.map(x=>'<article class="card"><b>'+safe(x.reference)+'</b><span class="small muted"> · '+({bookmark:'책갈피',highlight:'밑줄',note:'메모'}[x.type]||'기록')+'</span><p class="small">'+safe(x.text||'')+'</p><div class="row"><button type="button" class="alt" data-action="openReading" data-book="'+x.bookIndex+'" data-chapter="'+x.chapter+'">본문 열기</button><button type="button" class="alt" data-action="deleteShelfRecord" data-arg="'+safe(x.id)+'">삭제</button></div></article>').join(''):'<p class="small muted">검색 결과가 없습니다. 구절을 선택해 책갈피·밑줄·메모를 남겨 보세요.</p>'}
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
function renderTodayList(){
  const el=$('todayList');
  if(!el) return;
  if(!savedPlans.length){
    el.innerHTML='<p class="muted small">저장된 통독 계획이 없습니다. 아래에서 「계획 작성·편집」으로 이름·범위·시작일·기간을 설정한 뒤 저장해 주세요.</p>';
    return;
  }
  let html='';
  for(const p of savedPlans){
    const items=todayItemsForPlan(p);
    const doneN=items.filter(x=>x.done).length;
    html+='<div class="plan-card-block mb-14">';
    html+='<div class="row-between-center mb-8"><b>'+safe(p.name)+'</b><span class="small muted">'+doneN+'/'+items.length+' · '+p.days+'일 중 '+dayIndexForPlan(p)+'일차</span></div>';
    if(!items.length){
      html+='<p class="small muted">오늘 배정 분량이 없습니다.</p>';
    } else {
      html+=items.map(it=>{
        const bg=it.done?'var(--ok-bg)':'var(--card)';
        const border=it.done?'var(--ok-border)':'var(--line)';
        return '<button type="button" data-plan-id="'+safe(it.planId)+'" data-action="openReading" data-book="'+it.book+'" data-chapter="'+it.chapter+'" class="today-item-btn" data-border="1px solid '+border+'" data-bg="'+bg+'"><span><b>'+it.label+'</b></span><span class="small" data-color="'+(it.done?'var(--ok-text)':'var(--muted)')+'">'+(it.done?'완료':'미완료')+'</span></button>';
      }).join('');
    }
    html+='</div>';
  }
  el.innerHTML=html;
}


function dashboard(){
  const t=$('today');
  if(t) t.textContent=new Date().toLocaleDateString('ko-KR',{year:'numeric',month:'long',day:'numeric',weekday:'long'});
  try{ renderHomeTodayCta(); }catch(e){}
  const picker=$('homeActivePlan');if(picker){picker.innerHTML=savedPlans.map(p=>'<option value="'+safe(p.id)+'">'+safe(p.name)+'</option>').join('');picker.value=(getActivePlan()?.id||'');picker.disabled=!savedPlans.length}
  const resume=$('homeResumeRead');if(resume)resume.disabled=!getActivePlan()||!lastReadByPlan[getActivePlan().id];
  const mass=$('homeMassSummary');if(mass){mass.innerHTML='<div class="row row-between-gap10"><div><b>오늘의 매일미사</b><p class="small muted m-4-0-0">온라인에서 매일미사 본문을 확인합니다. 성경 통독 계획과 별도로 제공됩니다.</p></div><button type="button" class="alt" data-action="view" data-arg="missa">매일미사 열기</button></div><p class="small muted" id="homeMassStatus">'+(missaLoaded?'매일미사 정보를 불러왔습니다.':'열기를 누르면 온라인에서 불러옵니다.')+'</p>'}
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
  const p=getActivePlan();
  if(!p){
    if(meta) meta.textContent='통독 계획이 없습니다. 오늘의 통독에서 「통독 계획 만들기」로 저장해 주세요.';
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
  html+='<details class="read-today-details">';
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
    html+='<details class="read-backlog-details mt-12">';
    html+='<summary class="read-progress-label">밀린 분량 '+pr.backlog.length+'개 · 자세히</summary>';
    html+='<div class="read-backlog-list mt-8">';
    html+=pr.backlog.map(it=>
      '<button type="button" class="alt chip-margin-gold" data-action="selectBookChapter" data-book="'+it.book+'" data-chapter="'+it.chapter+'">'+
      safe(it.label)+'</button>'
    ).join('');
    html+='</div>';
    html+='<div class="row flex-wrap-gap-6-mt-8">';
    html+='<button type="button" class="alt btn-compact" data-action="readBacklog" data-plan-id="'+p.id+'">밀린 분량부터 읽기</button>';
    html+='<button type="button" class="alt btn-compact" data-action="setCatchUp" data-plan-id="'+p.id+'" data-mode="follow">남은 기간에 다시 배분</button>';
    html+='<button type="button" class="alt btn-compact" data-action="skipBacklog" data-plan-id="'+p.id+'">건너뛰기</button>';
    html+='</div></details>';
  }

  // 책별 진도
  const seq=pr.seq||[];
  const byBook=new Map();
  for(const it of seq){
    if(!byBook.has(it.book)) byBook.set(it.book,{done:0,total:0});
    const o=byBook.get(it.book); o.total++;
    if(planChapterDone(p.id,verseKey(it.book,it.chapter))) o.done++;
  }
  if(byBook.size){
    html+='<details class="read-books-details mt-10"><summary class="read-progress-label">책별 진도</summary>';
    html+='<div class="chapter-grid">';
    for(const [bi,o] of [...byBook.entries()].sort((a,b)=>a[0]-b[0])){
      const done=o.done>=o.total;
      html+='<div class="chapter-cell" data-border="1px solid '+(done?'var(--ok-border)':'var(--line)')+'" data-bg="'+(done?'var(--ok-bg)':'var(--soft)')+'"><b>'+safe(books[bi][0])+'</b><div class="muted">'+o.done+'/'+o.total+(done?' · 완료':' · 미완료')+'</div></div>';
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

// ========== Web Worker + 메시지 직렬화 최적화 ==========
// 직렬화 전략:
//  1) 정적 메타(init)는 1회만 TypedArray로 전송 후 Worker에 캐시
//  2) progress는 완료 비트맵(Uint8Array)만 전송 — 문자열 키 배열 제거
//  3) encode는 UTF-8 bytes를 ArrayBuffer Transferable로 전달
//  4) structured clone 대신 숫자 버퍼 위주로 복사 비용 최소화
const workerSource = `
var META = null; // { bookChapters: Uint16Array, chrono: Int16Array, nBooks, nRanges }

function ensureMeta(payload) {
  if (payload && payload.bookChapters) {
    META = {
      bookChapters: payload.bookChapters,
      chrono: payload.chrono,
      nBooks: payload.bookChapters.length,
      nRanges: (payload.chrono.length / 4) | 0
    };
  }
  return META;
}

self.onmessage = function(e) {
  var id = e.data.id, type = e.data.type, payload = e.data.payload;
  try {
    if (type === 'init') {
      ensureMeta(payload);
      self.postMessage({ id: id, ok: true, result: true });
      return;
    }
    if (type === 'progress') {
      var meta = ensureMeta(payload);
      if (!meta) throw new Error('meta not initialized');
      var doneMap = payload.doneMap; // Uint8Array flat index
      var periodIds = payload.periodIds;
      var perTotal = {}, perDone = {};
      for (var pi = 0; pi < periodIds.length; pi++) {
        perTotal[periodIds[pi]] = 0;
        perDone[periodIds[pi]] = 0;
      }
      // flat offset per book
      var offset = new Int32Array(meta.nBooks + 1);
      offset[0] = 0;
      for (var bi = 0; bi < meta.nBooks; bi++) offset[bi + 1] = offset[bi] + meta.bookChapters[bi];

      var chrono = meta.chrono;
      for (var r = 0; r < meta.nRanges; r++) {
        var base = r * 4;
        var b = chrono[base], from = chrono[base + 1], to = chrono[base + 2], pid = chrono[base + 3];
        var maxC = meta.bookChapters[b];
        var end = to < maxC ? to : maxC;
        for (var c = from; c <= end; c++) {
          perTotal[pid]++;
          var idx = offset[b] + (c - 1);
          if (doneMap[idx]) perDone[pid]++;
        }
      }
      var otT = 0, otD = 0, ntT = 0, ntD = 0;
      for (bi = 0; bi < meta.nBooks; bi++) {
        var n = meta.bookChapters[bi];
        for (c = 1; c <= n; c++) {
          idx = offset[bi] + (c - 1);
          if (bi < 46) { otT++; if (doneMap[idx]) otD++; }
          else { ntT++; if (doneMap[idx]) ntD++; }
        }
      }
      var bookStats = [];
      for (bi = 0; bi < meta.nBooks; bi++) {
        var done = 0; n = meta.bookChapters[bi];
        for (c = 1; c <= n; c++) if (doneMap[offset[bi] + (c - 1)]) done++;
        if (done > 0) bookStats.push({ bi: bi, done: done, total: n, pct: done / n });
      }
      bookStats.sort(function(a, b) { return b.pct - a.pct || b.done - a.done; });
      self.postMessage({
        id: id, ok: true,
        result: {
          perTotal: perTotal, perDone: perDone,
          otT: otT, otD: otD, ntT: ntT, ntD: ntD,
          bookStats: bookStats.slice(0, 12)
        }
      });
    } else if (type === 'encode') {
      var bytes = payload instanceof ArrayBuffer ? new Uint8Array(payload) : new Uint8Array(payload);
      var raw = new TextDecoder('utf-8').decode(bytes);
      var code = btoa(unescape(encodeURIComponent(raw)));
      self.postMessage({ id: id, ok: true, result: code });
    } else if (type === 'decode') {
      var json = decodeURIComponent(escape(atob(payload)));
      self.postMessage({ id: id, ok: true, result: JSON.parse(json) });
    } else if (type === 'buildPlan') {
      var meta = ensureMeta(payload);
      if (!meta) throw new Error('meta not initialized');
      var planType = payload.planType;
      var customPeriodSet = payload.customPeriodSet || [];
      var customBookSet = payload.customBookSet || [];
      var seq = [];
      var useChrono = (planType === 'chrono' || planType === 'custom');
      if (useChrono) {
        var allow = null;
        if (planType === 'custom') {
          allow = {};
          for (var ci = 0; ci < customPeriodSet.length; ci++) allow[customPeriodSet[ci]] = 1;
        }
        for (r = 0; r < meta.nRanges; r++) {
          base = r * 4;
          b = meta.chrono[base]; from = meta.chrono[base + 1]; to = meta.chrono[base + 2]; pid = meta.chrono[base + 3];
          if (allow && !allow[pid]) continue;
          maxC = meta.bookChapters[b];
          end = to < maxC ? to : maxC;
          for (c = from; c <= end; c++) seq.push({ book: b, chapter: c, period: pid });
        }
      } else {
        var idxs = [];
        if (planType === 'ot') { for (i = 0; i < 46; i++) idxs.push(i); }
        else if (planType === 'nt') { for (i = 0; i < 27; i++) idxs.push(i + 46); }
        else if (planType === 'psalms') idxs = [22];
        else if (planType === 'gospels') idxs = [46, 47, 48, 49];
        else if (planType === 'customBooks') {
          for (i = 0; i < customBookSet.length; i++) {
            var xb = Number(customBookSet[i]);
            if (xb >= 0 && xb < meta.nBooks) idxs.push(xb);
          }
          idxs.sort(function(a,b){ return a - b; });
        } else { for (i = 0; i < meta.nBooks; i++) idxs.push(i); }
        for (var j = 0; j < idxs.length; j++) {
          bi = idxs[j]; n = meta.bookChapters[bi];
          for (c = 1; c <= n; c++) seq.push({ book: bi, chapter: c, period: 0 });
        }
      }
      self.postMessage({ id: id, ok: true, result: seq });
    } else {
      self.postMessage({ id: id, ok: false, error: 'unknown type' });
    }
  } catch (err) {
    self.postMessage({ id: id, ok: false, error: String(err && err.message || err) });
  }
};
`;

const WORKER_IDLE_MS = 30000;
const WORKER_MAX_PENDING = 8;
let _worker = null;
let _workerUrl = null;
let _workerReqId = 0;
let _workerIdleTimer = null;
let _workerMetaReady = false;
let _bookOffsets = null; // Int32Array prefix sums for flat index
const _workerPending = new Map();

function _clearWorkerIdleTimer() {
  if (_workerIdleTimer) { clearTimeout(_workerIdleTimer); _workerIdleTimer = null; }
}
function _scheduleWorkerIdle() {
  _clearWorkerIdleTimer();
  _workerIdleTimer = setTimeout(() => {
    if (_workerPending.size === 0) terminateWorker();
    else _scheduleWorkerIdle();
  }, WORKER_IDLE_MS);
}

function terminateWorker() {
  _clearWorkerIdleTimer();
  _workerPending.forEach((p) => { try { p.reject(new Error('worker terminated')); } catch (_) {} });
  _workerPending.clear();
  _workerMetaReady = false;
  if (_worker) {
    try { _worker.onmessage = null; _worker.onerror = null; _worker.terminate(); } catch (_) {}
    _worker = null;
  }
  if (_workerUrl) {
    try { URL.revokeObjectURL(_workerUrl); } catch (_) {}
    _workerUrl = null;
  }
}

function packBookChapters() {
  const arr = new Uint16Array(books.length);
  for (let i = 0; i < books.length; i++) arr[i] = books[i][2];
  return arr;
}
function packChrono() {
  const arr = new Int16Array(chronoRanges.length * 4);
  for (let i = 0; i < chronoRanges.length; i++) {
    const r = chronoRanges[i];
    arr[i * 4] = r[0]; arr[i * 4 + 1] = r[1]; arr[i * 4 + 2] = r[2]; arr[i * 4 + 3] = r[3];
  }
  return arr;
}
function ensureBookOffsets() {
  if (_bookOffsets && _bookOffsets.length === books.length + 1) return _bookOffsets;
  _bookOffsets = new Int32Array(books.length + 1);
  _bookOffsets[0] = 0;
  for (let i = 0; i < books.length; i++) _bookOffsets[i + 1] = _bookOffsets[i] + books[i][2];
  return _bookOffsets;
}
/** 완료 장 → 평탄 비트맵 (1바이트/장, 전체 ~1.3KB) */
function packDoneMap() {
  const off = ensureBookOffsets();
  const map = new Uint8Array(off[books.length]);
  for (const k of Object.keys(chapterRead)) {
    if (!chapterRead[k]) continue;
    const parts = k.split(':');
    const bi = +parts[0], c = +parts[1];
    if (bi >= 0 && bi < books.length && c >= 1 && c <= books[bi][2]) {
      map[off[bi] + (c - 1)] = 1;
    }
  }
  return map;
}

function getWorker() {
  if (_worker) return _worker;
  try {
    const blob = new Blob([workerSource], { type: 'application/javascript' });
    _workerUrl = URL.createObjectURL(blob);
    _worker = new Worker(_workerUrl);
    _worker.onmessage = (e) => {
      const { id, ok, result, error } = e.data || {};
      const pending = _workerPending.get(id);
      if (!pending) return;
      _workerPending.delete(id);
      if (ok) pending.resolve(result);
      else pending.reject(new Error(error || 'worker error'));
      if (_workerPending.size === 0) _scheduleWorkerIdle();
    };
    _worker.onerror = () => {
      const copy = new Map(_workerPending);
      terminateWorker();
      copy.forEach((p) => { try { p.reject(new Error('worker crashed')); } catch (_) {} });
    };
    _workerMetaReady = false;
  } catch (e) {
    console.warn('Web Worker unavailable', e);
    _worker = null; _workerUrl = null;
  }
  return _worker;
}

function initWorkerMeta() {
  const w = getWorker();
  if (!w || _workerMetaReady) return Promise.resolve();
  const bookChapters = packBookChapters();
  const chrono = packChrono();
  // Transferable: 버퍼 소유권을 Worker로 넘겨 메인 쪽 복사본 제거
  // 단, 재사용을 위해 slice()한 복사본을 transfer
  const bcBuf = bookChapters.buffer.slice(0);
  const chBuf = chrono.buffer.slice(0);
  return workerCall('init', {
    bookChapters: new Uint16Array(bcBuf),
    chrono: new Int16Array(chBuf)
  }, { transfer: [bcBuf, chBuf] }).then(() => { _workerMetaReady = true; });
}

function workerCall(type, payload, opts) {
  opts = opts || {};
  return new Promise((resolve, reject) => {
    if (_workerPending.size >= WORKER_MAX_PENDING) {
      const oldest = _workerPending.keys().next().value;
      const p = _workerPending.get(oldest);
      _workerPending.delete(oldest);
      if (p) try { p.reject(new Error('worker queue overflow')); } catch (_) {}
    }
    const w = getWorker();
    if (!w) {
      try {
        if (type === 'init') resolve(true);
        else if (type === 'progress') resolve(computeProgressDataSync(null));
        else if (type === 'encode') {
          let raw;
          if (typeof payload === 'string') raw = payload;
          else raw = new TextDecoder('utf-8').decode(payload instanceof ArrayBuffer ? new Uint8Array(payload) : payload);
          resolve(btoa(unescape(encodeURIComponent(raw))));
        } else if (type === 'decode') resolve(JSON.parse(decodeURIComponent(escape(atob(payload)))));
        else if (type === 'buildPlan') resolve(buildPlanSeqSync({
          books, chronoRanges, planType: payload.planType, customPeriodSet: payload.customPeriodSet, customBookSet: payload.customBookSet
        }));
        else reject(new Error('unknown'));
      } catch (e) { reject(e); }
      return;
    }
    const id = ++_workerReqId;
    _clearWorkerIdleTimer();
    const timeoutMs = opts.timeoutMs || 20000;
    const timer = setTimeout(() => {
      if (_workerPending.has(id)) {
        _workerPending.delete(id);
        reject(new Error('worker timeout'));
        if (_workerPending.size === 0) _scheduleWorkerIdle();
      }
    }, timeoutMs);
    _workerPending.set(id, {
      resolve: (v) => { clearTimeout(timer); resolve(v); },
      reject: (e) => { clearTimeout(timer); reject(e); }
    });
    const msg = { id, type, payload };
    if (opts.transfer && opts.transfer.length) w.postMessage(msg, opts.transfer);
    else w.postMessage(msg);
  });
}

function computeProgressDataSync() {
  const perTotal = {}, perDone = {};
  periods.forEach(p => { perTotal[p.id] = 0; perDone[p.id] = 0; });
  for (const [bi, from, to, pid] of chronoRanges) {
    const maxC = books[bi][2];
    for (let c = from; c <= Math.min(to, maxC); c++) {
      perTotal[pid] = (perTotal[pid] || 0) + 1;
      if (chapterRead[bi + ':' + c]) perDone[pid] = (perDone[pid] || 0) + 1;
    }
  }
  let otT = 0, otD = 0, ntT = 0, ntD = 0;
  books.forEach((b, bi) => {
    for (let c = 1; c <= b[2]; c++) {
      if (bi < 46) { otT++; if (chapterRead[bi + ':' + c]) otD++; }
      else { ntT++; if (chapterRead[bi + ':' + c]) ntD++; }
    }
  });
  const bookStats = books.map((b, bi) => {
    let done = 0;
    for (let c = 1; c <= b[2]; c++) if (chapterRead[bi + ':' + c]) done++;
    return { name: b[0], bi, done, total: b[2], pct: b[2] ? done / b[2] : 0 };
  }).filter(x => x.done > 0).sort((a, b) => b.pct - a.pct || b.done - a.done).slice(0, 12);
  return { perTotal, perDone, otT, otD, ntT, ntD, bookStats };
}

function buildPlanSeqSync(payload) {
  const planType_ = payload.planType, customPeriodSet_ = payload.customPeriodSet || [];
  const customBookSet_ = payload.customBookSet || customBookSet || [];
  const seq = [];
  const useChrono = (planType_ === 'chrono' || planType_ === 'custom');
  if (useChrono) {
    const allow = planType_ === 'custom' ? new Set(customPeriodSet_.map(Number)) : null;
    for (const [bi, from, to, pid] of chronoRanges) {
      if (allow && !allow.has(pid)) continue;
      const maxC = books[bi][2];
      for (let c = from; c <= Math.min(to, maxC); c++) seq.push({ book: bi, chapter: c, period: pid });
    }
  } else {
    let idxs;
    if (planType_ === 'ot') idxs = [...Array(46).keys()];
    else if (planType_ === 'nt') idxs = [...Array(27).keys()].map(i => i + 46);
    else if (planType_ === 'psalms') idxs = [22];
    else if (planType_ === 'gospels') idxs = [46, 47, 48, 49];
    else if (planType_ === 'customBooks') idxs = customBookSet_.map(Number).filter(bi => bi >= 0 && bi < books.length).sort((a,b)=>a-b);
    else idxs = [...Array(books.length).keys()];
    for (const bi of idxs) {
      for (let c = 1; c <= books[bi][2]; c++) seq.push({ book: bi, chapter: c, period: 0 });
    }
  }
  return seq;
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', terminateWorker);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && _workerPending.size === 0) terminateWorker();
  });
}

// Chart.js instances (실시간 바인딩)
let periodChart=null, testamentChart=null, otChart=null, ntChart=null, bookChart=null;


function updateCharts(){
  if(typeof Chart==='undefined') return;
  // init(1회 TypedArray) 후 완료 비트맵만 transfer
  const run = () => {
    const doneMap = packDoneMap();
    const buf = doneMap.buffer.slice(0); // transfer용 복사
    return workerCall('progress', {
      doneMap: new Uint8Array(buf),
      periodIds: periods.map(p => p.id)
    }, { transfer: [buf] });
  };
  const chain = _workerMetaReady ? run() : initWorkerMeta().then(run);
  chain.then(d => applyChartData(d)).catch(err => {
    console.warn('progress worker failed, fallback', err);
    applyChartData(computeProgressDataSync());
  });
}
function applyChartData(d){
  if(typeof Chart==='undefined'||!d) return;
  const labels=periods.map(p=>p.name);
  const data=periods.map(p=>d.perDone[p.id]||0);
  const totals=periods.map(p=>d.perTotal[p.id]||0);
  const colors=periods.map(p=>p.id===12?'#94a3b8':p.color);
  const pcts=periods.map((p,i)=>totals[i]?Math.round(100*data[i]/totals[i]):0);

  // 12시대 가로 막대
  const pCtx=$('periodChart');
  if(pCtx){
    if(periodChart){
      periodChart.data.labels=labels;
      periodChart.data.datasets[0].data=data;
      periodChart.data.datasets[0].backgroundColor=colors;
      periodChart.data.datasets[1].data=totals.map((t,i)=>Math.max(0,t-data[i]));
      periodChart.update('none'); // 실시간: 애니메이션 없이 즉시 반영
    } else {
      periodChart=new Chart(pCtx,{
        type:'bar',
        data:{
          labels,
          datasets:[
            {label:'완료', data, backgroundColor:colors, borderWidth:0, barPercentage:0.7},
            {label:'남음', data:totals.map((t,i)=>Math.max(0,t-data[i])), backgroundColor:'#e9e4d9', borderWidth:0, barPercentage:0.7}
          ]
        },
        options:{
          indexAxis:'y',
          responsive:true,
          maintainAspectRatio:false,
          animation:{duration:400},
          plugins:{
            legend:{display:true, position:'top'},
            tooltip:{callbacks:{
              afterLabel:(ctx)=>{
                if(ctx.datasetIndex!==0) return '';
                const i=ctx.dataIndex, t=totals[i]||0, v=data[i]||0;
                return t?('진행 '+Math.round(100*v/t)+'% ('+v+'/'+t+')'):'';
              }
            }}
          },
          scales:{
            x:{stacked:true, grid:{color:'rgba(128,128,128,0.25)'}, ticks:{precision:0}},
            y:{stacked:true, grid:{display:false}, ticks:{font:{size:11}}}
          }
        }
      });
    }
  }

  // 구약 / 신약 각각 도넛
  const otDone=d.otD||0, otTot=d.otT||1, ntDone=d.ntD||0, ntTot=d.ntT||1;
  const mkDonut=(canvasId, done, tot, label, color, storeKey)=>{
    const ctx=$(canvasId); if(!ctx) return null;
    const remain=Math.max(0,tot-done);
    const existing = storeKey==='ot'?otChart:ntChart;
    if(existing){
      existing.data.datasets[0].data=[done, remain];
      existing.update('none');
      return existing;
    }
    return new Chart(ctx,{
      type:'doughnut',
      data:{
        labels:[label+' 완료', label+' 남음'],
        datasets:[{ data:[done, remain], backgroundColor:[color, '#e9e4d9'], borderWidth:0 }]
      },
      options:{
        responsive:true, maintainAspectRatio:false, cutout:'68%',
        plugins:{
          legend:{position:'bottom', labels:{boxWidth:12, font:{size:11}}},
          tooltip:{callbacks:{label:(c)=>{
            const v=c.raw||0; const p=tot?Math.round(100*v/tot):0;
            return ' '+c.label+': '+v+'장 ('+p+'%)';
          }}}
        }
      }
    });
  };
  otChart = mkDonut('otChart', otDone, otTot, '구약', '#172b43', 'ot') || otChart;
  ntChart = mkDonut('ntChart', ntDone, ntTot, '신약', '#C9A227', 'nt') || ntChart;
  // also text bars
  if($('testamentProgress')){
    const otP=otTot?Math.round(100*otDone/otTot):0;
    const ntP=ntTot?Math.round(100*ntDone/ntTot):0;
    $('testamentProgress').innerHTML=
      '<div class="mt-8"><div class="metric-row"><span>구약</span><span class="muted">'+otDone+' / '+otTot+' · '+otP+'%</span></div><div class="progress"><span data-pct="'+otP+'" class="progress-ot"></span></div></div>'+
      '<div class="mt-8"><div class="metric-row"><span>신약</span><span class="muted">'+ntDone+' / '+ntTot+' · '+ntP+'%</span></div><div class="progress"><span data-pct="'+ntP+'" class="progress-nt"></span></div></div>';
  }

  // 책별 상위 완료율
  const bCtx=$('bookChart');
  if(bCtx){
    const bs=(d.bookStats||[]).map(x=>({...x, name:x.name||(books[x.bi]?books[x.bi][0]:'?')}));
    const bl=bs.map(x=>x.name.length>8?x.name.slice(0,7)+'…':x.name);
    const bp=bs.map(x=>Math.round(x.pct*100));
    if(bookChart){
      bookChart.data.labels=bl;
      bookChart.data.datasets[0].data=bp;
      bookChart.update('none');
    } else {
      bookChart=new Chart(bCtx,{
        type:'bar',
        data:{
          labels:bl,
          datasets:[{label:'완료율 %', data:bp, backgroundColor:'#172b43', borderWidth:0, borderRadius:4}]
        },
        options:{
          responsive:true,
          maintainAspectRatio:false,
          plugins:{legend:{display:false}, tooltip:{callbacks:{
            label:(ctx)=>{
              const i=ctx.dataIndex, x=bs[i];
              return x?(' '+x.done+'/'+x.total+' · '+Math.round(x.pct*100)+'%'):'';
            }
          }}},
          scales:{
            y:{min:0, max:100, ticks:{callback:v=>v+'%'}, grid:{color:'rgba(128,128,128,0.25)'}},
            x:{ticks:{font:{size:10}}, grid:{display:false}}
          }
        }
      });
    }
  }

  // 텍스트 보조 (막대 아래 요약) — 실시간 동일 데이터
  if($('periodProgress')){
    $('periodProgress').innerHTML=periods.map((p,i)=>{
      const t=totals[i], v=data[i], pct=pcts[i];
      return '<span class="chip-margin"><span class="swatch-sm" data-bg="'+colors[i]+'"></span>'+p.name+' '+pct+'%</span>';
    }).join('');
  }
  if($('testamentProgress')){
    const otP=d.otT?Math.round(d.otD/d.otT*100):0, ntP=d.ntT?Math.round(d.ntD/d.ntT*100):0;
    $('testamentProgress').innerHTML=
      '<div class="mt-8"><div class="metric-row"><span>구약</span><span class="muted">'+d.otD+' / '+d.otT+' · '+otP+'%</span></div><div class="progress"><span data-pct="'+otP+'" class="progress-ot"></span></div></div>'+
      '<div class="mt-8"><div class="metric-row"><span>신약</span><span class="muted">'+d.ntD+' / '+d.ntT+' · '+ntP+'%</span></div><div class="progress"><span data-pct="'+ntP+'" class="progress-nt"></span></div></div>';
  }
}


function stats(){
  renderBackupReminder();
  if($('chartDetails')) $('chartDetails').open = window.innerWidth >= 760;
  updateCharts();
  renderPlanItemProgress();

  const total = Math.max(1, books.reduce((n,b)=>n+(Number(b[2])||0),0));
  const doneKeys = Object.keys(chapterRead).filter(k => {
    if(!chapterRead[k]) return false;
    const parts=k.split(':').map(Number), bi=parts[0], ch=parts[1];
    return Number.isInteger(bi)&&Number.isInteger(ch)&&bi>=0&&bi<books.length&&ch>=1&&ch<=books[bi][2];
  });
  const pct = Math.min(100, Math.round(doneKeys.length / total * 100));
  const verseKeys = Object.keys(verseRead);
  const verseCount = verseKeys.reduce((n,k)=>n+(verseRead[k]||[]).length, 0);
  const bookSet = new Set([...verseKeys, ...doneKeys].map(k => k.split(':')[0]));

  if($('sDone')) $('sDone').textContent = doneKeys.length;
  if($('sPct')) $('sPct').textContent = pct + '%';
  if($('sNotes')) $('sNotes').textContent = (typeof notes!=='undefined'&&notes)?notes.length:0;
  if($('sVerses')) $('sVerses').textContent = verseCount;
  if($('sChapters')) $('sChapters').textContent = doneKeys.length;
  if($('sBooks')) $('sBooks').textContent = bookSet.size;

  let cumDone = [];
  try{ cumDone = Object.values(cumulativeReading||{}).filter(r=>r&&r.done); }catch(e){ cumDone=[]; }
  const uniqueKeys = new Set(cumDone.map(r=>r.key));
  if($('sCumPlanCh')) $('sCumPlanCh').textContent = cumDone.length;
  if($('sCumUnique')) $('sCumUnique').textContent = uniqueKeys.size;

  if($('overallRing')) $('overallRing').style.setProperty('--pct', String(pct));
  if($('overallRingCaption')) $('overallRingCaption').textContent = doneKeys.length + ' / ' + total + '장';

  // 구약·신약 텍스트 바 (차트와 병행)
  let otD=0, otT=0, ntD=0, ntT=0;
  for(let bi=0; bi<books.length; bi++){
    const n=books[bi][2];
    if(bi<46) otT+=n; else ntT+=n;
    for(let c=1;c<=n;c++){
      if(chapterRead[verseKey(bi,c)]){
        if(bi<46) otD++; else ntD++;
      }
    }
  }
  const otP = otT?Math.round(100*otD/otT):0;
  const ntP = ntT?Math.round(100*ntD/ntT):0;
  if($('testamentProgress')){
    $('testamentProgress').innerHTML =
      '<div class="stats-bar-block">'+
        '<div class="row justify-between"><span><b>구약</b></span><span class="muted">'+otD+' / '+otT+'장 · '+otP+'%</span></div>'+
        '<div class="progress" role="progressbar" aria-valuenow="'+otP+'" aria-valuemin="0" aria-valuemax="100" aria-label="구약 '+otP+'%"><span data-pct="'+otP+'" class="progress-ot"></span></div>'+
      '</div>'+
      '<div class="stats-bar-block">'+
        '<div class="row justify-between"><span><b>신약</b></span><span class="muted">'+ntD+' / '+ntT+'장 · '+ntP+'%</span></div>'+
        '<div class="progress" role="progressbar" aria-valuenow="'+ntP+'" aria-valuemin="0" aria-valuemax="100" aria-label="신약 '+ntP+'%"><span data-pct="'+ntP+'" class="progress-nt"></span></div>'+
      '</div>';
  }

  // 책별 장·절 상세
  const chKeys = doneKeys;
  const bset = [...new Set([...verseKeys, ...doneKeys].map(k=>+k.split(':')[0]))]
    .filter(b=>b>=0&&b<books.length).sort((a,b)=>a-b);
  const rows = bset.map(b=>{
    const d = chKeys.filter(k=>k.startsWith(b+':')).length;
    const t = books[b][2];
    const v = verseKeys.filter(k=>k.startsWith(b+':')).reduce((n,k)=>n+(verseRead[k]||[]).length,0);
    let known=0, all=true;
    for(let c=1;c<=t;c++){ const x=verseTotal[verseKey(b,c)]; if(x) known+=x; else all=false; }
    return '<div class="m-10-0"><b>'+safe(books[b][0])+'</b> · '+d+' / '+t+unit(b)+' · '+v+(all?' / '+known:'')+'절'+
      '<div class="progress"><span data-pct="'+Math.round(d/t*100)+'" class="progress-fill"></span></div></div>';
  }).join('');
  const detail = verseKeys.sort((a,b)=>{
    const [ab,ac]=a.split(':').map(Number), [bb,bc]=b.split(':').map(Number);
    return ab-bb||ac-bc;
  }).map(k=>{
    const [b,c]=k.split(':').map(Number);
    return '<div>'+safe(books[b][0])+' '+c+unit(b)+': '+(verseRead[k]||[]).slice().sort((a,b)=>a-b).join(', ')+'절'+(chapterRead[k]?' · 완료':'')+'</div>';
  }).join('');
  if($('verseHistory')){
    $('verseHistory').innerHTML = rows
      ? rows+'<details class="mt-8"><summary>장별 상세 보기</summary>'+detail+'</details>'
      : '아직 장·절 통독 기록이 없습니다.';
  }
}


// ===== [확장 1] 밀린 분량 처리 =====
/** 오늘이 계획의 몇 일차인지 (종료일 이후에는 p.days를 넘을 수 있음) */
/** 오늘 이전 일정인데 아직 읽지 않았고, 건너뛰기도 하지 않은 분량 */
/** '다시 배분' 방식의 오늘 분량: 안 읽은 장을 남은 일수로 나누고, 그날 하루는 고정 */


/* init form values & first paint */
$('hideNotes').checked=store.hideNotes==='1';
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
