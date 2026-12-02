/* plans.js — 통독 계획·진도·밀린 분량 */
'use strict';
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
let planSkipSundays=false;
let planCalendarDays=365;
let completedPlans=jget('completedPlans_v1',[],Array.isArray);
let verseShelf=jget('verseShelf_v1',[],Array.isArray);
function persistVerseShelf(){ store.verseShelf_v1=JSON.stringify(verseShelf); }
let activePlanId=store.activePlanId||'';
let editingPlanId='';
let editingPlanSnapshot=null;
let lastReadByPlan={};
try{ lastReadByPlan=JSON.parse(store.lastReadByPlan||'{}')||{}; }catch(e){ lastReadByPlan={}; }
let activeReadPlanId='';
let planReadingState={};
try{ planReadingState=JSON.parse(store.planReadingState_v1||'{}')||{}; }catch(e){ planReadingState={}; }
let cumulativeReading={};
try{ cumulativeReading=JSON.parse(store.cumulativeReading_v1||'{}')||{}; if(!cumulativeReading||typeof cumulativeReading!=='object') cumulativeReading={}; }catch(e){ cumulativeReading={}; }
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
let planSeq=[];

function persistPlans(){ store.savedPlans=JSON.stringify(savedPlans); }
function persistCompletedPlans(){store.completedPlans_v1=JSON.stringify(completedPlans)}
function archiveIfComplete(id){const p=savedPlans.find(x=>x.id===id);if(!p)return;const pr=planProgress(p);if(pr.total&&pr.done===pr.total){if(!completedPlans.some(x=>x.id===id)){completedPlans.push({...p,completedAt:new Date().toISOString()});persistCompletedPlans()}savedPlans=savedPlans.filter(x=>x.id!==id);persistPlans();if(activePlanId===id)setActivePlan(savedPlans[0]?.id||'')}}
function recoverCompletedPlans(){savedPlans.slice().forEach(p=>archiveIfComplete(p.id))}
function persistLastRead(){ store.lastReadByPlan=JSON.stringify(lastReadByPlan); }
function savePlanReadingState(){store.planReadingState_v1=JSON.stringify(planReadingState)}
function persistCumulativeReading(){store.cumulativeReading_v1=JSON.stringify(cumulativeReading)}
function recordCumulative(id,key,verses){if(!id)return;const uid=String(id)+'|'+String(key);const prior=cumulativeReading[uid]||{planId:String(id),key:String(key)};prior.verses=Array.isArray(verses)?[...new Set(verses)].sort((a,b)=>a-b):(prior.verses||[]);prior.done=!!(planState(id).chapters[key]);prior.updatedAt=new Date().toISOString();if(prior.done||prior.verses.length||cumulativeReading[uid])cumulativeReading[uid]=prior;persistCumulativeReading()}
function backfillCumulative(){for(const [id,st] of Object.entries(planReadingState)){for(const key of new Set([...Object.keys(st.chapters||{}),...Object.keys(st.verses||{})]))recordCumulative(id,key,st.verses&&st.verses[key])}}
function planState(id){if(!id)return null;if(!planReadingState[id])planReadingState[id]={chapters:{},verses:{}};const st=planReadingState[id];if(!st.chapters)st.chapters={};if(!st.verses)st.verses={};return st}
function planChapterDone(id,key){const st=planReadingState[id];return !!(st&&st.chapters&&st.chapters[key])}
function planVerseMarks(id,key){const st=planReadingState[id];return st&&st.verses&&Array.isArray(st.verses[key])?st.verses[key]:[]}
function setPlanChapterDone(id,key,done,verseNumbers){if(!id)return;const st=planState(id);if(done)st.chapters[key]=true;else delete st.chapters[key];if(Array.isArray(verseNumbers)){if(verseNumbers.length)st.verses[key]=verseNumbers;else delete st.verses[key]}else if(!done)delete st.verses[key];savePlanReadingState();recordCumulative(id,key,st.verses[key]||[]);if(done){archiveIfComplete(id);setTimeout(()=>{dashboard();renderSavedPlans()},0)}}
function togglePlanVerse(id,key,verseNo){const st=planState(id);let arr=Array.isArray(st.verses[key])?st.verses[key]:[];if(st.chapters[key]&&currentVerses.length)arr=currentVerses.map(v=>v.n);st.verses[key]=arr.includes(verseNo)?arr.filter(n=>n!==verseNo):[...arr,verseNo].sort((a,b)=>a-b);if(currentVerses.length&&st.verses[key].length===currentVerses.length)st.chapters[key]=true;else delete st.chapters[key];if(!st.verses[key].length)delete st.verses[key];savePlanReadingState();recordCumulative(id,key,st.verses[key]||[]);if(st.chapters[key]){archiveIfComplete(id);setTimeout(()=>{dashboard();renderSavedPlans();renderCompletedPlans()},0)}}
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
function archivePlan(planId){const p=savedPlans.find(x=>x.id===planId);if(!p)return;const pr=planProgress(p);if(pr.total&&pr.done>=pr.total){if(!completedPlans.some(x=>x.id===p.id)){completedPlans.push({...p,completedAt:new Date().toISOString()});persistCompletedPlans()}savedPlans=savedPlans.filter(x=>x.id!==p.id);persistPlans();dashboard();renderCompletedPlans()}}
async function deleteCompletedPlan(id){if(!(await appConfirm('완료 기록을 영구 삭제할까요?','완료 기록 삭제')))return;completedPlans=completedPlans.filter(x=>x.id!==id);persistCompletedPlans();renderCompletedPlans()}
function renderCompletedPlans(){const el=$('completedPlansList');if(!el)return;el.innerHTML=completedPlans.length?completedPlans.slice().reverse().map(p=>{const pr=planProgress({...p,id:p.id});return '<article class="card"><b>'+safe(p.name)+'</b><div class="small muted">완료 '+new Date(p.completedAt).toLocaleDateString('ko-KR')+' · '+(p.start||'')+' · '+pr.done+'/'+pr.total+' ('+pr.pct+'%)</div><div class="row"><button class="alt" data-action="deleteCompletedPlan" data-plan-id="'+safe(p.id)+'">기록 삭제</button></div></article>'}).join(''):'<p class="small muted">완료한 통독 계획이 여기에 보관됩니다.</p>'}
function totalChapters(){return planSeq.length}
function flatChapter(index){if(index<0)index=0;if(index>=planSeq.length)index=planSeq.length-1;return planSeq[index]}
function dailyRange(){let elapsed=Math.max(1,Math.floor((Date.now()-new Date(start+'T00:00:00'))/86400000)+1),day=Math.min(days,elapsed),total=totalChapters(),{a,z}=chapterRangeForDay(day,total,days);return{day,a,z}}
function renderHomePlans(){
  const el=$('homePlanList');
  if(!el) return;
  if(!savedPlans.length){
    el.innerHTML=
      '<div class="card home-plan-empty">'+
        '<p class="muted m-0-0-6">진행 중인 통독 계획이 없습니다.</p>'+
        '<p class="small muted m-0-0-12">통독 계획 만들기로 범위·기간을 정해 보세요. (최대 4개)</p>'+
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
          '<div class="small mt-4">상태 · <b>'+safe(pr.status)+'</b></div>'+
        '</div>'+
        '<div class="home-plan-pct">'+
          '<div class="metric">'+pr.pct+'%</div>'+
          '<div class="small muted">'+pr.done+'/'+pr.total+'</div>'+
        '</div>'+
      '</div>'+
      '<div class="progress mt-12" role="progressbar" aria-valuenow="'+pr.pct+'" aria-valuemin="0" aria-valuemax="100" aria-label="'+safe(p.name)+' 진행률 '+pr.pct+'%"><span data-pct="'+pr.pct+'" class="progress-fill"></span></div>'+
      '<div class="small muted mt-8">구약 '+otnt.otD+'/'+otnt.otT+' ('+otnt.otP+'%) · 신약 '+otnt.ntD+'/'+otnt.ntT+' ('+otnt.ntP+'%)</div>'+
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
          '<p class="small muted mt-6">아직 저장된 계획이 없습니다. 범위와 기간을 정해 통독을 시작해 보세요.</p>'+
        '</div>'+
        '<div class="row row gap-8 flex-wrap"><button type="button" class="alt" data-action="view" data-arg="notes">오늘의 묵상 작성</button><button type="button" class="home-cta-btn" data-action="view" data-arg="plan" aria-label="통독 계획 만들기">통독 계획 만들기</button></div>'+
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
          '<p class="small mt-6"><b>'+safe(pick.name)+'</b>'+
          (allDone?' <span class="muted">· 오늘 분량을 모두 읽었습니다</span>':' <span class="muted">· 오늘 배정 없음</span>')+
          '</p>'+
        '</div>'+
        '<div class="row row gap-8 flex-wrap"><button type="button" class="alt" data-action="view" data-arg="notes">오늘의 묵상 작성</button><button type="button" class="home-cta-btn" data-action="openPlanReading" data-plan-id="'+safe(pick.id)+'" data-mode="today" aria-label="성경 읽기">성경 읽기</button></div>'+
      '</div>';
    return;
  }
  const first=items[0];
  el.innerHTML=
    '<div class="row home-cta-row">'+
      '<div class="home-cta-copy">'+
        '<div class="home-cta-label">오늘 할 일</div>'+
        '<p class="small muted m-4-0-0">오늘의 통독을 마친 뒤 「오늘의 묵상 작성」에서 성경 구절과 묵상, 실천 다짐을 기록해 보세요.</p>'+
        '<p class="small mt-6"><b>'+safe(first.label)+'</b>'+
        ' <span class="muted">· '+safe(pick.name)+
        (items.length>1?' · 외 '+(items.length-1)+'개':'')+
        '</span></p>'+
      '</div>'+
      '<div class="row row gap-8 flex-wrap"><button type="button" class="alt" data-action="view" data-arg="notes">오늘의 묵상 작성</button><button type="button" class="home-cta-btn" data-plan-id="'+safe(pick.id)+'" data-action="openPlanReading" data-mode="today" aria-label="지금 읽기">지금 읽기</button></div>'+
    '</div>';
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
function preview(){days=effectiveDays();start=$('start').value||start;let r=dailyRange();if(r.z<=r.a){$('preview').innerHTML='<div class="metric">제 '+r.day+'일차 / '+days+'일 · 총 '+totalChapters()+'개 분량</div><p>오늘 배정된 분량이 없습니다. 이 기간에는 읽기 일정이 없는 날이 포함됩니다.</p><div class="progress"><span data-pct="'+Math.min(100,r.day/days*100)+'" class="progress-fill"></span></div>';return}let first=flatChapter(r.a),last=flatChapter(Math.min(totalChapters()-1,r.z-1));
let periodHtml='';
if(planType==='chrono'&&first.period){
  const p=periods[first.period-1];
  periodHtml='<div class="period-card" data-bg="'+p.color+'22" data-border-left="4px solid '+p.color+'"><b data-color="'+(p.id===12?'#334155':p.color)+'">'+p.name+'</b> <span class="small muted">'+p.desc+'</span></div>';
}
$('preview').innerHTML='<div class="metric">제 '+r.day+'일차 / '+days+'일 · 총 '+totalChapters()+'개 분량</div>'+periodHtml+'<p>오늘 권장 분량: '+chLabel(first.book,first.chapter)+(r.z-r.a>1?' – '+chLabel(last.book,last.chapter):'')+' ('+(r.z-r.a)+'개)</p><div class="progress"><span data-pct="'+Math.min(100,r.day/days*100)+'" class="progress-fill"></span></div>';renderPlanSchedulePreview()}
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
    el.innerHTML='<span class="color-danger">이 범위에 분량이 없습니다. 책을 선택해 주세요.</span>';
    return;
  }
  const bookMap=new Map();
  for(const it of planSeq){
    if(!bookMap.has(it.book)) bookMap.set(it.book,0);
    bookMap.set(it.book, bookMap.get(it.book)+1);
  }
  const booksHtml=[...bookMap.entries()].map(([bi,n])=>safe(books[bi][0])+' <span class="muted">('+n+unit(bi)+')</span>').join(' · ');
  const first=planSeq[0], last=planSeq[planSeq.length-1];
  el.innerHTML='<b>개별 선택 미리보기</b> · 총 <b>'+total+'</b>개 분량<br><span class="muted">'+chLabel(first.book,first.chapter)+' → '+chLabel(last.book,last.chapter)+'</span><div class="line-1-5">'+booksHtml+'</div>';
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
    '<p class="small muted mb-8">저장 후 오늘의 통독에 표시될 카드 미리보기</p>'+
    '<div class="card border-gold">'+
      '<div class="row-between-start">'+
        '<div><div class="eyebrow">READING PLAN</div><h2 class="font-title-navy">'+safe(name)+'</h2>'+
        '<div class="small muted">기한 '+safe(periodText)+'</div>'+
        '<div class="small mt-4">상태 · <b>'+status+'</b></div></div>'+
        '<div class="text-right"><div class="metric font-metric">0%</div><div class="small muted">0/'+total+'</div></div>'+
      '</div>'+
      '<div class="progress mt-12"><span data-pct="0" class="progress-fill"></span></div>'+
      '<div class="row mt-14 flex-wrap gap-8">'+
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
    return '<div class="plan-card-block"><div class="row-between-start"><div><b>'+safe(p.name)+'</b><div class="small muted">'+p.start+' 시작 · '+p.days+'일 · '+done+'/'+seq.length+' ('+pct+'%)</div><div class="progress mt-6"><span data-pct="'+pct+'" class="progress-fill"></span></div></div><div class="row gap-6"><button type="button" class="alt btn-compact-sm" data-action="editSavedPlan" data-plan-id="'+safe(p.id)+'">편집</button><button type="button" class="alt btn-compact-sm" data-action="deleteSavedPlan" data-arg="'+idx+'">삭제</button></div></div></div>';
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
    return '<label class="period-check-label"><input type="checkbox" class="mt-3" data-pid="'+p.id+'" '+(on?'checked':'')+' data-change="toggleCustomPeriod" data-arg="'+p.id+'"><span class="min-w-0"><span class="flex-align-gap-6"><span class="swatch" data-bg="'+p.color+'" data-border="'+(p.id===12?'1px solid #cbd5e1':'none')+'"></span><b>'+p.name+'</b></span><span class="small muted block mt-4">'+booksLabel+'</span></span></label>';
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
    return '<label class="flex-align-gap-6 pad-6-12"><input type="checkbox" '+(on?'checked':'')+' data-change="toggleCustomBook" data-arg="'+bi+'"><span>'+b[0]+'</span></label>';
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
        '<p class="muted m-0-0-8">저장된 통독 계획이 없습니다.</p>'+
        '<p class="small muted m-0-0-12">오늘의 통독에서 계획을 만들면 여기에 계획별 진도가 표시됩니다.</p>'+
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
        '<div class="row justify-between"><span>'+safe(books[bi][0])+'</span>'+
        '<span class="muted">'+row.done+'/'+row.total+' · '+bp+'%</span></div>'+
        '<div class="progress"><span data-pct="'+bp+'" class="progress-fill"></span></div></div>';
    }).join('');

    return '<article class="stats-plan-card">'+
      '<div class="row row-between-start">'+
        '<div>'+
          '<b class="color-navy">'+safe(p.name)+'</b>'+
          '<div class="small muted mt-3">'+
            safe(planTypeLabel(p.planType))+' · '+safe(p.start||'')+' 시작'+
            (pr.endStr?' · '+pr.endStr+'까지':'')+(planPaceMode(p)==='flexible'?' · 여유 모드 · 기본 '+safe(pr.baseEndStr)+' → 예상 '+safe(pr.endStr)+(pr.extensionDays?' (+'+pr.extensionDays+'일)':' (일정 정상)'):'')+
            (p.skipSundays?' · 주일 제외':'')+
          '</div>'+
        '</div>'+
        '<span class="status '+stClass+'">'+safe(pr.status)+'</span>'+
      '</div>'+
      '<div class="row mt-10 justify-between">'+
        '<span><b>'+pr.done+'</b><span class="muted"> / '+pr.total+'장</span></span>'+
        '<span class="muted">'+pr.pct+'%</span>'+
      '</div>'+
      '<div class="progress mt-6" role="progressbar" aria-valuenow="'+pr.pct+'" aria-valuemin="0" aria-valuemax="100" aria-label="'+safe(p.name)+' '+pr.pct+'%"><span data-pct="'+pr.pct+'" class="progress-fill"></span></div>'+
      '<div class="stats-otnt-mini">'+
        '<div><span class="small">구약</span> <span class="muted">'+otnt.otD+'/'+otnt.otT+' · '+otnt.otP+'%</span>'+
        '<div class="progress"><span data-pct="'+otnt.otP+'" class="progress-ot"></span></div></div>'+
        '<div><span class="small">신약</span> <span class="muted">'+otnt.ntD+'/'+otnt.ntT+' · '+otnt.ntP+'%</span>'+
        '<div class="progress"><span data-pct="'+otnt.ntP+'" class="progress-nt"></span></div></div>'+
      '</div>'+
      '<div class="row small mt-10 gap-8 flex-wrap">'+
        '<span>오늘 <b>'+todayDone+'/'+today.length+'</b></span>'+
        '<span>밀림 <b>'+(pr.backlog?pr.backlog.length:0)+'</b></span>'+
        (pr.skipped?'<span>건너뜀 <b>'+pr.skipped+'</b></span>':'')+
      '</div>'+
      '<div class="row mt-10 gap-8 flex-wrap">'+
        '<button type="button" data-plan-id="'+safe(p.id)+'" data-action="openPlanReading" data-mode="today" aria-label="'+safe(p.name)+' 성경 읽기">성경 읽기</button>'+
      '</div>'+
      (bookRows
        ? '<details class="mt-10"><summary class="small cursor-strong">책별 진도 · 오늘 목록</summary>'+
          '<div class="mt-8">'+bookRows+
          (today.length?'<div class="small mt-10"><b>오늘</b> · '+today.map(it=>safe(it.label)+(it.done?' ✓':'')).join(' · ')+'</div>':'')+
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
  el.innerHTML='<label>계획 <select data-change="weeklyPlan">'+savedPlans.map(x=>'<option value="'+safe(x.id)+'" '+(x.id===p.id?'selected':'')+'>'+safe(x.name)+'</option>').join('')+'</select></label><div class="grid mt-10"><div class="card soft-card">이번 주 완료<div class="metric">'+weekDone+' / '+weekTotal+'</div></div><div class="card soft-card">연속 달성 읽기일<div class="metric">'+streak+'일</div></div></div><div class="progress"><span data-pct="'+(weekTotal?Math.round(weekDone/weekTotal*100):0)+'" class="progress-fill"></span></div><p class="small muted">이번 주 일정 기준으로 계산합니다. '+(planPaceMode(p)==='flexible'?'여유 모드 종료일 조정과는 별도 표기입니다.':'')+'</p>'+(needs&&p.catchUp!=='follow'?'<button type="button" class="alt" data-plan-id="'+safe(p.id)+'" data-action="rebalanceRemainingPlan">남은 기간에 부족분 자동 재배분</button>':p.catchUp==='follow'?'<div class="small color-navy">남은 분량을 자동 재배분 중입니다.</div>':'');
}
function rebalanceRemainingPlan(planId){const p=savedPlans.find(x=>x.id===planId);if(!p)return;p.catchUp='follow';p.snap=null;persistPlans();dashboard();stats();}
function ymdLocal(d){ const z=n=>String(n).padStart(2,'0'); return d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate()); }
function rawDayIndex(p){
  const t=new Date(); t.setHours(0,0,0,0);
  const startStr=p.start||start;
  if(p.skipSundays) return countReadingDaysElapsed(startStr,t,true);
  const s0=new Date(startStr+'T00:00:00');
  return Math.floor((t-s0)/86400000)+1;
}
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
    h+='<div class="notice mt-12 soft-panel">'+
      '<b>밀린 분량 '+pr.backlog.length+'개</b> · '+safe(pr.backlog[0].label)+(pr.backlog.length>1?' 외':'')+
      '<div class="row flex-wrap-gap-6-mt-8">'+
      '<button type="button" class="btn-compact" data-action="readBacklog" data-plan-id="'+p.id+'">밀린 분량 읽기</button>'+
      '<button type="button" class="alt btn-compact" data-action="setCatchUp" data-plan-id="'+p.id+'" data-mode="follow">남은 기간에 다시 배분</button>'+
      '<button type="button" class="alt btn-compact" data-action="skipBacklog" data-plan-id="'+p.id+'">건너뛰기</button>'+
      '</div></div>';
  }
  if(follow){
    h+='<div class="small mt-10">자동 재배분 중 · 못 읽은 장은 남은 기간에 나눠 담깁니다.</div>';
  }
  const tools=[];
  tools.push('<button type="button" class="alt btn-compact-xs" data-action="setCatchUp" data-plan-id="'+p.id+'" data-mode="'+(follow?'date':'follow')+'">'+(follow?'날짜대로 읽기로 돌아가기':'밀리면 자동 재배분 켜기')+'</button>');
  if(pr.skipped>0) tools.push('<button type="button" class="alt btn-compact-xs" data-action="unskipPlan" data-plan-id="'+p.id+'">건너뛴 '+pr.skipped+'개 되돌리기</button>');
  h+='<div class="row flex-wrap-gap-6-mt-8">'+tools.join('')+'</div>';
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

rebuildPlanSeq();

/* E2E/디버그용 전역 노출 */
try{
  window.setPlanChapterDone = setPlanChapterDone;
  window.planChapterDone = planChapterDone;
  window.archiveIfComplete = archiveIfComplete;
  window.getActivePlan = getActivePlan;
}catch(e){}
