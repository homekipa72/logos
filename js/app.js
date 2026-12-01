/* storage: /js/storage.js */
/* 정적 데이터: /js/data.js */
// Remove legacy reading memo widget keys once; shared notes are kept.
['quick','quickReflect','quickNotes_v1','readingMemo_v1'].forEach(k=>store.removeItem(k));
let planType=store.planType||'all';
let customPeriodSet=jget('customPeriods',[1,2,3,4,5,6,7,8,9,10,11,12],Array.isArray);
let customBookSet=jget('customBooks',null);
if(!Array.isArray(customBookSet)) customBookSet=[...Array(books.length).keys()];
// 저장된 통독 계획 (최대 4개)
let savedPlans=[];
try{ savedPlans=JSON.parse(store.savedPlans||'[]'); if(!Array.isArray(savedPlans)) savedPlans=[]; }catch(e){ savedPlans=[]; }
// 구버전 단일 계획 마이그레이션
if(!savedPlans.length && store.planType && store.start){
  savedPlans=[{
    id:'p'+Date.now(),
    name:({all:'전체통독',ot:'구약',nt:'신약',chrono:'연대순',psalms:'시편',gospels:'복음서',custom:'시대 선택',customBooks:'개별 선택'})[store.planType]||'통독',
    planType:store.planType,
    days:+store.days||365,
    start:store.start,
    customPeriodSet:jget('customPeriods',[1,2,3,4,5,6,7,8,9,10,11,12],Array.isArray),
    customBookSet:jget('customBooks',null)
  }];
  if(!Array.isArray(savedPlans[0].customBookSet)) savedPlans[0].customBookSet=[...Array(books.length).keys()];
  store.savedPlans=JSON.stringify(savedPlans);
}
if(savedPlans.length>4){ savedPlans=savedPlans.slice(0,4); store.savedPlans=JSON.stringify(savedPlans); }
let planSkipSundays=false; // 기간 설정: 주일 제외 배분
let planCalendarDays=365; // 주일 제외 전 전체 달력 일수
function persistPlans(){ store.savedPlans=JSON.stringify(savedPlans); }
let completedPlans=jget('completedPlans_v1',[],Array.isArray);
function persistCompletedPlans(){store.completedPlans_v1=JSON.stringify(completedPlans)}
let verseShelf=jget('verseShelf_v1',[],Array.isArray);
function persistVerseShelf(){store.verseShelf_v1=JSON.stringify(verseShelf)}
function archiveIfComplete(id){const p=savedPlans.find(x=>x.id===id);if(!p)return;const pr=planProgress(p);if(pr.total&&pr.done===pr.total){if(!completedPlans.some(x=>x.id===id)){completedPlans.push({...p,completedAt:new Date().toISOString()});persistCompletedPlans()}savedPlans=savedPlans.filter(x=>x.id!==id);persistPlans();if(activePlanId===id)setActivePlan(savedPlans[0]?.id||'')}}
function recoverCompletedPlans(){savedPlans.slice().forEach(p=>archiveIfComplete(p.id))}

let activePlanId=store.activePlanId||'';
let editingPlanId='';
let editingPlanSnapshot=null;
let lastReadByPlan={};
try{ lastReadByPlan=JSON.parse(store.lastReadByPlan||'{}')||{}; }catch(e){ lastReadByPlan={}; }
function persistLastRead(){ store.lastReadByPlan=JSON.stringify(lastReadByPlan); }
let activeReadPlanId='';
let planReadingState={};
try{planReadingState=JSON.parse(store.planReadingState_v1||'{}')||{}}catch(e){planReadingState={}}
function savePlanReadingState(){store.planReadingState_v1=JSON.stringify(planReadingState)}
let cumulativeReading={};try{cumulativeReading=JSON.parse(store.cumulativeReading_v1||'{}')||{}}catch(e){cumulativeReading={}}
function persistCumulativeReading(){store.cumulativeReading_v1=JSON.stringify(cumulativeReading)}
function recordCumulative(id,key,verses){if(!id)return;const uid=String(id)+'|'+String(key);const prior=cumulativeReading[uid]||{planId:String(id),key:String(key)};prior.verses=Array.isArray(verses)?[...new Set(verses)].sort((a,b)=>a-b):(prior.verses||[]);prior.done=!!(planState(id).chapters[key]);prior.updatedAt=new Date().toISOString();if(prior.done||prior.verses.length||cumulativeReading[uid])cumulativeReading[uid]=prior;persistCumulativeReading()}
function backfillCumulative(){for(const [id,st] of Object.entries(planReadingState)){for(const key of new Set([...Object.keys(st.chapters||{}),...Object.keys(st.verses||{})]))recordCumulative(id,key,st.verses&&st.verses[key])}}
function planState(id){if(!id)return null;if(!planReadingState[id])planReadingState[id]={chapters:{},verses:{}};const st=planReadingState[id];if(!st.chapters)st.chapters={};if(!st.verses)st.verses={};return st}
function planChapterDone(id,key){const st=planReadingState[id];return !!(st&&st.chapters&&st.chapters[key])}
function planVerseMarks(id,key){const st=planReadingState[id];return st&&st.verses&&Array.isArray(st.verses[key])?st.verses[key]:[]}
function setPlanChapterDone(id,key,done,verseNumbers){if(!id)return;const st=planState(id);if(done)st.chapters[key]=true;else delete st.chapters[key];if(Array.isArray(verseNumbers)){if(verseNumbers.length)st.verses[key]=verseNumbers;else delete st.verses[key]}else if(!done)delete st.verses[key];savePlanReadingState();recordCumulative(id,key,st.verses[key]||[]);if(done)setTimeout(()=>{archiveIfComplete(id);dashboard();renderSavedPlans()},0)}
function togglePlanVerse(id,key,verseNo){const st=planState(id);let arr=Array.isArray(st.verses[key])?st.verses[key]:[];if(st.chapters[key]&&currentVerses.length)arr=currentVerses.map(v=>v.n);st.verses[key]=arr.includes(verseNo)?arr.filter(n=>n!==verseNo):[...arr,verseNo].sort((a,b)=>a-b);if(currentVerses.length&&st.verses[key].length===currentVerses.length)st.chapters[key]=true;else delete st.chapters[key];if(!st.verses[key].length)delete st.verses[key];savePlanReadingState();recordCumulative(id,key,st.verses[key]||[]);if(st.chapters[key])setTimeout(()=>{archiveIfComplete(id);dashboard();renderSavedPlans();renderCompletedPlans()},0)}

function setActivePlan(id){
  activePlanId=id||'';
  store.activePlanId=activePlanId;
}
function getActivePlan(){
  if(!savedPlans.length) return null;
  let p=savedPlans.find(x=>x.id===activePlanId);
  if(!p) p=savedPlans[0];
  return p;
}
function rememberLastRead(bi, ch, planId){
  const pid=planId||activeReadPlanId;
  if(!pid) return;
  lastReadByPlan[pid]={book:+bi, chapter:+ch, at:new Date().toISOString()};
  persistLastRead();
}

function planPaceMode(p){ return (p && p.paceMode)==='flexible'?'flexible':'fixed'; }
function adjustFlexiblePlan(p){
  if(!p || planPaceMode(p)!=='flexible') return null;
  return flexibleScheduleState(p);
}


function planOtNtProgress(p){
  const seq=buildSeqForPlan(p);
  let otT=0,otD=0,ntT=0,ntD=0;
  for(const it of seq){
    const bi=+it.book;
    const key=verseKey(it.book,it.chapter);
    const done=planChapterDone(p.id,key);
    if(bi<46){ otT++; if(done) otD++; }
    else { ntT++; if(done) ntD++; }
  }
  return {
    otT,otD,ntT,ntD,
    otP: otT?Math.round(otD/otT*100):0,
    ntP: ntT?Math.round(ntD/ntT*100):0
  };
}

function planProgress(p){
  const seq=buildSeqForPlan(p);
  let done=0;
  for(const it of seq) if(planChapterDone(p.id,verseKey(it.book,it.chapter))) done++;
  const pct=seq.length?Math.round(done/seq.length*100):0;
  const day=dayIndexForPlan(p);
  const start=new Date((p.start||'')+'T00:00:00');
  const flex=planPaceMode(p)==='flexible'?flexibleScheduleState(p,seq):{extension:0};
  const spanDays=p.skipSundays ? (p.calendarDays||365) : (p.days||1);
  const baseEnd=new Date(start); baseEnd.setDate(baseEnd.getDate()+spanDays-1);
  const baseEndStr=isNaN(baseEnd.getTime())?'':baseEnd.toISOString().slice(0,10);
  const end=new Date(baseEnd);
  let extension=flex.extension||0;
  while(extension>0){end.setDate(end.getDate()+1);if(!p.skipSundays||end.getDay()!==0)extension--;}
  const endStr=isNaN(end.getTime())?'':end.toISOString().slice(0,10);
  const today=new Date(); today.setHours(0,0,0,0);
  let status='진행 중';
  const elapsedCalendarDays=isNaN(start.getTime())?0:Math.floor((today-start)/86400000)+1;
  const expired=!isNaN(end.getTime())&&today>end;
  if(!isNaN(start.getTime()) && today<start) status='시작 전';
  else if(seq.length>0 && done>=seq.length) status='완료';
  else if(expired) status='기간 종료 · 미완료';
  else if(pct===0) status='시작 가능';
  else status='진행 중 · '+day+'일차';
  const backlog=backlogForPlan(p,seq);
  const skk=p.skipped||{};
  let skipped=0;
  for(const it of seq){ const k=verseKey(it.book,it.chapter); if(skk[k]&&!planChapterDone(p.id,k)) skipped++; }
  return {seq, done, total:seq.length, pct, day, endStr, baseEndStr, extensionDays:flex.extension||0, status, backlog, skipped};
}

function buildSeqForPlan(p){
  const prev={planType, customPeriodSet, customBookSet};
  planType=p.planType;
  customPeriodSet=p.customPeriodSet||[1,2,3,4,5,6,7,8,9,10,11,12];
  customBookSet=Array.isArray(p.customBookSet)?p.customBookSet:[...Array(books.length).keys()];
  rebuildPlanSeq();
  const seq=planSeq.slice();
  planType=prev.planType; customPeriodSet=prev.customPeriodSet; customBookSet=prev.customBookSet;
  rebuildPlanSeq();
  return seq;
}
function chaptersInSavedPlans(){
  const set=new Set();
  for(const p of savedPlans){
    const seq=buildSeqForPlan(p);
    for(const it of seq) set.add(verseKey(it.book,it.chapter));
  }
  return set;
}
function countNonSundays(startStr, calendarDays){
  let count=0;
  const d=new Date(startStr+'T00:00:00');
  if(isNaN(d.getTime())) return Math.max(1, calendarDays - Math.floor(calendarDays/7));
  for(let i=0;i<calendarDays;i++){
    if(d.getDay()!==0) count++;
    d.setDate(d.getDate()+1);
  }
  return Math.max(1, count);
}
/** 시작일~기준일(포함) 사이 주일을 제외한 읽기 일수 */
function countReadingDaysElapsed(startStr, untilDate, skipSundays){
  const s=new Date(startStr+'T00:00:00');
  const t=new Date(untilDate); t.setHours(0,0,0,0);
  if(isNaN(s.getTime()) || t<s) return 0;
  let count=0;
  const cur=new Date(s);
  while(cur<=t){
    if(!skipSundays || cur.getDay()!==0) count++;
    cur.setDate(cur.getDate()+1);
  }
  return count;
}
function rawPlanReadingDay(p,atDate){
  const t=new Date(atDate||Date.now());t.setHours(0,0,0,0);
  const startStr=p.start||start;
  if(p.skipSundays)return countReadingDaysElapsed(startStr,t,true);
  const s=new Date(startStr+'T00:00:00');
  return isNaN(s.getTime())?0:Math.floor((t-s)/86400000)+1;
}
function flexibleScheduleState(p,seq){
  const totalDays=Math.max(1,+p.days||1),seqItems=seq||buildSeqForPlan(p),raw=Math.max(1,rawPlanReadingDay(p));
  if(planPaceMode(p)!=='flexible'||!seqItems.length)return {day:Math.min(raw,totalDays),extension:0,baseDays:totalDays};
  const upto=Math.min(raw,totalDays),sk=p.skipped||{};let firstIncomplete=0;
  for(let d=1;d<=upto&&!firstIncomplete;d++){
    const {a,z}=chapterRangeForDay(d,seqItems.length,totalDays);
    for(let i=a;i<z;i++){
      const it=seqItems[i],key=verseKey(it.book,it.chapter);
      if(!planChapterDone(p.id,key)&&!sk[key]){firstIncomplete=d;break;}
    }
  }
  const day=firstIncomplete||Math.min(raw,totalDays);
  return {day,extension:Math.max(0,raw-day),baseDays:totalDays};
}
function dayIndexForPlan(p){
  const t=new Date();t.setHours(0,0,0,0);
  if(planPaceMode(p)==='flexible')return flexibleScheduleState(p).day;
  let d=rawPlanReadingDay(p);
  if(d<1)d=1;
  if(d>p.days)d=p.days;
  return d;
}
function chapterRangeForDay(day,total,days){
  const count=Math.max(0,Number(total)||0), span=Math.max(1,Number(days)||1), d=Math.max(1,Math.min(span,Number(day)||1));
  return {a:Math.floor((d-1)*count/span),z:Math.floor(d*count/span)};
}
function todayItemsForPlan(p){
  const seq=buildSeqForPlan(p);
  const total=seq.length;
  if(!total||!p.days) return [];
  // 주일 제외 계획: 일요일에는 배정 없음
  if(p.skipSundays){
    const t=new Date(); t.setHours(0,0,0,0);
    if(t.getDay()===0) return [];
  }
  const mk=it=>{
    const key=verseKey(it.book,it.chapter);
    return {planId:p.id, planName:p.name, book:it.book, chapter:it.chapter, period:it.period||0,
      key, done:planChapterDone(p.id,key), label:chLabel(it.book,it.chapter)};
  };
  // 밀리면 남은 기간에 다시 배분하는 방식
  if(p.catchUp==='follow') return followItemsForPlan(p,seq).map(mk);
  const day=dayIndexForPlan(p);
  const {a,z}=chapterRangeForDay(day,total,p.days);
  const items=[];
  for(let i=a;i<Math.min(z,total);i++) items.push(mk(seq[i]));
  return items;
}
// 시대별 포함 성경 안내 (표시용)
const periodBookLabels={
  1:'창세기 1–11장',
  2:'창세기 12–50장',
  3:'탈출기',
  4:'민수기',
  5:'여호수아기 · 판관기',
  6:'사무엘기 · 열왕기 상권 1–11장',
  7:'열왕기 상권 12장 – 열왕기 하권 16장',
  8:'열왕기 하권 17–25장',
  9:'에즈라기 · 느헤미야기',
  10:'마카베오기 상·하권',
  11:'루카 복음서',
  12:'사도행전'
};

let planSeq=[]; // [{book,chapter,period}, ...]
function rebuildPlanSeq(){
  planSeq=[];
  const useChronoRanges = (planType==='chrono'||planType==='custom');
  if(useChronoRanges){
    const allow = planType==='custom' ? new Set(customPeriodSet.map(Number)) : null;
    for(const [bi,from,to,pid] of chronoRanges){
      if(allow && !allow.has(pid)) continue;
      const maxC=books[bi][2];
      for(let c=from;c<=Math.min(to,maxC);c++) planSeq.push({book:bi,chapter:c,period:pid});
    }
  } else {
    let idxs;
    if(planType==='ot') idxs=[...Array(46).keys()];
    else if(planType==='nt') idxs=[...Array(27).keys()].map(i=>i+46);
    else if(planType==='psalms') idxs=[22];
    else if(planType==='gospels') idxs=[46,47,48,49];
    else if(planType==='customBooks') idxs=customBookSet.slice().map(Number).filter(bi=>bi>=0&&bi<books.length).sort((a,b)=>a-b);
    else idxs=[...Array(books.length).keys()];
    if(planType==='customBooks' && !idxs.length) idxs=[0]; // 최소 1권 방지용 폴백 없음 — 빈 계획 허용하되 preview 대비
    for(const bi of idxs){
      const n=books[bi][2];
      for(let c=1;c<=n;c++) planSeq.push({book:bi,chapter:c,period:0});
    }
  }
}
rebuildPlanSeq();
let notes=jget('notes',[],Array.isArray),days=+(store.days||365),start=store.start||new Date().toISOString().slice(0,10);
let verseTotal=jget('verseTotal_v1',{},isPlainObj);let verseRead=jget('verseRead_v1',{},isPlainObj),chapterRead=jget('chapterRead_v1',{},isPlainObj),selectedBook=0,selectedChapter=1,currentVerses=[],chapterCache={};
if(store.planReadingMigrated_v1!=='1'){const legacyPlan=savedPlans.find(p=>p.id===activePlanId)||savedPlans[0];if(legacyPlan&&Object.keys(chapterRead).length){planReadingState[legacyPlan.id]={chapters:{...chapterRead},verses:{...verseRead}};savePlanReadingState()}store.planReadingMigrated_v1='1'}
backfillCumulative();
// 새로고침 직전에 통독 완료 처리가 발생해 setTimeout이 실행되지 못한 경우,
// 저장된 진도를 기준으로 완료 계획을 복구합니다. archiveIfComplete는 중복 이력도 방지합니다.
recoverCompletedPlans();
try{ if(typeof normalizeNotes==='function') normalizeNotes(); }catch(e){}
$('today').textContent=new Date().toLocaleDateString('ko-KR',{year:'numeric',month:'long',day:'numeric',weekday:'long'});
$('days').value=days;$('start').value=start;$('ndate').value=new Date().toISOString().slice(0,10);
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


function maybeShowOnboard(){
  if(store.onboardDone_v1==='1') return;
  const m=$('onboardModal'); if(m) m.classList.remove('hidden');
}
function finishOnboard(target){
  store.onboardDone_v1='1';
  const m=$('onboardModal'); if(m) m.classList.add('hidden');
  if(target&&target!=='home') view(target);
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
    shareBadge: function(){ shareBadge(); },
    openAccount: function(){ if(window.cloudAccount) cloudAccount.openAccount(); },
    closeAccount: function(){ if(window.cloudAccount) cloudAccount.closeAccount(); },
    finishOnboard: function(el){ finishOnboard(el.dataset.arg || 'home'); },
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

function db(){return new Promise((ok,no)=>{let r=indexedDB.open('logos-bible',1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('chapters'))r.result.createObjectStore('chapters')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
async function cacheGet(key){try{let d=await db();return await new Promise((ok,no)=>{let r=d.transaction('chapters').objectStore('chapters').get(key);r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}catch(e){return null}}
async function cachePut(key,value){try{let d=await db();return await new Promise((ok,no)=>{let t=d.transaction('chapters','readwrite');t.objectStore('chapters').put(value,key);t.oncomplete=ok;t.onerror=()=>no(t.error);t.onabort=()=>no(t.error)})}catch(e){return null}}
function applyTextStyle(){
  const el=$('bibleText'); if(!el) return;
  const ff=$('fontFamily');
  const fs=$('fontSize');
  const lh=$('lineHeight');
  // 설정 셀렉트가 없으면 store 값 사용
  const family=(ff&&ff.value)||store.fontFamily||'Georgia, "Noto Serif KR", serif';
  const size=(fs&&fs.value)||store.fontSize||'18';
  const height=(lh&&lh.value)||store.lineHeight||'1.7';
  el.style.fontFamily=family;
  el.style.fontSize=size+'px';
  el.style.lineHeight=height;
  if(ff) store.fontFamily=ff.value;
  if(fs) store.fontSize=fs.value;
  if(lh) store.lineHeight=lh.value;
  // 툴바 표시 동기화
  const tip=$('readTypeBar');
  if(tip) tip.setAttribute('data-font', size+'px');
}
(function initReadingStyle(){
  const setSel=(id,v,def)=>{const el=$(id);el.value=v;if(el.value!==String(v))el.value=def;};
  setSel('fontFamily',store.fontFamily||"'Noto Serif KR',serif","'Noto Serif KR',serif");
  setSel('fontSize',store.fontSize||'18','18');
  setSel('lineHeight',store.lineHeight||'2.05','2.05');
  applyTextStyle();
})();

function exitReading(target){
  activeReadPlanId='';
  view(target==='plan'?'plan':'home');
}
function getActiveReadPlan(){
  if(!activeReadPlanId) return null;
  return savedPlans.find(x=>x.id===activeReadPlanId)||null;
}
function getActiveReadSeq(){
  const p=getActiveReadPlan();
  if(!p) return null;
  try{ return buildSeqForPlan(p); }catch(e){ return null; }
}
function booksInReadScope(){
  const seq=getActiveReadSeq();
  if(!seq||!seq.length) return books.map((_,i)=>i);
  return [...new Set(seq.map(it=>+it.book))].filter(bi=>bi>=0&&bi<books.length).sort((a,b)=>a-b);
}
function chaptersInReadScope(bi){
  const seq=getActiveReadSeq();
  if(!seq||!seq.length) return Array.from({length:books[bi][2]},(_,i)=>i+1);
  const ch=[...new Set(seq.filter(it=>+it.book===+bi).map(it=>+it.chapter))].filter(c=>c>=1).sort((a,b)=>a-b);
  return ch.length?ch:Array.from({length:books[bi][2]},(_,i)=>i+1);
}
function refreshReadBookSelect(keepSelection){
  const el=$('verseBook'); if(!el) return;
  const scope=booksInReadScope();
  const prev=keepSelection?selectedBook:+el.value;
  el.innerHTML=scope.map(n=>'<option value="'+n+'">'+books[n][0]+'</option>').join('');
  let next=scope.includes(prev)?prev:(scope[0]??0);
  selectedBook=next;
  el.value=String(next);
  const hint=$('readScopeHint');
  if(hint){
    const p=getActiveReadPlan();
    hint.textContent=p
      ?('「'+p.name+'」 계획 범위의 책·장만 선택할 수 있습니다.')
      :'통독 계획에서 성경 읽기를 시작하면 해당 계획 범위만 표시됩니다.';
  }
}
function refreshReadChapterSelect(preferCh){
  const countList=chaptersInReadScope(selectedBook);
  const u=unit(selectedBook);
  if($('chapterUnitLabel')) $('chapterUnitLabel').childNodes[0].textContent=u+' ';
  $('verseChapter').innerHTML=countList.map(c=>'<option value="'+c+'">'+c+u+'</option>').join('');
  let ch=preferCh!=null?+preferCh:selectedChapter;
  if(!countList.includes(ch)) ch=countList[0]||1;
  selectedChapter=ch;
  $('verseChapter').value=String(ch);
  if($('btnPrevCh')){$('btnPrevCh').textContent='이전 '+u;$('btnNextCh').textContent='다음 '+u;$('btnMarkCh').textContent='이 '+u+' 완료'}
}

function selectBook(index){
  const scope=booksInReadScope();
  let bi=+index;
  if(!scope.includes(bi)) bi=scope[0]??0;
  selectedBook=bi;
  if($('verseBook')) $('verseBook').value=String(bi);
  refreshReadChapterSelect(chaptersInReadScope(bi)[0]);
  loadChapter(false);
}

function selectChapter(ch){
  let c=+ch;
  if(!Number.isFinite(c)||c<1) c=1;
  const max=books[selectedBook]?books[selectedBook][2]:1;
  if(c>max) c=max;
  try{
    const scope=chaptersInReadScope(selectedBook);
    if(scope&&scope.length && scope.indexOf(c)<0){
      let best=scope[0], dist=Math.abs(best-c);
      for(const x of scope){ const d=Math.abs(x-c); if(d<dist){ best=x; dist=d; } }
      c=best;
    }
  }catch(e){}
  try{ saveReadScrollPos(); }catch(e){}
  selectedChapter=c;
  if($('verseChapter')) $('verseChapter').value=String(c);
  rememberLastRead(selectedBook,selectedChapter);
  const p=loadChapter(false);
  if(p&&p.then) p.then(function(){ try{ restoreReadScrollPos(); }catch(e){} }).catch(function(){});
  try{ updateChapterGridFoldMeta(); }catch(e){}
}
function moveChapter(delta){
  const seq=getActiveReadSeq();
  if(seq&&seq.length){
    let idx=seq.findIndex(it=>+it.book===+selectedBook&&+it.chapter===+selectedChapter);
    if(idx<0){
      // nearest
      idx=seq.findIndex(it=>+it.book===+selectedBook);
      if(idx<0) idx=0;
    }
    const next=idx+delta;
    if(next<0||next>=seq.length) return;
    const it=seq[next];
    selectedBook=+it.book; selectedChapter=+it.chapter;
    refreshReadBookSelect(true);
    refreshReadChapterSelect(selectedChapter);
    rememberLastRead(selectedBook,selectedChapter);
    loadChapter(false);
    return;
  }
  let c=selectedChapter+delta,b=selectedBook;
  if(c<1){if(b===0)return;b--;c=books[b][2]}
  else if(c>books[b][2]){if(b===books.length-1)return;b++;c=1}
  selectedBook=b;selectedChapter=c;
  refreshReadBookSelect(true);
  refreshReadChapterSelect(c);
  rememberLastRead(b,c);loadChapter(false);
}
function verseKey(b,c){return b+':'+c}
function saveVerseData(){store.verseRead_v1=JSON.stringify(verseRead);store.chapterRead_v1=JSON.stringify(chapterRead);if(periodChart||otChart||ntChart||bookChart)updateCharts();if($('todayList'))renderTodayList()}
function htmlToText(root){let out='';const blocks=new Set(['ADDRESS','ARTICLE','ASIDE','BLOCKQUOTE','BR','DD','DIV','DL','DT','H1','H2','H3','H4','LI','OL','P','SECTION','SPAN','TABLE','TR','UL']);function walk(node){if(node.nodeType===3){out+=node.nodeValue;return}if(node.nodeType!==1)return;const tag=node.tagName;if(tag==='SCRIPT'||tag==='STYLE'||tag==='NOSCRIPT')return;if(blocks.has(tag))out+='\n';for(const child of node.childNodes)walk(child);if(blocks.has(tag))out+='\n'}walk(root);return out.replace(/\n{3,}/g,'\n\n')}
function extractVerses(html,bi=selectedBook,ch=selectedChapter){
  const doc=new DOMParser().parseFromString(html,'text/html');
  const text=htmlToText(doc.body).replace(/\r/g,'').replace(/\u00a0/g,' ');
  const headingMatch=LogosVerses.findHeading(text,books[bi][0],ch);
  // 본문 영역에서 절 번호와 절 내용을 함께 읽어 메뉴나 소제목이 섞이지 않도록 합니다.
  const content=doc.querySelector('#bibleContents');
  if(content){
    const parsed=Array.from(content.children).map(row=>{
      const number=row.querySelector('.col-1 .highlight');
      const words=row.querySelector('.col-11');
      const label=number&&number.textContent.trim();
      if(!words||!/^\d{1,3}$/.test(label||''))return null;
      const verseText=htmlToText(words).replace(/\s+/g,' ').trim();
      return verseText?{n:+label,text:verseText}:null;
    }).filter(Boolean);
    if(parsed.length)return parsed;
  }
  // 이전 구조의 공식 페이지: 공통 모듈(js/extract-verses.js)의 텍스트 폴백을 사용합니다.
  return LogosVerses.parseVersesFromText(text,books[bi][0],ch);
}
async function loadChapter(force){copySel.clear();selectSel.clear();updateSelectBar();const b=books[selectedBook],key=b[3]+'/'+selectedChapter;$('verseBook').value=String(selectedBook);$('verseChapter').value=String(selectedChapter);$('chapterHeading').textContent=chLabel(selectedBook,selectedChapter);$('readerTitle').textContent=chLabel(selectedBook,selectedChapter);$('chapterStatus').textContent='본문 확인 중…';renderChapterGrid();try{let verses=!force?await cacheGet(key):null;if(!verses){const r=await fetch('/api/bible?book='+encodeURIComponent(b[3])+'&chapter='+selectedChapter);if(!r.ok)throw new Error('성경 본문 서버 응답 오류 ('+r.status+')');const html=await r.text();verses=extractVerses(html);await cachePut(key,verses)}currentVerses=verses;renderChapter();$('chapterStatus').textContent='본문 '+verses.length+'절 · '+(force?'공식 사이트에서 새로 가져와 저장했습니다.':'기기 저장본을 사용했습니다.')}catch(e){$('chapterStatus').textContent='본문을 불러오지 못했습니다: '+e.message;let cached=await cacheGet(key).catch(()=>null);if(cached){currentVerses=cached;renderChapter();$('chapterStatus').textContent='온라인 연결 실패 · 기기에 저장된 본문 '+cached.length+'절을 표시합니다.'}}}
function renderChapter(){ try{updateMarkButtons()}catch(e){} let key=verseKey(selectedBook,selectedChapter),marked=activeReadPlanId?(planChapterDone(activeReadPlanId,key)?currentVerses.map(v=>v.n):planVerseMarks(activeReadPlanId,key)):(verseRead[key]||[]);let host=$('bibleText');host.innerHTML='';currentVerses.forEach(v=>{let row=document.createElement('div');row.className='bible-verse'+(marked.includes(v.n)?' read':'')+(selectMode&&selectSel.has(v.n)?' sel':'');row.title=selectMode?'본문을 눌러 구절을 선택/해제':'본문을 누르면 읽음 표시가 바뀝니다';let num=document.createElement('span');num.className='num';num.textContent=v.n;let words=document.createElement('span');words.className='words';words.innerHTML=fmtVerse(v.text);row.append(num,words);row.onclick=()=>selectMode?toggleSelectVerse(v.n):toggleVerse(v.n);host.appendChild(row)});let chapterDone=activeReadPlanId?planChapterDone(activeReadPlanId,key):!!chapterRead[key];$('chapterProgress').textContent=chLabel(selectedBook,selectedChapter)+' · '+marked.length+'/'+currentVerses.length+'절 읽음'+(chapterDone?' · 완료':'');if(currentVerses.length&&verseTotal[key]!==currentVerses.length){verseTotal[key]=currentVerses.length;saveTotals()}renderChapterGrid();applyTextStyle();dashboard();
  try{
    const pct=currentVerses.length?Math.round(100*marked.length/currentVerses.length):0;
    const bar=$('readChProgressBar');
    if(bar){
      bar.setAttribute('aria-valuenow',String(pct));
      bar.setAttribute('aria-label','이 장 읽음 '+pct+'%');
      const span=bar.querySelector('span'); if(span) span.style.width=pct+'%';
      bar.classList.toggle('is-done', !!chapterDone);
    }
    const meta=$('readSelectSummaryMeta');
    if(meta) meta.textContent=chLabel(selectedBook,selectedChapter)+(chapterDone?' · 완료':' · '+marked.length+'/'+currentVerses.length+'절');
  }catch(e){}
}
function saveTotals(){try{store.verseTotal_v1=JSON.stringify(verseTotal)}catch(e){}}
function chStatus(b,c){let k=verseKey(b,c),done=activeReadPlanId?planChapterDone(activeReadPlanId,k):chapterRead[k],marks=activeReadPlanId?planVerseMarks(activeReadPlanId,k):(verseRead[k]||[]);return done?'done':(marks.length?'part':'todo')}
function renderChapterGrid(){
  const el=$('chapterGrid'); if(!el) return;
  let list=[];
  try{ list=chaptersInReadScope(selectedBook)||[]; }catch(e){ list=[]; }
  if(!list.length){
    const n=books[selectedBook]?books[selectedBook][2]:0;
    list=Array.from({length:n},(_,i)=>i+1);
  }
  el.innerHTML=list.map(c=>{
    const st=chStatus(selectedBook,c);
    const state=st==='done'?'완료':(st==='part'?'일부 읽음':'미완료');
    const sel=(+c===+selectedChapter)?' selected':'';
    return '<button type="button" class="ch-btn '+st+sel+'" data-ch="'+c+'"'+
      ' data-action="openChapterDetail" data-chapter="'+c+'"'+
      ' aria-label="'+c+unit(selectedBook)+' · '+state+(+c===+selectedChapter?' · 선택됨':'')+'"'+
      ' title="'+c+unit(selectedBook)+' · '+state+' · 클릭하여 본문 보기">'+c+'</button>';
  }).join('');
  try{ updateChapterGridFoldMeta(); }catch(e){}
}
function jumpToFirstUnread(){
  const n=books[selectedBook][2];
  let target=null;
  for(let c=1;c<=n;c++){
    if(chStatus(selectedBook,c)!=='done'){ target=c; break; }
  }
  if(target==null){
    if(typeof toast==='function') toast('이 책은 모두 완료했습니다.');
    return;
  }
  openChapterDetail(target);
  if(typeof toast==='function') toast(chLabel(selectedBook,target)+'로 이동합니다.');
}

/* read-scroll-pos */
function readScrollKey(){
  return 'readScroll:'+selectedBook+':'+selectedChapter+(activeReadPlanId?':'+activeReadPlanId:'');
}
function saveReadScrollPos(){
  try{
    const host=$('bibleText');
    if(!host) return;
    const y=window.scrollY||document.documentElement.scrollTop||0;
    const map=JSON.parse(store.readScrollMap_v1||'{}');
    map[readScrollKey()]=y;
    // keep map small
    const keys=Object.keys(map);
    if(keys.length>40){
      keys.slice(0, keys.length-40).forEach(k=>delete map[k]);
    }
    store.readScrollMap_v1=JSON.stringify(map);
  }catch(e){}
}
function restoreReadScrollPos(){
  try{
    const map=JSON.parse(store.readScrollMap_v1||'{}');
    const y=map[readScrollKey()];
    if(typeof y==='number'&&y>=0){
      requestAnimationFrame(()=>{ window.scrollTo(0, y); });
    }
  }catch(e){}
}

function openChapterDetail(c, opts){
  opts=opts||{};
  c=+c;
  if(!Number.isFinite(c)||c<1) return;
  const max=books[selectedBook]?books[selectedBook][2]:0;
  if(c>max) return;
  try{ saveReadScrollPos(); }catch(e){}
  selectedChapter=c;
  if($('verseChapter')){
    const sel=$('verseChapter');
    const has=[...sel.options].some(o=>+o.value===c);
    if(has) sel.value=String(c);
  }
  rememberLastRead(selectedBook, selectedChapter);
  loadChapter(false).then(function(){
    const host=$('chapterHeading')||$('bibleText');
    if(opts.restoreScroll){
      restoreReadScrollPos();
    } else if(host&&host.scrollIntoView){
      try{ host.scrollIntoView({behavior:'smooth', block:'start'}); }catch(e){ try{host.scrollIntoView(true);}catch(_){}}
    }
  }).catch(function(){});
  if($('chapterStatus')){
    const st=chStatus(selectedBook,c);
    const state=st==='done'?'완료':(st==='part'?'일부 읽음':'미완료');
    $('chapterStatus').textContent=chLabel(selectedBook,c)+' · '+state+' · 본문을 표시합니다.';
  }
  const meta=$('readSelectSummaryMeta');
  if(meta) meta.textContent=chLabel(selectedBook,c);
  // 장 선택 후 목록은 접어 본문에 집중
  const fold=$('chapterGridFold');
  if(fold) fold.open=false;
  updateChapterGridFoldMeta();
}
function updateChapterGridFoldMeta(){
  const meta=$('chapterGridFoldMeta');
  if(!meta) return;
  try{
    let list=[];
    try{ list=chaptersInReadScope(selectedBook)||[]; }catch(e){ list=[]; }
    if(!list.length){
      const n=books[selectedBook]?books[selectedBook][2]:0;
      list=Array.from({length:n},(_,i)=>i+1);
    }
    let done=0;
    for(const c of list){ if(chStatus(selectedBook,c)==='done') done++; }
    meta.textContent=done+'/'+list.length+' 완료 · 현재 '+selectedChapter+unit(selectedBook);
  }catch(e){ meta.textContent='펼쳐서 선택'; }
}
function fmtVerse(t){let h=safe(t),hide=store.hideNotes==='1';return h.replace(/(\d{1,3})\)/g,(m,d,off,str)=>{let p=str[off-1];if(!p||/[\s(\d]/.test(p))return m;return hide?'':'<sup class="fn">'+d+')</sup>'})}
function toggleNotes(){store.hideNotes=$('hideNotes').checked?'1':'0';renderChapter()}
async function prefetchBook(){let bi=selectedBook,b=books[bi],btn=$('prefetchBtn'),fail=0;btn.disabled=true;for(let c=1;c<=b[2];c++){$('chapterStatus').textContent=b[0]+' 내려받는 중… '+c+' / '+b[2]+unit(selectedBook);let key=b[3]+'/'+c;try{let v=await cacheGet(key);if(!v){let r=await fetch('/api/bible?book='+encodeURIComponent(b[3])+'&chapter='+c);if(!r.ok)throw new Error(r.status);v=extractVerses(await r.text(),bi,c);await cachePut(key,v);await new Promise(o=>setTimeout(o,300))}verseTotal[verseKey(bi,c)]=v.length}catch(e){fail++}}saveTotals();btn.disabled=false;$('chapterStatus').textContent=b[0]+' 내려받기 완료'+(fail?' · 실패 '+fail+unit(selectedBook)+' (다시 누르면 이어서 받습니다)':' · 오프라인에서도 읽을 수 있습니다.');renderChapter()}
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
function archivePlan(planId){const p=savedPlans.find(x=>x.id===planId);if(!p)return;const pr=planProgress(p);if(pr.total&&pr.done>=pr.total){if(!completedPlans.some(x=>x.id===p.id)){completedPlans.push({...p,completedAt:new Date().toISOString()});persistCompletedPlans()}savedPlans=savedPlans.filter(x=>x.id!==p.id);persistPlans();dashboard();renderCompletedPlans()}}
async function deleteCompletedPlan(id){if(!(await appConfirm('완료 기록을 영구 삭제할까요?','완료 기록 삭제')))return;completedPlans=completedPlans.filter(x=>x.id!==id);persistCompletedPlans();renderCompletedPlans()}
function renderCompletedPlans(){const el=$('completedPlansList');if(!el)return;el.innerHTML=completedPlans.length?completedPlans.slice().reverse().map(p=>{const pr=planProgress({...p,id:p.id});return '<article class="card"><b>'+safe(p.name)+'</b><div class="small muted">완료 '+new Date(p.completedAt).toLocaleDateString('ko-KR')+' · '+(p.start||'')+' · '+pr.done+'/'+pr.total+' ('+pr.pct+'%)</div><div class="row"><button class="alt" data-action="deleteCompletedPlan" data-plan-id="'+safe(p.id)+'">기록 삭제</button></div></article>'}).join(''):'<p class="small muted">완료한 통독 계획이 여기에 보관됩니다.</p>'}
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
function updateMarkButtons(){
  const key=verseKey(selectedBook,selectedChapter);
  const done=activeReadPlanId?planChapterDone(activeReadPlanId,key):!!chapterRead[key];
  const label=done?'완료 취소':'이 장 완료';
  const short=done?'취소':'완료';
  if($('btnMarkCh')) $('btnMarkCh').textContent=label;
  if($('btnMarkChDock')) $('btnMarkChDock').textContent=short;
}

let focusMode=false;
function toggleFocusMode(force){
  focusMode=typeof force==='boolean'?force:!focusMode;
  document.body.classList.toggle('focus-read', focusMode);
  const read=$('read');
  if(read) read.classList.toggle('is-focus', focusMode);
  const btn=$('focusModeBtn');
  if(btn){
    btn.textContent=focusMode?'선택 보이기':'본문 집중';
    btn.classList.toggle('on', focusMode);
  }
  const exitBtn=$('exitFocusBtn');
  if(exitBtn) exitBtn.classList.toggle('hidden', !focusMode);
  if(focusMode){
    const host=$('bibleText');
    if(host&&host.scrollIntoView){ try{ host.scrollIntoView({block:'start'}); }catch(e){} }
  }
}
function nudgeFont(dir){
  const sel=$('fontSize'); if(!sel) return;
  const opts=[...sel.options].map(o=>+o.value);
  let i=opts.indexOf(+sel.value);
  if(i<0) i=opts.indexOf(18);
  i=Math.max(0, Math.min(opts.length-1, i+dir));
  sel.value=String(opts[i]);
  applyTextStyle();
  if(typeof toast==='function') toast('글자 '+opts[i]+'px');
}
function cycleLineHeight(){
  const sel=$('lineHeight'); if(!sel) return;
  const opts=[...sel.options].map(o=>o.value);
  let i=opts.indexOf(sel.value);
  i=(i+1)%opts.length;
  sel.value=opts[i];
  applyTextStyle();
  if(typeof toast==='function') toast('줄 간격: '+sel.selectedOptions[0].textContent);
}
function afterChapterMarked(done){
  // 장 완료 시 본문 사이 안내 창(구절 묵상·오늘의 통독·닫기 등)은 표시하지 않고 토스트만 사용
  const bar=$('chapterCompleteBar');
  if(bar){
    bar.classList.add('hidden');
    bar.hidden=true;
    bar.innerHTML='';
  }
  if(!done) return;
  const seq=getActiveReadSeq&&getActiveReadSeq();
  let nextLabel='';
  if(seq&&seq.length){
    const idx=seq.findIndex(it=>+it.book===+selectedBook&&+it.chapter===+selectedChapter);
    if(idx>=0&&idx<seq.length-1){
      const n=seq[idx+1];
      nextLabel=chLabel(n.book,n.chapter);
    }
  } else {
    const max=books[selectedBook]?books[selectedBook][2]:0;
    if(selectedChapter<max){
      nextLabel=chLabel(selectedBook, selectedChapter+1);
    }
  }
  const msg='이 '+unit(selectedBook)+'을 완료했습니다.';
  if(typeof toast==='function') toast(msg+(nextLabel?' 다음: '+nextLabel:''));
}
function hideChapterCompleteBar(){
  const bar=$('chapterCompleteBar');
  if(!bar) return;
  bar.classList.add('hidden');
  bar.hidden=true;
  bar.innerHTML='';
}

function markChapter(){
  const key=verseKey(selectedBook,selectedChapter);
  if(activeReadPlanId){
    const done=!planChapterDone(activeReadPlanId,key);
    setPlanChapterDone(activeReadPlanId,key,done,done?currentVerses.map(v=>v.n):[]);if(done)setTimeout(()=>archivePlan(activeReadPlanId),0);
    rememberLastRead(selectedBook,selectedChapter,activeReadPlanId);
    // 누적·배지용 전역 장 기록도 함께 갱신
    if(done){ chapterRead[key]=true; if(currentVerses.length) verseRead[key]=currentVerses.map(v=>v.n); }
  } else {
    chapterRead[key]=!chapterRead[key];
    if(chapterRead[key]&&currentVerses.length) verseRead[key]=currentVerses.map(v=>v.n);
    rememberLastRead(selectedBook,selectedChapter);
  }
  saveVerseData();
  renderChapter();
  renderReadPlanPreview();
  updateMarkButtons();
  if($("homePlanList")) renderHomePlans();
  try{ checkBadgeAwards(); if($("badgeGrid")) renderBadges(); }catch(e){}
  try{
    const key=verseKey(selectedBook,selectedChapter);
    const nowDone=activeReadPlanId?planChapterDone(activeReadPlanId,key):!!chapterRead[key];
    afterChapterMarked(nowDone);
    if(activeReadPlanId){ const p=savedPlans.find(x=>x.id===activeReadPlanId); if(p&&planPaceMode(p)==='flexible'){ /* backlog checked on dashboard */ } }
  }catch(e){}
}

async function clearCurrentChapter(){let key=verseKey(selectedBook,selectedChapter);if(!(await appConfirm(chLabel(selectedBook,selectedChapter)+'의 읽음 기록을 지울까요?','읽음 기록 삭제')))return;if(activeReadPlanId)setPlanChapterDone(activeReadPlanId,key,false,[]);else{delete verseRead[key];delete chapterRead[key];saveVerseData()}renderChapter()}
function totalChapters(){return planSeq.length}
function flatChapter(index){if(index<0)index=0;if(index>=planSeq.length)index=planSeq.length-1;return planSeq[index]}
function dailyRange(){let elapsed=Math.max(1,Math.floor((Date.now()-new Date(start+'T00:00:00'))/86400000)+1),day=Math.min(days,elapsed),total=totalChapters(),{a,z}=chapterRangeForDay(day,total,days);return{day,a,z}}
function openReading(bi, ch, planId){
  if(planId){ setActivePlan(planId); activeReadPlanId=planId; }
  view('read',planId||'');
  refreshReadBookSelect(false);
  selectedBook=+bi;
  refreshReadBookSelect(true);
  refreshReadChapterSelect(+ch);
  rememberLastRead(selectedBook,selectedChapter);
  loadChapter(false);
  try{ renderReadPlanPreview(); }catch(e){}
}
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
    html+='<div style="margin-bottom:14px;padding:12px;border-radius:10px;border:1px solid var(--line);background:var(--soft)">';
    html+='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><b>'+safe(p.name)+'</b><span class="small muted">'+doneN+'/'+items.length+' · '+p.days+'일 중 '+dayIndexForPlan(p)+'일차</span></div>';
    if(!items.length){
      html+='<p class="small muted">오늘 배정 분량이 없습니다.</p>';
    } else {
      html+=items.map(it=>{
        const bg=it.done?'var(--ok-bg)':'var(--card)';
        const border=it.done?'var(--ok-border)':'var(--line)';
        return '<button type="button" data-plan-id="'+safe(it.planId)+'" data-action="openReading" data-book="'+it.book+'" data-chapter="'+it.chapter+'" style="text-align:left;width:100%;margin:4px 0;padding:10px 12px;border-radius:8px;border:1px solid '+border+';background:'+bg+';cursor:pointer;display:flex;justify-content:space-between;align-items:center"><span><b>'+it.label+'</b></span><span class="small" style="color:'+(it.done?'var(--ok-text)':'var(--muted)')+'">'+(it.done?'완료':'미완료')+'</span></button>';
      }).join('');
    }
    html+='</div>';
  }
  el.innerHTML=html;
}
function renderHomePlans(){
  const el=$('homePlanList');
  if(!el) return;
  if(!savedPlans.length){
    el.innerHTML=
      '<div class="card home-plan-empty">'+
        '<p class="muted" style="margin:0 0 6px">진행 중인 통독 계획이 없습니다.</p>'+
        '<p class="small muted" style="margin:0 0 12px">통독 계획 만들기로 범위·기간을 정해 보세요. (최대 4개)</p>'+
        '<button type="button" data-action="view" data-arg="plan">통독 계획 만들기</button>'+
      '</div>';
    return;
  }
  el.innerHTML=savedPlans.map((p,idx)=>{
    const pr=planProgress(p);
    const otnt=planOtNtProgress(p);
    const periodText=(p.start||'')+(pr.endStr?' ~ '+pr.endStr:'')+' · '+p.days+'일'+(planPaceMode(p)==='flexible'?' · 여유 모드: 기본 종료 '+(pr.baseEndStr||'미정')+' → 예상 '+(pr.endStr||'미정')+(pr.extensionDays?' (+'+pr.extensionDays+'일 지연)':' (일정 정상)'):'');
    const active=getActivePlan()&&getActivePlan().id===p.id;
    return '<article class="card home-plan-card'+(active?' is-active':'')+'">'+
      '<div class="home-plan-head">'+
        '<div>'+
          '<div class="eyebrow">READING PLAN</div>'+
          '<h2 class="home-plan-title">'+safe(p.name)+'</h2>'+
          '<div class="small muted">기한 '+safe(periodText)+'</div>'+
          '<div class="small" style="margin-top:4px">상태 · <b>'+safe(pr.status)+'</b></div>'+
        '</div>'+
        '<div class="home-plan-pct">'+
          '<div class="metric">'+pr.pct+'%</div>'+
          '<div class="small muted">'+pr.done+'/'+pr.total+'</div>'+
        '</div>'+
      '</div>'+
      '<div class="progress" style="margin-top:12px" role="progressbar" aria-valuenow="'+pr.pct+'" aria-valuemin="0" aria-valuemax="100" aria-label="'+safe(p.name)+' 진행률 '+pr.pct+'%"><span style="width:'+pr.pct+'%"></span></div>'+
      '<div class="small muted" style="margin-top:8px">구약 '+otnt.otD+'/'+otnt.otT+' ('+otnt.otP+'%) · 신약 '+otnt.ntD+'/'+otnt.ntT+' ('+otnt.ntP+'%)</div>'+
      catchUpHtml(p,pr)+
      '<div class="row home-plan-actions">'+
        '<button type="button" class="home-plan-btn" data-action="openPlanReading" data-plan-id="'+p.id+'" data-mode="today" aria-label="'+safe(p.name)+' 성경 읽기">성경 읽기</button>'+
        '<button type="button" class="alt home-plan-btn" data-action="openCard" data-card-type="progress" data-plan-id="'+p.id+'">진도 카드</button>'+
        '<button type="button" class="alt home-plan-btn home-plan-delete" data-action="deleteSavedPlan" data-arg="'+idx+'" aria-label="'+safe(p.name)+' 계획 삭제">삭제</button>'+
      '</div>'+
    '</article>';
  }).join('');
}


function renderHomeTodayCta(){
  const el=$('homeTodayCta'); if(!el) return;
  if(!savedPlans.length){
    el.innerHTML=
      '<div class="row home-cta-row">'+
        '<div class="home-cta-copy">'+
          '<div class="home-cta-label">오늘 시작할 통독</div>'+
          '<p class="small muted" style="margin:6px 0 0">아직 저장된 계획이 없습니다. 범위와 기간을 정해 통독을 시작해 보세요.</p>'+
        '</div>'+
        '<div class="row" style="gap:8px;flex-wrap:wrap"><button type="button" class="alt" data-action="view" data-arg="notes">오늘의 묵상 작성</button><button type="button" class="home-cta-btn" data-action="view" data-arg="plan" aria-label="통독 계획 만들기">통독 계획 만들기</button></div>'+
      '</div>';
    return;
  }
  let pick=null, items=[];
  const active=getActivePlan&&getActivePlan();
  const order=active?[active,...savedPlans.filter(p=>p.id!==active.id)]:savedPlans.slice();
  for(const p of order){
    const its=todayItemsForPlan(p).filter(x=>!x.done);
    if(its.length){ pick=p; items=its; break; }
  }
  if(!pick){
    pick=active||savedPlans[0];
    items=todayItemsForPlan(pick);
    const allDone=items.length && items.every(x=>x.done);
    el.innerHTML=
      '<div class="row home-cta-row">'+
        '<div class="home-cta-copy">'+
          '<div class="home-cta-label">오늘의 통독</div>'+
          '<p class="small" style="margin:6px 0 0"><b>'+safe(pick.name)+'</b>'+
          (allDone?' <span class="muted">· 오늘 분량을 모두 읽었습니다</span>':' <span class="muted">· 오늘 배정 없음</span>')+
          '</p>'+
        '</div>'+
        '<div class="row" style="gap:8px;flex-wrap:wrap"><button type="button" class="alt" data-action="view" data-arg="notes">오늘의 묵상 작성</button><button type="button" class="home-cta-btn" data-action="openPlanReading" data-plan-id="'+safe(pick.id)+'" data-mode="today" aria-label="성경 읽기">성경 읽기</button></div>'+
      '</div>';
    return;
  }
  const first=items[0];
  el.innerHTML=
    '<div class="row home-cta-row">'+
      '<div class="home-cta-copy">'+
        '<div class="home-cta-label">오늘 할 일</div>'+
        '<p class="small muted" style="margin:4px 0 0">오늘의 통독을 마친 뒤 「오늘의 묵상 작성」에서 성경 구절과 묵상, 실천 다짐을 기록해 보세요.</p>'+
        '<p class="small" style="margin:6px 0 0"><b>'+safe(first.label)+'</b>'+
        ' <span class="muted">· '+safe(pick.name)+
        (items.length>1?' · 외 '+(items.length-1)+'개':'')+
        '</span></p>'+
      '</div>'+
      '<div class="row" style="gap:8px;flex-wrap:wrap"><button type="button" class="alt" data-action="view" data-arg="notes">오늘의 묵상 작성</button><button type="button" class="home-cta-btn" data-plan-id="'+safe(pick.id)+'" data-action="openPlanReading" data-mode="today" aria-label="지금 읽기">지금 읽기</button></div>'+
    '</div>';
}


function dashboard(){
  const t=$('today');
  if(t) t.textContent=new Date().toLocaleDateString('ko-KR',{year:'numeric',month:'long',day:'numeric',weekday:'long'});
  try{ renderHomeTodayCta(); }catch(e){}
  const picker=$('homeActivePlan');if(picker){picker.innerHTML=savedPlans.map(p=>'<option value="'+safe(p.id)+'">'+safe(p.name)+'</option>').join('');picker.value=(getActivePlan()?.id||'');picker.disabled=!savedPlans.length}
  const resume=$('homeResumeRead');if(resume)resume.disabled=!getActivePlan()||!lastReadByPlan[getActivePlan().id];
  const mass=$('homeMassSummary');if(mass){mass.innerHTML='<div class="row" style="justify-content:space-between;gap:10px"><div><b>오늘의 매일미사</b><p class="small muted" style="margin:4px 0">온라인에서 매일미사 본문을 확인합니다. 성경 통독 계획과 별도로 제공됩니다.</p></div><button type="button" class="alt" data-action="view" data-arg="missa">매일미사 열기</button></div><p class="small muted" id="homeMassStatus">'+(missaLoaded?'매일미사 정보를 불러왔습니다.':'열기를 누르면 온라인에서 불러옵니다.')+'</p>'}
  renderHomePlans();
  // 와이어: 계획 0개면 ②·목록 안내는 숨기고 Primary CTA만
  const has=!!(savedPlans&&savedPlans.length);
  const sc=$('homePlanShortcut'); if(sc) sc.classList.toggle('hidden', !has);
  const hi=$('homeHint'); if(hi) hi.classList.toggle('hidden', !has);
  try{ renderVerseMeditations(); }catch(e){}
  try{renderCompletedPlans()}catch(e){}
}
function openPlanReading(planId, mode){
  setActivePlan(planId);
  activeReadPlanId=planId;
  const p=savedPlans.find(x=>x.id===planId);
  view('read',planId);
  refreshReadBookSelect(false);
  if(!p){ renderReadPlanPreview(); return; }
  let bi=null, ch=null;
  if(mode==='today'){
    const items=startItemsForPlan(p);
    if(items.length){ bi=items[0].book; ch=items[0].chapter; }
    else {
      const lr=lastReadByPlan[planId];
      if(lr){ bi=lr.book; ch=lr.chapter; }
    }
  } else {
    const lr=lastReadByPlan[planId];
    if(lr){ bi=lr.book; ch=lr.chapter; }
    else {
      const items=todayItemsForPlan(p);
      if(items.length){ bi=items[0].book; ch=items[0].chapter; }
      else {
        const seq=buildSeqForPlan(p);
        if(seq.length){ bi=seq[0].book; ch=seq[0].chapter; }
      }
    }
  }
  if(bi==null){ const scope=booksInReadScope(); bi=scope[0]??0; ch=chaptersInReadScope(bi)[0]||1; }
  selectedBook=+bi;
  refreshReadBookSelect(true);
  refreshReadChapterSelect(+ch);
  rememberLastRead(selectedBook,selectedChapter);
  loadChapter(false);
  renderReadPlanPreview();
}
function resumeLastRead(){
  const p=getActivePlan();
  if(!p){ view('read'); return; }
  openPlanReading(p.id,'last');
}
function openTodayPortion(){
  const p=getActivePlan();
  if(!p){ appAlert('진행 중인 통독 계획이 없습니다.'); return; }
  openPlanReading(p.id,'today');
}
function completePlanToday(planId){
  const p=savedPlans.find(x=>x.id===planId)||getActivePlan();
  if(!p){ appAlert('계획이 없습니다.'); return; }
  const items=todayItemsForPlan(p);
  if(!items.length){ appAlert('오늘 완료할 분량이 없습니다.'); return; }
  for(const it of items){const count=verseTotal[it.key]||(selectedBook===it.book&&selectedChapter===it.chapter?currentVerses.length:0);const verses=Array.from({length:count},(_,i)=>i+1);setPlanChapterDone(p.id,it.key,true,verses);}
  savePlanReadingState();
  dashboard();
  renderReadPlanPreview();
  try{ checkBadgeAwards(); if($('badgeGrid')) renderBadges(); }catch(e){}
  appAlert('「'+p.name+'」 오늘 분량 '+items.length+'개를 완료로 기록했습니다.');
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
  if(meta) meta.innerHTML='<b style="color:var(--navy)">'+safe(p.name)+'</b> · '+pr.done+'/'+pr.total+' ('+pr.pct+'%) · '+safe(pr.status);

  let html='';

  // 여유 모드 안내 (일정 미리보기 없음)
  if(p.catchUp==='follow'){
    const left=pr.total-pr.done-pr.skipped;
    html+='<div class="notice" style="margin-bottom:10px">남은 <b>'+Math.max(0,left)+'</b>개를 남은 기간에 자동으로 나눕니다. 오늘 분량은 하루 동안 고정됩니다.</div>';
  }

  // 오늘 분량 — 예전 일정 미리보기 자리
  const today=todayItemsForPlan(p);
  html+='<div class="read-today-block">';
  html+='<div class="small" style="margin:0 0 6px;font-weight:600;color:var(--navy)">오늘 분량'+(today.length?' · '+today.filter(x=>x.done).length+'/'+today.length:'')+'</div>';
  if(today.length){
    html+='<div class="read-today-list">'+today.map(it=>
      '<button type="button" class="alt'+(it.done?' is-done':'')+'" style="margin:3px 4px 3px 0" data-action="selectBookChapter" data-book="'+it.book+'" data-chapter="'+it.chapter+'">'+
      safe(it.label)+(it.done?' ✓':'')+'</button>'
    ).join('')+'</div>';
  } else {
    html+='<p class="small muted" style="margin:0">오늘 배정된 분량이 없습니다.</p>';
  }
  html+='</div>';

  // 밀린 분량 — 클릭(접기/펼치기)으로 상세
  if(pr.backlog && pr.backlog.length){
    html+='<details class="read-backlog-details" style="margin-top:12px">';
    html+='<summary class="small" style="cursor:pointer;font-weight:600;color:#9a5b00">밀린 분량 '+pr.backlog.length+'개 · 자세히</summary>';
    html+='<div class="read-backlog-list" style="margin-top:8px">';
    html+=pr.backlog.map(it=>
      '<button type="button" class="alt" style="margin:3px 4px 3px 0;border:1px solid #e0b77a" data-action="selectBookChapter" data-book="'+it.book+'" data-chapter="'+it.chapter+'">'+
      safe(it.label)+'</button>'
    ).join('');
    html+='</div>';
    html+='<div class="row" style="margin-top:8px;gap:6px;flex-wrap:wrap">';
    html+='<button type="button" class="alt" style="padding:7px 10px;font-size:13px" data-action="readBacklog" data-plan-id="'+p.id+'">밀린 분량부터 읽기</button>';
    html+='<button type="button" class="alt" style="padding:7px 10px;font-size:13px" data-action="setCatchUp" data-plan-id="'+p.id+'" data-mode="follow">남은 기간에 다시 배분</button>';
    html+='<button type="button" class="alt" style="padding:7px 10px;font-size:13px" data-action="skipBacklog" data-plan-id="'+p.id+'">건너뛰기</button>';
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
    html+='<details style="margin-top:10px"><summary class="small" style="cursor:pointer;font-weight:600">책별 진도</summary>';
    html+='<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:6px;margin-top:8px">';
    for(const [bi,o] of [...byBook.entries()].sort((a,b)=>a[0]-b[0])){
      const done=o.done>=o.total;
      html+='<div style="padding:8px;border-radius:8px;border:1px solid '+(done?'var(--ok-border)':'var(--line)')+';background:'+(done?'var(--ok-bg)':'var(--soft)')+';font-size:12px"><b>'+safe(books[bi][0])+'</b><div class="muted">'+o.done+'/'+o.total+(done?' · 완료':' · 미완료')+'</div></div>';
    }
    html+='</div></details>';
  }

  box.innerHTML=html;
}
function preview(){days=effectiveDays();start=$('start').value||start;let r=dailyRange();if(r.z<=r.a){$('preview').innerHTML='<div class="metric">제 '+r.day+'일차 / '+days+'일 · 총 '+totalChapters()+'개 분량</div><p>오늘 배정된 분량이 없습니다. 이 기간에는 읽기 일정이 없는 날이 포함됩니다.</p><div class="progress"><span style="width:'+Math.min(100,r.day/days*100)+'%"></span></div>';return}let first=flatChapter(r.a),last=flatChapter(Math.min(totalChapters()-1,r.z-1));
let periodHtml='';
if(planType==='chrono'&&first.period){
  const p=periods[first.period-1];
  periodHtml='<div style="margin:10px 0;padding:10px 12px;border-radius:10px;background:'+p.color+'22;border-left:4px solid '+p.color+'"><b style="color:'+(p.id===12?'#334155':p.color)+'">'+p.name+'</b> <span class="small muted">'+p.desc+'</span></div>';
}
$('preview').innerHTML='<div class="metric">제 '+r.day+'일차 / '+days+'일 · 총 '+totalChapters()+'개 분량</div>'+periodHtml+'<p>오늘 권장 분량: '+chLabel(first.book,first.chapter)+(r.z-r.a>1?' – '+chLabel(last.book,last.chapter):'')+' ('+(r.z-r.a)+'개)</p><div class="progress"><span style="width:'+Math.min(100,r.day/days*100)+'%"></span></div>';renderPlanSchedulePreview()}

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
      html+='<div style="display:flex;gap:10px;padding:5px 0;border-bottom:1px solid var(--line)"><b style="min-width:92px">'+date.toLocaleDateString('ko-KR',{month:'numeric',day:'numeric',weekday:'short'})+'</b><span>'+safe(label)+'</span></div>';
      shown++;readingDay++;
    }
    date.setDate(date.getDate()+1);
  }
  el.innerHTML='<div class="muted" style="margin-bottom:6px">총 '+total+'장 · '+duration+' 읽기일'+(planSkipSundays?' · 주일 제외':'')+'</div>'+(html||'<div class="muted">기간이 끝났거나 미리 볼 날짜가 없습니다.</div>');
}
function onDaysChange(){const c=$('days').value==='customDays';$('customDaysWrap').classList.toggle('hidden',!c);preview()}

function renderRangePreview(){
  const el=$('rangePreview');
  if(!el) return;
  // 개별 선택에서만 범위 미리보기 표시
  if(planType!=='customBooks'){
    el.classList.add('hidden');
    el.innerHTML='';
    return;
  }
  el.classList.remove('hidden');
  rebuildPlanSeq();
  const total=totalChapters();
  if(!total){
    el.innerHTML='<span style="color:#b91c1c">이 범위에 분량이 없습니다. 책을 선택해 주세요.</span>';
    return;
  }
  const bookMap=new Map();
  for(const it of planSeq){
    if(!bookMap.has(it.book)) bookMap.set(it.book,0);
    bookMap.set(it.book, bookMap.get(it.book)+1);
  }
  const booksHtml=[...bookMap.entries()].map(([bi,n])=>safe(books[bi][0])+' <span class="muted">('+n+unit(bi)+')</span>').join(' · ');
  const first=planSeq[0], last=planSeq[planSeq.length-1];
  el.innerHTML='<b>개별 선택 미리보기</b> · 총 <b>'+total+'</b>개 분량<br><span class="muted">'+chLabel(first.book,first.chapter)+' → '+chLabel(last.book,last.chapter)+'</span><div style="margin-top:8px;line-height:1.5">'+booksHtml+'</div>';
}

function renderPlanCardPreview(){
  const box=$('preview');
  if(!box) return;
  rebuildPlanSeq();
  const total=totalChapters();
  const nDays=effectiveDays();
  const startStr=($('start')&&$('start').value)||start||new Date().toISOString().slice(0,10);
  const enteredName=$('planName')?$('planName').value.trim():'';
  const name=enteredName||planTypeLabel(planType);
  const perAvg=total?Math.round(total/nDays*10)/10:0;
  const calendarDays=planSkipSundays?planCalendarDays:nDays;
  let endStr='';
  try{
    const s=new Date(startStr+'T00:00:00');
    const e=new Date(s); e.setDate(e.getDate()+calendarDays-1);
    endStr=e.toLocaleDateString('ko-KR',{year:'numeric',month:'long',day:'numeric'});
  }catch(err){}
  const periodText=startStr+(endStr?' ~ '+endStr:'')+' · 총 '+calendarDays+'일'+(planSkipSundays?' (읽기 '+nDays+'일, 주일 제외)':'');
  const status='시작 가능';
  // 오늘의 통독 홈 카드와 동일한 레이아웃
  box.innerHTML=
    '<p class="small muted" style="margin-bottom:8px">저장 후 오늘의 통독에 표시될 카드 미리보기</p>'+
    '<div class="card" style="margin:0;border-color:var(--gold)">'+
      '<div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start">'+
        '<div><div class="eyebrow">READING PLAN</div><h2 style="margin:4px 0 8px;font:22px Georgia;color:var(--navy)">'+safe(name)+'</h2>'+
        '<div class="small muted">기한 '+safe(periodText)+'</div>'+
        '<div class="small" style="margin-top:4px">상태 · <b>'+status+'</b></div></div>'+
        '<div style="text-align:right"><div class="metric" style="font-size:26px">0%</div><div class="small muted">0/'+total+'</div></div>'+
      '</div>'+
      '<div class="progress" style="margin-top:12px"><span style="width:0%"></span></div>'+
      '<div class="row" style="margin-top:14px;flex-wrap:wrap;gap:8px">'+
        '<button type="button" disabled>성경 읽기</button>'+
        
        
      '</div></div>';
}

function syncPeriodFromAuto(){
  const mode=($('autoMode')&&$('autoMode').value)||'days';
  rebuildPlanSeq();
  const total=totalChapters();
  const startStr=($('start')&&$('start').value)||start||new Date().toISOString().slice(0,10);
  let nDays;
  let calendarDays;
  if(mode==='perDay'){
    const per=Math.max(1, Math.min(50, +($('autoPerDay')&&$('autoPerDay').value)||3));
    nDays=Math.max(7, Math.ceil((total||1)/per));
    calendarDays=nDays;
  } else if(mode==='endDate'){
    const endStr=$('autoEnd')&&$('autoEnd').value;
    if(endStr){
      const s=new Date(startStr+'T00:00:00'), e=new Date(endStr+'T00:00:00');
      nDays=Math.floor((e-s)/86400000)+1;
      if(nDays<7) nDays=7;
      if(nDays>2000) nDays=2000;
    } else nDays=days||365;
    calendarDays=nDays;
  } else {
    calendarDays=Math.max(7, Math.min(2000, +($('autoDays')&&$('autoDays').value)||365));
    nDays=calendarDays;
  }
  if(planSkipSundays&&mode==='days'){
    if(calendarDays<9){calendarDays=9;if($('autoDays'))$('autoDays').value='9'}
    nDays=countNonSundays(startStr,calendarDays);
  }
  planCalendarDays=calendarDays;
  setPlanDaysUI(nDays);
  if($('autoPlanResult')){
    const perAvg=total?Math.round(total/nDays*10)/10:0;
    const sundays=calendarDays-nDays;
    let detail=planSkipSundays?' · 총 '+calendarDays+'일 중 주일 '+sundays+'일 제외, 읽기 '+nDays+'일':' · 총 '+nDays+'일';
    let endLabel='';
    if(planSkipSundays){const end=new Date(startStr+'T00:00:00');end.setDate(end.getDate()+calendarDays-1);endLabel=' · 예상 종료 '+end.toLocaleDateString('ko-KR',{year:'numeric',month:'long',day:'numeric'})}
    $('autoPlanResult').textContent='배분: 총 '+total+'분량'+detail+' · 하루 평균 '+perAvg+'장'+endLabel;
  }
  const toggle=$('skipSundayBtn');
  if(toggle){toggle.classList.toggle('on',planSkipSundays);toggle.setAttribute('aria-pressed',String(planSkipSundays))}
  const notice=$('sundaySkipNotice');
  if(notice){notice.classList.toggle('hidden',!planSkipSundays);if(planSkipSundays){const end=new Date(startStr+'T00:00:00');end.setDate(end.getDate()+calendarDays-1);notice.textContent='주일을 제외해 총 '+calendarDays+'일 중 실제 읽기 '+nDays+'일로 배분합니다. 예상 종료일은 '+end.toLocaleDateString('ko-KR',{year:'numeric',month:'long',day:'numeric'})+'입니다.'}}
  renderPlanCardPreview();
  preview();
}
function renderSavedPlans(){
  try{ renderIcsOptions(); }catch(e){}
  const el=$('savedPlansList');
  const lab=$('planCountLabel');
  if(lab) lab.textContent='('+savedPlans.length+'/4)';
  if(!el) return;
  if(!savedPlans.length){
    el.innerHTML='<p class="muted small">아직 저장된 계획이 없습니다.</p>';
    return;
  }
  el.innerHTML=savedPlans.map((p,idx)=>{
    const seq=buildSeqForPlan(p);
    let done=0;
    for(const it of seq) if(planChapterDone(p.id,verseKey(it.book,it.chapter))) done++;
    const pct=seq.length?Math.round(done/seq.length*100):0;
    return '<div style="padding:12px;margin:8px 0;border-radius:10px;border:1px solid var(--line);background:var(--soft)"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><div><b>'+safe(p.name)+'</b><div class="small muted">'+p.start+' 시작 · '+p.days+'일 · '+done+'/'+seq.length+' ('+pct+'%)</div><div class="progress" style="margin-top:6px"><span style="width:'+pct+'%"></span></div></div><div class="row" style="gap:6px"><button type="button" class="alt" style="padding:6px 10px;font-size:12px" data-action="editSavedPlan" data-plan-id="'+safe(p.id)+'">편집</button><button type="button" class="alt" style="padding:6px 10px;font-size:12px" data-action="deleteSavedPlan" data-arg="'+idx+'">삭제</button></div></div></div>';
  }).join('');
}
async function editSavedPlan(planId){
  const p=savedPlans.find(x=>x.id===planId);if(!p)return;
  if(editingPlanId===planId)return;
  if(editingPlanId){if(!(await appConfirm('현재 편집 중인 변경 사항을 취소하고 다른 계획을 편집할까요?','편집 취소')))return;cancelPlanEdit()}
  const priorEditingId=editingPlanId;
  const formValues={};
  ['planName','planType','planReadOrder','planPaceMode','start','autoMode','autoDays','autoPerDay','autoEnd','days','customDays'].forEach(id=>{const el=$(id);if(el)formValues[id]=el.value});
  editingPlanSnapshot={formValues,priorEditingId,activePlanId,planType,customPeriodSet:customPeriodSet.slice(),customBookSet:customBookSet.slice(),planSkipSundays,planCalendarDays,days,start};
  editingPlanId=p.id;
  $('planName').value=p.name||'';
  $('planType').value=p.planType||'all';
  if($('planReadOrder'))$('planReadOrder').value=p.readOrder||'backlogFirst';
  if($('planPaceMode'))$('planPaceMode').value=p.paceMode||'fixed';
  customPeriodSet=(p.customPeriodSet||[1,2,3,4,5,6,7,8,9,10,11,12]).slice();
  customBookSet=Array.isArray(p.customBookSet)?p.customBookSet.slice():[...Array(books.length).keys()];
  onPlanTypeChange();
  $('start').value=p.start||start;
  $('autoMode').value='days';
  planSkipSundays=!!p.skipSundays;
  planCalendarDays=p.skipSundays?(p.calendarDays||p.days):p.days;
  $('autoDays').value=String(planCalendarDays||p.days||365);
  if($('planSaveBtn'))$('planSaveBtn').textContent='수정 저장';
  if($('cancelPlanEditBtn'))$('cancelPlanEditBtn').classList.remove('hidden');
  setActivePlan(p.id);view('plan');syncPeriodFromAuto();renderPlanCardPreview();
}
function cancelPlanEdit(){
  const snap=editingPlanSnapshot;
  editingPlanSnapshot=null;
  editingPlanId=snap?snap.priorEditingId:'';
  if(snap){
    planType=snap.planType;customPeriodSet=snap.customPeriodSet.slice();customBookSet=snap.customBookSet.slice();
    planSkipSundays=snap.planSkipSundays;planCalendarDays=snap.planCalendarDays;days=snap.days;start=snap.start;
    for(const [id,value] of Object.entries(snap.formValues)){const el=$(id);if(el)el.value=value}
    setActivePlan(snap.activePlanId);
    onPlanTypeChange();
    for(const [id,value] of Object.entries(snap.formValues)){const el=$(id);if(el)el.value=value}
    planType=snap.planType;customPeriodSet=snap.customPeriodSet.slice();customBookSet=snap.customBookSet.slice();
    planSkipSundays=snap.planSkipSundays;planCalendarDays=snap.planCalendarDays;days=snap.days;start=snap.start;
  }else if($('planName'))$('planName').value='';
  if($('planSaveBtn'))$('planSaveBtn').textContent=editingPlanId?'수정 저장':'계획 저장';
  if($('cancelPlanEditBtn'))$('cancelPlanEditBtn').classList.toggle('hidden',!editingPlanId);
  syncPeriodFromAuto();renderPlanCardPreview();
}
async function deleteSavedPlan(idx){
  if(idx<0||idx>=savedPlans.length) return;
  if(!(await appConfirm('「'+savedPlans[idx].name+'」 계획을 삭제할까요?','계획 삭제'))) return;
  const removed=savedPlans[idx].id;
  if(editingPlanId===removed)cancelPlanEdit();
  savedPlans.splice(idx,1);
  delete planReadingState[removed];savePlanReadingState();
  delete lastReadByPlan[removed];persistLastRead();
  if(activePlanId===removed) setActivePlan(savedPlans[0]?savedPlans[0].id:'');
  if(activeReadPlanId===removed)activeReadPlanId='';
  persistPlans();
  renderSavedPlans();
  dashboard();
  renderReadPlanPreview();
  if(typeof stats==='function') try{stats()}catch(e){}
}
function onPlanTypeChange(){
  planType=$('planType').value;
  if($('customPeriods')) $('customPeriods').classList.toggle('hidden', planType!=='custom');
  if($('customBooksPanel')) $('customBooksPanel').classList.toggle('hidden', planType!=='customBooks');
  if($('chronoInfoCard')) $('chronoInfoCard').classList.toggle('hidden', planType!=='custom');
  if(planType==='custom') renderPeriodChecks();
  if(planType==='customBooks') renderBookChecks();
  rebuildPlanSeq();
  renderRangePreview();
  syncPeriodFromAuto();
}
async function rebuildPlanSeqAsync(){
  if (!_workerMetaReady) await initWorkerMeta();
  const seq = await workerCall('buildPlan', { planType, customPeriodSet, customBookSet });
  planSeq = seq;
  return seq;
}
function renderPeriodChecks(){
  if(!$('periodChecks')) return;
  $('periodChecks').innerHTML=periods.map(p=>{
    const on=customPeriodSet.includes(p.id);
    const booksLabel=(p.desc?p.desc+' · ':'')+(periodBookLabels[p.id]||'');
    return '<label style="display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border-radius:10px;background:var(--soft);border:1px solid var(--line)"><input type="checkbox" style="margin-top:3px" data-pid="'+p.id+'" '+(on?'checked':'')+' data-change="toggleCustomPeriod" data-arg="'+p.id+'"><span style="flex:1"><span style="display:inline-flex;align-items:center;gap:6px"><span style="width:10px;height:10px;border-radius:2px;background:'+p.color+';border:'+(p.id===12?'1px solid #cbd5e1':'none')+';flex-shrink:0"></span><b>'+p.name+'</b></span><span class="small muted" style="display:block;margin-top:4px;line-height:1.45">'+booksLabel+'</span></span></label>';
  }).join('');
}
function toggleCustomPeriod(pid, on){
  customPeriodSet = customPeriodSet.filter(x=>x!==pid);
  if(on) customPeriodSet.push(pid);
  customPeriodSet.sort((a,b)=>a-b);
  rebuildPlanSeq();
  renderRangePreview();
  syncPeriodFromAuto();
}
function renderBookChecks(){
  if(!$('bookChecks')) return;
  const set=new Set(customBookSet.map(Number));
  $('bookChecks').innerHTML=books.map((b,bi)=>{
    const on=set.has(bi);
    return '<label style="display:flex;align-items:center;gap:6px;padding:6px 8px;border-radius:8px;background:var(--soft);font-size:13px"><input type="checkbox" '+(on?'checked':'')+' data-change="toggleCustomBook" data-arg="'+bi+'"><span>'+b[0]+'</span></label>';
  }).join('');
}
function toggleCustomBook(bi, on){
  customBookSet = customBookSet.filter(x=>x!==bi);
  if(on) customBookSet.push(bi);
  customBookSet.sort((a,b)=>a-b);
  rebuildPlanSeq();
  renderRangePreview();
  syncPeriodFromAuto();
}
function selectAllCustomBooks(mode){
  if(mode===true) customBookSet=[...Array(books.length).keys()];
  else if(mode===false) customBookSet=[];
  else if(mode==='ot') customBookSet=[...Array(46).keys()];
  else if(mode==='nt') customBookSet=[...Array(27).keys()].map(i=>i+46);
  else if(mode==='gospels') customBookSet=[46,47,48,49];
  else if(mode==='psalms') customBookSet=[22];
  renderBookChecks();
  rebuildPlanSeq();
  renderRangePreview();
  syncPeriodFromAuto();
}
function effectiveDays(){
  // 통합 흐름: autoDays / 숨은 days 셀렉트 동기화값 사용
  if($('days') && $('days').value==='customDays') return Math.max(7, Math.min(2000, +($('customDays')&&$('customDays').value)||365));
  if($('days') && $('days').value && $('days').value!=='customDays') return +$('days').value;
  return Math.max(7, Math.min(2000, +($('autoDays')&&$('autoDays').value)||days||365));
}
function onAutoModeChange(){
  const m=$('autoMode')&&$('autoMode').value;
  if(!$('autoDaysWrap')) return;
  if(m!=='days'&&planSkipSundays) planSkipSundays=false;
  $('autoDaysWrap').classList.toggle('hidden', m!=='days');
  $('autoPerDayWrap').classList.toggle('hidden', m!=='perDay');
  $('autoEndWrap').classList.toggle('hidden', m!=='endDate');
  syncPeriodFromAuto();
}
function toggleSundaySkip(){
  if(!$('autoMode')||$('autoMode').value!=='days') return;
  planSkipSundays=!planSkipSundays;
  syncPeriodFromAuto();
}
function autoPlanPreset(kind){
  planSkipSundays=false;
  if(String(kind).startsWith('per:')){
    if($('autoMode')) $('autoMode').value='perDay';
    if($('autoPerDay')) $('autoPerDay').value=String(kind).slice(4);
    onAutoModeChange();
  } else {
    if($('autoMode')) $('autoMode').value='days';
    if($('autoDays')) $('autoDays').value=kind;
    onAutoModeChange();
  }
  syncPeriodFromAuto();
}
function setPlanDaysUI(n){
  n=Math.max(7, Math.min(2000, Math.round(n)||365));
  days=n;
  if([90,180,365,730].includes(n)){
    if($('days')) $('days').value=String(n);
    if($('customDaysWrap')) $('customDaysWrap').classList.add('hidden');
  } else {
    if($('days')) $('days').value='customDays';
    if($('customDays')) $('customDays').value=n;
    if($('customDaysWrap')) $('customDaysWrap').classList.add('hidden');
  }
}
function savePlan(){
  syncPeriodFromAuto();
  days=effectiveDays();
  start=($('start')&&$('start').value)||start||new Date().toISOString().slice(0,10);
  planType=($('planType')&&$('planType').value)||planType;
  rebuildPlanSeq();
  const total=totalChapters();
  if(!total){
    appAlert('선택한 범위에 분량이 없습니다. 시대 또는 책을 선택해 주세요.');
    return;
  }
  const existing=editingPlanId?savedPlans.find(x=>x.id===editingPlanId):null;
  if(!existing&&savedPlans.length>=4){
    appAlert('통독 계획은 최대 4개까지 저장할 수 있습니다. 기존 계획을 삭제한 뒤 다시 저장해 주세요.');
    renderSavedPlans();return;
  }
  const enteredName=$('planName')?$('planName').value.trim():'';
  const name=enteredName||planTypeLabel(planType);
  const plan={
    ...(existing||{}),
    id:existing?existing.id:'p'+Date.now(),
    name,planType,days,start,
    skipSundays:!!planSkipSundays,
      paceMode:(($('planPaceMode')||{}).value||'fixed'),
      readOrder:(($('planReadOrder')||{}).value||'backlogFirst'),
    calendarDays:planSkipSundays?planCalendarDays:null,
    customPeriodSet:customPeriodSet.slice(),
    customBookSet:customBookSet.slice()
  };
  if(existing){Object.assign(existing,plan);delete existing.snap;}else savedPlans.push(plan);
  editingPlanId='';editingPlanSnapshot=null;
  if($('planSaveBtn'))$('planSaveBtn').textContent='계획 저장';
  if($('cancelPlanEditBtn'))$('cancelPlanEditBtn').classList.add('hidden');
  setActivePlan(plan.id);
  persistPlans();
  store.days=days; store.start=start; store.planType=planType;
  store.customPeriods=JSON.stringify(customPeriodSet);
  store.customBooks=JSON.stringify(customBookSet);
  renderSavedPlans();
  dashboard();
  renderHomePlans();
  preview();
  appAlert('「'+name+'」 계획을 저장했습니다. ('+savedPlans.length+'/4)');
}
function completeToday(){
  const p=getActivePlan()||savedPlans[0];
  if(!p){ appAlert('저장된 통독 계획이 없습니다.'); return; }
  completePlanToday(p.id);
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
      '<div style="margin:8px 0"><div style="display:flex;justify-content:space-between;font-size:13px"><span>구약</span><span class="muted">'+otDone+' / '+otTot+' · '+otP+'%</span></div><div class="progress"><span style="width:'+otP+'%;background:var(--navy)"></span></div></div>'+
      '<div style="margin:8px 0"><div style="display:flex;justify-content:space-between;font-size:13px"><span>신약</span><span class="muted">'+ntDone+' / '+ntTot+' · '+ntP+'%</span></div><div class="progress"><span style="width:'+ntP+'%;background:var(--gold)"></span></div></div>';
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
      return '<span style="display:inline-block;margin:2px 8px 2px 0"><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:'+colors[i]+';margin-right:4px"></span>'+p.name+' '+pct+'%</span>';
    }).join('');
  }
  if($('testamentProgress')){
    const otP=d.otT?Math.round(d.otD/d.otT*100):0, ntP=d.ntT?Math.round(d.ntD/d.ntT*100):0;
    $('testamentProgress').innerHTML=
      '<div style="margin:8px 0"><div style="display:flex;justify-content:space-between;font-size:13px"><span>구약</span><span class="muted">'+d.otD+' / '+d.otT+' · '+otP+'%</span></div><div class="progress"><span style="width:'+otP+'%;background:var(--navy)"></span></div></div>'+
      '<div style="margin:8px 0"><div style="display:flex;justify-content:space-between;font-size:13px"><span>신약</span><span class="muted">'+d.ntD+' / '+d.ntT+' · '+ntP+'%</span></div><div class="progress"><span style="width:'+ntP+'%;background:var(--gold)"></span></div></div>';
  }
}


function planTypeLabel(t){
  return ({all:'전체통독',ot:'구약',nt:'신약',chrono:'연대기별',psalms:'시편',gospels:'복음서',custom:'연대기별',customBooks:'개별 선택'})[t]||t||'전체통독';
}
function renderPlanItemProgress(){
  const box=$('planItemProgress');
  const label=$('planProgressLabel');
  if(!box) return;
  if(label) label.textContent='진행 중인 계획별 통계와, 지금까지의 전체 누적 통독 통계를 확인합니다.';

  if(!savedPlans.length){
    box.innerHTML=
      '<div class="stats-empty">'+
        '<p class="muted" style="margin:0 0 8px">저장된 통독 계획이 없습니다.</p>'+
        '<p class="small muted" style="margin:0 0 12px">오늘의 통독에서 계획을 만들면 여기에 계획별 진도가 표시됩니다.</p>'+
        '<button type="button" data-action="view" data-arg="home">오늘의 통독으로</button>'+
      '</div>';
    return;
  }

  box.innerHTML=savedPlans.map(p=>{
    const pr=planProgress(p);
    const otnt=planOtNtProgress(p);
    const today=todayItemsForPlan(p);
    const todayDone=today.filter(x=>x.done).length;
    const stClass=pr.status.indexOf('완료')>=0?'done':(pr.backlog&&pr.backlog.length?'warn':'');

    const byBook=new Map();
    for(const it of (pr.seq||[])){
      if(!byBook.has(it.book)) byBook.set(it.book,{done:0,total:0});
      const row=byBook.get(it.book);
      row.total++;
      if(planChapterDone(p.id, verseKey(it.book,it.chapter))) row.done++;
    }
    const bookRows=[...byBook.entries()].sort((a,b)=>a[0]-b[0]).map(([bi,row])=>{
      const bp=row.total?Math.round(row.done/row.total*100):0;
      return '<div class="stats-book-row">'+
        '<div class="row" style="justify-content:space-between"><span>'+safe(books[bi][0])+'</span>'+
        '<span class="muted">'+row.done+'/'+row.total+' · '+bp+'%</span></div>'+
        '<div class="progress"><span style="width:'+bp+'%"></span></div></div>';
    }).join('');

    return '<article class="stats-plan-card">'+
      '<div class="row" style="justify-content:space-between;gap:8px;align-items:flex-start">'+
        '<div>'+
          '<b style="color:var(--navy)">'+safe(p.name)+'</b>'+
          '<div class="small muted" style="margin-top:3px">'+
            safe(planTypeLabel(p.planType))+' · '+safe(p.start||'')+' 시작'+
            (pr.endStr?' · '+pr.endStr+'까지':'')+(planPaceMode(p)==='flexible'?' · 여유 모드 · 기본 '+safe(pr.baseEndStr)+' → 예상 '+safe(pr.endStr)+(pr.extensionDays?' (+'+pr.extensionDays+'일)':' (일정 정상)'):'')+
            (p.skipSundays?' · 주일 제외':'')+
          '</div>'+
        '</div>'+
        '<span class="status '+stClass+'">'+safe(pr.status)+'</span>'+
      '</div>'+
      '<div class="row" style="margin-top:10px;justify-content:space-between">'+
        '<span><b>'+pr.done+'</b><span class="muted"> / '+pr.total+'장</span></span>'+
        '<span class="muted">'+pr.pct+'%</span>'+
      '</div>'+
      '<div class="progress" style="margin-top:6px" role="progressbar" aria-valuenow="'+pr.pct+'" aria-valuemin="0" aria-valuemax="100" aria-label="'+safe(p.name)+' '+pr.pct+'%"><span style="width:'+pr.pct+'%"></span></div>'+
      '<div class="stats-otnt-mini">'+
        '<div><span class="small">구약</span> <span class="muted">'+otnt.otD+'/'+otnt.otT+' · '+otnt.otP+'%</span>'+
        '<div class="progress"><span style="width:'+otnt.otP+'%;background:var(--navy)"></span></div></div>'+
        '<div><span class="small">신약</span> <span class="muted">'+otnt.ntD+'/'+otnt.ntT+' · '+otnt.ntP+'%</span>'+
        '<div class="progress"><span style="width:'+otnt.ntP+'%;background:var(--gold)"></span></div></div>'+
      '</div>'+
      '<div class="row small" style="margin-top:10px;gap:12px;flex-wrap:wrap">'+
        '<span>오늘 <b>'+todayDone+'/'+today.length+'</b></span>'+
        '<span>밀림 <b>'+(pr.backlog?pr.backlog.length:0)+'</b></span>'+
        (pr.skipped?'<span>건너뜀 <b>'+pr.skipped+'</b></span>':'')+
      '</div>'+
      '<div class="row" style="margin-top:10px;gap:8px;flex-wrap:wrap">'+
        '<button type="button" data-plan-id="'+safe(p.id)+'" data-action="openPlanReading" data-mode="today" aria-label="'+safe(p.name)+' 성경 읽기">성경 읽기</button>'+
      '</div>'+
      (bookRows
        ? '<details style="margin-top:10px"><summary class="small" style="cursor:pointer">책별 진도 · 오늘 목록</summary>'+
          '<div style="margin-top:8px">'+bookRows+
          (today.length?'<div class="small" style="margin-top:10px"><b>오늘</b> · '+today.map(it=>safe(it.label)+(it.done?' ✓':'')).join(' · ')+'</div>':'')+
          '</div></details>'
        : '')+
    '</article>';
  }).join('');
}
function renderWeeklySummary(){
  const el=$('weeklySummary');if(!el)return;
  if(!savedPlans.length){el.textContent='저장된 통독 계획이 없습니다.';return;}
  const selected=store.weeklyPlanId||activePlanId||savedPlans[0].id;
  const p=savedPlans.find(x=>x.id===selected)||savedPlans[0];store.weeklyPlanId=p.id;
  const map=new Map(planSchedule(p).map(row=>[row.date,row.items]));
  const today=new Date();today.setHours(0,0,0,0);const monday=new Date(today);monday.setDate(monday.getDate()-(monday.getDay()+6)%7);const sunday=new Date(monday);sunday.setDate(sunday.getDate()+6);
  let weekTotal=0,weekDone=0;for(let d=new Date(monday);d<=sunday;d.setDate(d.getDate()+1)){const items=map.get(ymdLocal(d))||[];weekTotal+=items.length;weekDone+=items.filter(it=>planChapterDone(p.id,verseKey(it.book,it.chapter))).length;}
  let streak=0;const byDate=new Map(map);for(let i=0;i<366;i++){const d=new Date(today);d.setDate(today.getDate()-i);const items=byDate.get(ymdLocal(d))||[];if(!items.length)continue;if(items.every(it=>planChapterDone(p.id,verseKey(it.book,it.chapter))))streak++;else break;}
  const needs=weekTotal>weekDone;
  el.innerHTML='<label>계획 <select data-change="weeklyPlan">'+savedPlans.map(x=>'<option value="'+safe(x.id)+'" '+(x.id===p.id?'selected':'')+'>'+safe(x.name)+'</option>').join('')+'</select></label><div class="grid" style="margin-top:10px"><div class="card soft-card">이번 주 완료<div class="metric">'+weekDone+' / '+weekTotal+'</div></div><div class="card soft-card">연속 달성 읽기일<div class="metric">'+streak+'일</div></div></div><div class="progress"><span style="width:'+(weekTotal?Math.round(weekDone/weekTotal*100):0)+'%"></span></div><p class="small muted">이번 주 일정 기준으로 계산합니다. '+(planPaceMode(p)==='flexible'?'여유 모드 종료일 조정과는 별도 표기입니다.':'')+'</p>'+(needs&&p.catchUp!=='follow'?'<button type="button" class="alt" data-plan-id="'+safe(p.id)+'" data-action="rebalanceRemainingPlan">남은 기간에 부족분 자동 재배분</button>':p.catchUp==='follow'?'<div class="small" style="color:var(--ok-text)">남은 분량을 자동 재배분 중입니다.</div>':'');
}
function rebalanceRemainingPlan(planId){const p=savedPlans.find(x=>x.id===planId);if(!p)return;p.catchUp='follow';p.snap=null;persistPlans();dashboard();stats();}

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
        '<div class="row" style="justify-content:space-between"><span><b>구약</b></span><span class="muted">'+otD+' / '+otT+'장 · '+otP+'%</span></div>'+
        '<div class="progress" role="progressbar" aria-valuenow="'+otP+'" aria-valuemin="0" aria-valuemax="100" aria-label="구약 '+otP+'%"><span style="width:'+otP+'%;background:var(--navy)"></span></div>'+
      '</div>'+
      '<div class="stats-bar-block">'+
        '<div class="row" style="justify-content:space-between"><span><b>신약</b></span><span class="muted">'+ntD+' / '+ntT+'장 · '+ntP+'%</span></div>'+
        '<div class="progress" role="progressbar" aria-valuenow="'+ntP+'" aria-valuemin="0" aria-valuemax="100" aria-label="신약 '+ntP+'%"><span style="width:'+ntP+'%;background:var(--gold)"></span></div>'+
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
    return '<div style="margin:10px 0"><b>'+safe(books[b][0])+'</b> · '+d+' / '+t+unit(b)+' · '+v+(all?' / '+known:'')+'절'+
      '<div class="progress"><span style="width:'+Math.round(d/t*100)+'%"></span></div></div>';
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
      ? rows+'<details style="margin-top:8px"><summary>장별 상세 보기</summary>'+detail+'</details>'
      : '아직 장·절 통독 기록이 없습니다.';
  }
}


// ===== [확장 1] 밀린 분량 처리 =====
function ymdLocal(d){ const z=n=>String(n).padStart(2,'0'); return d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate()); }
/** 오늘이 계획의 몇 일차인지 (종료일 이후에는 p.days를 넘을 수 있음) */
function rawDayIndex(p){
  const t=new Date(); t.setHours(0,0,0,0);
  const startStr=p.start||start;
  if(p.skipSundays) return countReadingDaysElapsed(startStr,t,true);
  const s0=new Date(startStr+'T00:00:00');
  return Math.floor((t-s0)/86400000)+1;
}
/** 오늘 이전 일정인데 아직 읽지 않았고, 건너뛰기도 하지 않은 분량 */
function backlogForPlan(p,seq){
  if(p.catchUp==='follow') return [];
  seq=seq||buildSeqForPlan(p);
  const total=seq.length;
  if(!total||!p.days) return [];
  const t=new Date(); t.setHours(0,0,0,0);
  const s0=new Date((p.start||start)+'T00:00:00');
  if(isNaN(s0.getTime())||t<s0) return [];
  const day=dayIndexForPlan(p);
  // 주일 제외 계획의 일요일에는 그 주 토요일 분량까지가 '지난 분량'
  const sunOff=p.skipSundays&&t.getDay()===0;
  const a=sunOff?Math.floor(day*total/p.days):Math.floor((day-1)*total/p.days);
  const sk=p.skipped||{};
  const out=[];
  for(let i=0;i<Math.min(a,total);i++){
    const it=seq[i], key=verseKey(it.book,it.chapter);
    if(!planChapterDone(p.id,key)&&!sk[key]) out.push({planId:p.id,book:it.book,chapter:it.chapter,key,label:chLabel(it.book,it.chapter)});
  }
  return out;
}
/** '다시 배분' 방식의 오늘 분량: 안 읽은 장을 남은 일수로 나누고, 그날 하루는 고정 */
function followItemsForPlan(p,seq){
  const today=ymdLocal(new Date());
  if(!p.snap||p.snap.d!==today){
    const sk=p.skipped||{};
    const remaining=seq.filter(it=>{const k=verseKey(it.book,it.chapter);return !planChapterDone(p.id,k)&&!sk[k];});
    const raw=rawDayIndex(p), pastEnd=raw>p.days;
    const day=Math.min(Math.max(raw,1),p.days);
    const per=pastEnd
      ? Math.max(1,Math.ceil(seq.length/p.days))               // 기간이 지났으면 원래 하루 평균 속도로
      : Math.max(1,Math.ceil(remaining.length/Math.max(1,p.days-day+1)));
    p.snap={d:today,keys:remaining.slice(0,per).map(it=>verseKey(it.book,it.chapter))};
    persistPlans();
  }
  const byKey=new Map(seq.map(it=>[verseKey(it.book,it.chapter),it]));
  return p.snap.keys.map(k=>byKey.get(k)).filter(Boolean);
}
function catchUpHtml(p,pr){
  let h='';
  const follow=p.catchUp==='follow';
  if(!follow&&pr.backlog.length){
    h+='<div class="notice" style="margin-top:12px;border-left-color:#e0a050;background:var(--card)6e8">'+
      '<b>밀린 분량 '+pr.backlog.length+'개</b> · '+safe(pr.backlog[0].label)+(pr.backlog.length>1?' 외':'')+
      '<div class="row" style="margin-top:8px;gap:6px;flex-wrap:wrap">'+
      '<button type="button" style="padding:7px 10px;font-size:13px" data-action="readBacklog" data-plan-id="'+p.id+'">밀린 분량 읽기</button>'+
      '<button type="button" class="alt" style="padding:7px 10px;font-size:13px" data-action="setCatchUp" data-plan-id="'+p.id+'" data-mode="follow">남은 기간에 다시 배분</button>'+
      '<button type="button" class="alt" style="padding:7px 10px;font-size:13px" data-action="skipBacklog" data-plan-id="'+p.id+'">건너뛰기</button>'+
      '</div></div>';
  }
  if(follow){
    h+='<div class="small" style="margin-top:10px;color:#2d7650">자동 재배분 중 · 못 읽은 장은 남은 기간에 나눠 담깁니다.</div>';
  }
  const tools=[];
  tools.push('<button type="button" class="alt" style="padding:5px 9px;font-size:12px" data-action="setCatchUp" data-plan-id="'+p.id+'" data-mode="'+(follow?'date':'follow')+'">'+(follow?'날짜대로 읽기로 돌아가기':'밀리면 자동 재배분 켜기')+'</button>');
  if(pr.skipped>0) tools.push('<button type="button" class="alt" style="padding:5px 9px;font-size:12px" data-action="unskipPlan" data-plan-id="'+p.id+'">건너뛴 '+pr.skipped+'개 되돌리기</button>');
  h+='<div class="row" style="margin-top:10px;gap:6px;flex-wrap:wrap">'+tools.join('')+'</div>';
  return h;
}
function readBacklog(planId){
  const p=savedPlans.find(x=>x.id===planId); if(!p) return;
  const items=backlogForPlan(p);
  if(!items.length){ dashboard(); return; }
  setActivePlan(planId);
  openReading(items[0].book,items[0].chapter,planId);
  renderReadPlanPreview();
}
async function skipBacklog(planId){
  const p=savedPlans.find(x=>x.id===planId); if(!p) return;
  const items=backlogForPlan(p);
  if(!items.length) return;
  if(!(await appConfirm('밀린 '+items.length+'개를 건너뛸까요?\n읽음으로 기록되지는 않으며, 밀린 분량 안내에서만 빠집니다. 언제든 되돌릴 수 있습니다.','밀린 분량'))) return;
  p.skipped=p.skipped||{};
  for(const it of items) p.skipped[it.key]=true;
  p.snap=null; persistPlans(); dashboard(); renderReadPlanPreview();
}
function unskipPlan(planId){
  const p=savedPlans.find(x=>x.id===planId); if(!p) return;
  p.skipped={}; p.snap=null; persistPlans(); dashboard(); renderReadPlanPreview();
}
function setCatchUp(planId,mode){
  const p=savedPlans.find(x=>x.id===planId); if(!p) return;
  p.catchUp=(mode==='follow')?'follow':'date';
  p.snap=null; persistPlans(); dashboard(); renderReadPlanPreview();
}


// ===== [확장 4] 말씀 알림: 캘린더(.ics) 내보내기 =====
function isMobileLike(){
  return /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&/Mac/.test(navigator.platform));
}
/** 모바일에서는 공유 시트(캘린더·사진 앱 등)로, 그 외에는 파일 다운로드로 저장 */
async function saveBlobFile(blob,filename,title){
  try{
    const file=new File([blob],filename,{type:blob.type});
    if(isMobileLike()&&navigator.canShare&&navigator.canShare({files:[file]})){
      try{ await navigator.share({files:[file],title:title||filename}); return 'shared'; }
      catch(e){ if(e&&e.name==='AbortError') return 'cancel'; }
    }
  }catch(e){}
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob); a.download=filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  return 'downloaded';
}
/** 같은 책의 연속 장은 묶어서 표기: 창세기 1–3장 · 탈출기 1장 */
function portionLabel(items){
  const groups=[];
  for(const it of items){
    const g=groups[groups.length-1];
    if(g&&g.book===it.book) g.chs.push(it.chapter); else groups.push({book:it.book,chs:[it.chapter]});
  }
  return groups.map(g=>{
    const runs=[]; let s0=g.chs[0], p0=s0;
    for(let i=1;i<=g.chs.length;i++){
      if(g.chs[i]===p0+1){ p0=g.chs[i]; continue; }
      runs.push(s0===p0?String(s0):s0+'–'+p0);
      s0=g.chs[i]; p0=s0;
    }
    return books[g.book][0]+' '+runs.join(', ')+unit(g.book);
  }).join(' · ');
}
/** 계획의 날짜별 분량 전체 (원래 일정 기준) */
function planSchedule(p){
  const seq=buildSeqForPlan(p), total=seq.length, out=[];
  if(!total||!p.days) return out;
  const d=new Date((p.start||start)+'T00:00:00');
  if(isNaN(d.getTime())) return out;
  let idx=0, guard=0;
  while(idx<p.days&&guard++<5000){
    if(!(p.skipSundays&&d.getDay()===0)){
      idx++;
      const {a,z}=chapterRangeForDay(idx,total,p.days);
      if(a<total) out.push({date:ymdLocal(d),day:idx,items:seq.slice(a,Math.min(z,total))});
    }
    d.setDate(d.getDate()+1);
  }
  return out;
}
function icsEsc(t){
  return String(t).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n');
}
/** RFC 5545: 75바이트 넘으면 줄바꿈 (한글 3바이트를 고려해 글자 단위로 자름) */
function icsFold(line){
  const enc=new TextEncoder();
  if(enc.encode(line).length<=73) return line;
  const out=[]; let cur='', bytes=0;
  for(const ch of line){
    const b=enc.encode(ch).length;
    if(bytes+b>73){ out.push(cur); cur=' '+ch; bytes=1+b; }
    else { cur+=ch; bytes+=b; }
  }
  out.push(cur);
  return out.join('\r\n');
}
function icsStamp(d){
  const z=n=>String(n).padStart(2,'0');
  return d.getUTCFullYear()+z(d.getUTCMonth()+1)+z(d.getUTCDate())+'T'+z(d.getUTCHours())+z(d.getUTCMinutes())+z(d.getUTCSeconds())+'Z';
}
function icsLocal(dateStr,h,m){
  const z=n=>String(n).padStart(2,'0');
  return dateStr.replace(/-/g,'')+'T'+z(h)+z(m)+'00';
}
function buildPlanIcs(p,entries,hh,mm,alarmMin){
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Logos//Bible Reading//KO','CALSCALE:GREGORIAN','METHOD:PUBLISH',
           'X-WR-CALNAME:'+icsEsc('로고스 · '+p.name)];
  const stamp=icsStamp(new Date());
  const origin=/^https?:/.test(location.protocol)?location.origin+'/':'';
  for(const e of entries){
    const endTotal=hh*60+mm+30, eh=Math.floor(endTotal/60)%24, em=endTotal%60;
    const label=portionLabel(e.items);
    L.push('BEGIN:VEVENT',
      'UID:'+p.id+'-'+e.date+'@logos',
      'DTSTAMP:'+stamp,
      'DTSTART:'+icsLocal(e.date,hh,mm),
      'DTEND:'+icsLocal(e.date,eh,em),
      'SUMMARY:'+icsEsc('로고스 · '+label),
      'DESCRIPTION:'+icsEsc(p.name+' '+e.day+'/'+p.days+'일차\n오늘의 통독: '+label+(origin?'\n'+origin:'')));
    if(origin) L.push('URL:'+origin);
    L.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+icsEsc('오늘의 통독: '+label),'TRIGGER:-PT'+alarmMin+'M','END:VALARM','END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.map(icsFold).join('\r\n')+'\r\n';
}
function renderIcsOptions(){
  const sel=$('icsPlan'); if(!sel) return;
  const cur=sel.value||(getActivePlan()&&getActivePlan().id)||'';
  sel.innerHTML=savedPlans.length
    ? savedPlans.map(p=>'<option value="'+safe(p.id)+'">'+safe(p.name)+'</option>').join('')
    : '<option value="">저장된 계획 없음</option>';
  if(savedPlans.some(p=>p.id===cur)) sel.value=cur;
  if($('icsTime')) $('icsTime').value=store.icsTime||'07:00';
  if($('icsAlarm')&&store.icsAlarm) $('icsAlarm').value=store.icsAlarm;
  if($('icsRange')&&store.icsRange) $('icsRange').value=store.icsRange;
}
async function exportPlanIcs(){
  const p=savedPlans.find(x=>x.id===$('icsPlan').value);
  if(!p){ toast('통독 계획을 먼저 저장해 주세요.'); return; }
  const t=($('icsTime').value||'07:00').split(':').map(Number);
  const alarm=+$('icsAlarm').value, range=$('icsRange').value;
  store.icsTime=$('icsTime').value||'07:00'; store.icsAlarm=String(alarm); store.icsRange=range;
  const today=ymdLocal(new Date());
  let entries=planSchedule(p).filter(e=>e.date>=today);
  if(range!=='all') entries=entries.slice(0,+range);
  if(!entries.length){ toast('내보낼 일정이 없습니다. 계획 기간이 이미 끝났는지 확인해 주세요.'); return; }
  const ics=buildPlanIcs(p,entries,t[0]||0,t[1]||0,alarm);
  const blob=new Blob([ics],{type:'text/calendar;charset=utf-8'});
  const r=await saveBlobFile(blob,'logos-'+p.name.replace(/[^\w가-힣]+/g,'_')+'.ics','로고스 알림');
  if(r!=='cancel') toast(entries.length+'일 분량의 알림 일정을 만들었습니다.');
}


try{ applyTheme(store.themePref||'light'); }catch(e){}
try{
  if(window.matchMedia){
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{
      if((store.themePref||'light')==='system') applyTheme('system');
    });
  }
}catch(e){}

// PWA: 서비스 워커 등록 (https 또는 localhost에서만)
if('serviceWorker' in navigator && (location.protocol==='https:'||location.hostname==='localhost')){
  window.addEventListener('load',()=>{
    navigator.serviceWorker.register('/sw.js').catch(e=>console.warn('SW 등록 실패',e));
  });
}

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
