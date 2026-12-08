/* home.js — 홈 화면(오늘 분량·계획 요약·이어 읽기) */

'use strict';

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

/* 홈 대표 버튼: 정식 구현은 js/plans-ui.js의 homeHeroState()
 * (v141, 원격) — 표시와 이동이 한곳의 판정을 공유한다.
 * 로컬 Step 1의 homeNextAction()/applyHomeHeroAction()은 같은 기능의
 * 병렬 구현이어서 리베이스에서 제거했다. */

function dashboard(){
  const t=$('today');
  if(t) t.textContent=new Date().toLocaleDateString('ko-KR',{year:'numeric',month:'long',day:'numeric',weekday:'long'});
  try{ renderHomeTodayCta(); }catch(e){}
  try{ renderHomeHeroPlanBtn(); }catch(e){}
  /* 6단계: 홈 하단 순례 계획 목록을 없앤다. 홈 진입점은 히어로 하단
   * "말씀의 길 걷기 / 순례 만들기" 버튼 하나뿐이다. */
  try{ renderVerseMeditations(); }catch(e){}
  try{renderCompletedPlans()}catch(e){}
}

function resumeLastRead(){
  const p=getActivePlan();
  if(!p){ view('read'); return; }
  openPlanReading(p.id,'last');
}
