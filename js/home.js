/* home.js — 홈 화면(오늘 분량·계획 요약·이어 읽기) */

'use strict';

function startItemsForPlan(p){
  const backlog=backlogForPlan(p).map(it=>({...it,done:false,planName:p.name||'',period:0}));
  const today=todayItemsForPlan(p).filter(t=>!t.done);
  const mode=p.readOrder||'backlogFirst';
  if(mode==='todayFirst')return [...today,...backlog.filter(b=>!today.some(t=>t.key===b.key))];
  if(mode==='mix'){
    const old=backlog.filter(b=>!today.some(t=>t.key===b.key)),out=[];
    for(let i=0;i<Math.max(old.length,today.length);i++){if(old[i])out.push(old[i]);if(today[i])out.push(today[i]);}
    return out;
  }
  return [...backlog,...today.filter(t=>!backlog.some(b=>b.key===t.key))];
}

/* 홈 대표 버튼: 정식 구현은 js/plans-ui.js의 homeHeroState()
 * (v141, 원격) — 표시와 이동이 한곳의 판정을 공유한다.
 * 로컬 Step 1의 homeNextAction()/applyHomeHeroAction()은 같은 기능의
 * 병렬 구현이어서 리베이스에서 제거했다. */


/* 시작하기 창(v168, A안): 걷기 계획이 없을 때만 메인 진입 시 띄운다.
 * 계획 유무는 homeHeroState()의 noPlan 판정을 그대로 재사용한다.
 * X 닫기는 이번 접속(페이지 로드) 안에서만 유효하고, 「오늘 하루 보지
 * 않기」는 기기 날짜(YYYY-MM-DD)를 저장해 오늘은 다시 뜨지 않는다. */
const START_WINDOW_HIDDEN_KEY='startWindowHiddenDate_v1';
let startWindowClosedThisSession=false;
let startWindowReturnFocus=null;
function startWindowTodayKey(now){
  const d=now||new Date();
  const pad=(n)=>String(n).padStart(2,'0');
  return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
}
function shouldShowStartWindow(state,hiddenDate,todayKey,closedThisSession){
  return state==='noPlan'&&!closedThisSession&&hiddenDate!==todayKey;
}
function startWindowKeydown(e){
  const modal=$('startWindow');
  if(!modal||modal.classList.contains('hidden'))return;
  if(e.key==='Escape'){ e.preventDefault(); closeStartWindow(); return; }
  if(e.key!=='Tab')return;
  const focusables=Array.from(modal.querySelectorAll('button:not([disabled])'));
  if(!focusables.length)return;
  const first=focusables[0],last=focusables[focusables.length-1];
  if(e.shiftKey&&document.activeElement===first){ e.preventDefault(); last.focus(); }
  else if(!e.shiftKey&&document.activeElement===last){ e.preventDefault(); first.focus(); }
}
function maybeShowStartWindow(){
  const modal=$('startWindow');
  if(!modal||!modal.classList.contains('hidden'))return;
  const home=$('home');
  if(!home||home.classList.contains('hidden'))return;
  let state='';
  try{ state=homeHeroState().state; }catch(e){ return; }
  let hiddenDate=null;
  try{ hiddenDate=store.getItem(START_WINDOW_HIDDEN_KEY); }catch(e){}
  if(!shouldShowStartWindow(state,hiddenDate,startWindowTodayKey(),startWindowClosedThisSession))return;
  startWindowReturnFocus=document.activeElement||null;
  modal.classList.remove('hidden');
  modal.setAttribute('aria-hidden','false');
  document.addEventListener('keydown',startWindowKeydown);
  const closeBtn=$('startWindowCloseBtn');
  if(closeBtn&&typeof closeBtn.focus==='function')closeBtn.focus();
}
function closeStartWindow(){
  startWindowClosedThisSession=true;
  const modal=$('startWindow');
  if(modal){ modal.classList.add('hidden'); modal.setAttribute('aria-hidden','true'); }
  document.removeEventListener('keydown',startWindowKeydown);
  if(startWindowReturnFocus&&typeof startWindowReturnFocus.focus==='function'){
    try{ startWindowReturnFocus.focus(); }catch(e){}
  }
  startWindowReturnFocus=null;
}
function hideStartWindowToday(){
  try{ store.setItem(START_WINDOW_HIDDEN_KEY,startWindowTodayKey()); }catch(e){}
  closeStartWindow();
}
function startWindowGoPlan(){
  startWindowReturnFocus=null;
  closeStartWindow();
  if(typeof window!=='undefined'&&typeof window.openGuideDestination==='function')window.openGuideDestination('plan');
  else if(typeof view==='function')view('plan');
}
function dashboard(){
  try{ renderLogosPrograms(); }catch(e){}
  /* 6단계: 홈 하단 순례 계획 목록은 없앴다. v187부터 히어로 아래
   * Logos 홈 프로그램 목록 카드가 프로그램 진입점을 맡는다. */
  
  try{renderCompletedPlans()}catch(e){}
  try{ maybeShowStartWindow(); }catch(e){}
}

function resumeLastRead(){
  const p=getActivePlan();
  if(!p){ view('read'); return; }
  openPlanReading(p.id,'last');
}
