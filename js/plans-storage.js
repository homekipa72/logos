/* plans-storage.js — 말씀의 길 상태·영속화·아카이브 */
'use strict';

/* storage: /js/storage.js */
/* 정적 데이터: /js/data.js */
// Remove legacy reading memo widget keys once; shared notes are kept.
['quick','quickReflect','quickNotes_v1','readingMemo_v1'].forEach(k=>store.removeItem(k));
let planType=store.planType==='chrono'?'chrono':'all';
let customPeriodSet=jget('customPeriods',[1,2,3,4,5,6,7,8,9,10,11,12],Array.isArray);
let customBookSet=jget('customBooks',null);
if(!Array.isArray(customBookSet)) customBookSet=[...Array(books.length).keys()];
// 저장된 말씀의 길·연대순 통독 — 프로그램마다 현재 계획 1개씩 보관한다(v199).
let savedPlans=[];
try{ savedPlans=JSON.parse(store.savedPlans||'[]'); if(!Array.isArray(savedPlans)) savedPlans=[]; }catch(e){ savedPlans=[]; }
try{ store.removeItem('planType'); store.removeItem('start'); }catch(e){}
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
let planSeq=[];

function persistPlans(){ store.savedPlans=JSON.stringify(savedPlans); }
function persistCompletedPlans(){store.completedPlans_v1=JSON.stringify(completedPlans)}
function archiveIfComplete(id){const p=savedPlans.find(x=>x.id===id);if(!p)return;const pr=planProgress(p);if(pr.total&&pr.done===pr.total){if(!completedPlans.some(x=>x.id===id)){completedPlans.push({...p,status:'completed',completedAt:new Date().toISOString()});persistCompletedPlans()}savedPlans=savedPlans.filter(x=>x.id!==id);persistPlans();if(activePlanId===id)setActivePlan((savedPlans.find(x=>planStatus(x)==='in_progress')||{}).id||'')}}
function recoverCompletedPlans(){savedPlans.slice().forEach(p=>archiveIfComplete(p.id))}
function persistLastRead(){ store.lastReadByPlan=JSON.stringify(lastReadByPlan); }
function savePlanReadingState(){store.planReadingState_v1=JSON.stringify(planReadingState)}
function persistCumulativeReading(){store.cumulativeReading_v1=JSON.stringify(cumulativeReading)}
function recordCumulative(id,key,verses){if(!id)return;const uid=String(id)+'|'+String(key);const prior=cumulativeReading[uid]||{planId:String(id),key:String(key)};prior.verses=Array.isArray(verses)?[...new Set(verses)].sort((a,b)=>a-b):(prior.verses||[]);prior.done=!!(planState(id).chapters[key]);prior.updatedAt=new Date().toISOString();if(prior.done||prior.verses.length||cumulativeReading[uid])cumulativeReading[uid]=prior;persistCumulativeReading()}
function backfillCumulative(){for(const [id,st] of Object.entries(planReadingState)){for(const key of new Set([...Object.keys(st.chapters||{}),...Object.keys(st.verses||{})]))recordCumulative(id,key,st.verses&&st.verses[key])}}
/* 계획으로 장을 완료해도 전역 통독 기록(chapterRead_v1)에 반영한다.
 * 증표·인증서 발급은 전역 기록을 기준으로 판단하므로, 계획 완료만으로는
 * 발급이 막히는 일이 없게 한다. 해제는 전역 기록을 지우지 않는다(기존 동작 유지). */
function mirrorChapterDoneGlobal(key,verseNumbers){
  try{
    if(typeof chapterRead!=='undefined'&&chapterRead) chapterRead[key]=true;
    if(typeof verseRead!=='undefined'&&verseRead&&Array.isArray(verseNumbers)&&verseNumbers.length) verseRead[key]=verseNumbers.slice();
    if(typeof saveVerseData==='function') saveVerseData();
  }catch(e){}
}
function setPlanChapterDone(id,key,done,verseNumbers){if(!id)return;const st=planState(id);if(done)st.chapters[key]=true;else delete st.chapters[key];if(Array.isArray(verseNumbers)){if(verseNumbers.length)st.verses[key]=verseNumbers;else delete st.verses[key]}else if(!done)delete st.verses[key];savePlanReadingState();recordCumulative(id,key,st.verses[key]||[]);if(done){mirrorChapterDoneGlobal(key,verseNumbers);archiveIfComplete(id);setTimeout(()=>{dashboard();renderSavedPlans()},0)}}
function togglePlanVerse(id,key,verseNo){const st=planState(id);let arr=Array.isArray(st.verses[key])?st.verses[key]:[];if(st.chapters[key]&&currentVerses.length)arr=currentVerses.map(v=>v.n);st.verses[key]=arr.includes(verseNo)?arr.filter(n=>n!==verseNo):[...arr,verseNo].sort((a,b)=>a-b);if(currentVerses.length&&st.verses[key].length===currentVerses.length)st.chapters[key]=true;else delete st.chapters[key];if(!st.verses[key].length)delete st.verses[key];savePlanReadingState();recordCumulative(id,key,st.verses[key]||[]);if(st.chapters[key]){mirrorChapterDoneGlobal(key,st.verses[key]);archiveIfComplete(id);setTimeout(()=>{dashboard();renderSavedPlans();renderCompletedPlans()},0)}}
function setActivePlan(id){
  activePlanId=id||'';
  store.activePlanId=activePlanId;
}
function planProgramId(plan){
  return plan&&plan.planType==='chrono'?'chrono':'malssumgil';
}
function planStatus(plan){
  return plan&&plan.status==='paused'?'paused':'in_progress';
}
function getSavedPlan(programId){
  if(!savedPlans.length) return null;
  if(programId) return savedPlans.find(x=>planProgramId(x)===programId)||null;
  return savedPlans.find(x=>x.id===activePlanId)||
    savedPlans.find(x=>planStatus(x)==='in_progress')||savedPlans[0]||null;
}
function getActivePlan(programId){
  if(!savedPlans.length) return null;
  let p=savedPlans.find(x=>x.id===activePlanId&&planStatus(x)==='in_progress'&&
    (!programId||planProgramId(x)===programId));
  if(!p) p=savedPlans.find(x=>planStatus(x)==='in_progress'&&
    (!programId||planProgramId(x)===programId));
  return p||null;
}
function rememberLastRead(bi, ch, planId){
  const pid=planId||activeReadPlanId;
  if(!pid) return;
  lastReadByPlan[pid]={book:+bi, chapter:+ch, at:new Date().toISOString()};
  persistLastRead();
}
function archivePlan(planId){const p=savedPlans.find(x=>x.id===planId);if(!p)return;const pr=planProgress(p);if(pr.total&&pr.done>=pr.total){if(!completedPlans.some(x=>x.id===p.id)){completedPlans.push({...p,status:'completed',completedAt:new Date().toISOString()});persistCompletedPlans()}savedPlans=savedPlans.filter(x=>x.id!==p.id);persistPlans();dashboard();renderCompletedPlans()}}

/* E2E/디버그용 전역 노출 */
try{
  window.setPlanChapterDone = setPlanChapterDone;
  window.planChapterDone = planChapterDone;
  window.archiveIfComplete = archiveIfComplete;
  window.getActivePlan = getActivePlan;
  window.getSavedPlan = getSavedPlan;
  window.planProgramId = planProgramId;
  window.planStatus = planStatus;
}catch(e){}
