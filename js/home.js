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

function dashboard(){
  const t=$('today');
  if(t) t.textContent=new Date().toLocaleDateString('ko-KR',{year:'numeric',month:'long',day:'numeric',weekday:'long'});
  try{ renderHomeTodayCta(); }catch(e){}
  try{ renderHomeHeroPlanBtn(); }catch(e){}
  renderHomePlans();
  // 히어로 하단 버튼 하나(2단계b): 계획이 없으면 "순례 만들기", 있으면 "순례의 길 걷기"로
  // 문구가 바뀐다. 계획을 만들거나 삭제하면 dashboard()가 다시 불려 문구가 바로 바뀐다.
  // 계획 0개면 진행 중 목록 안내만 숨긴다.
  const has=!!(savedPlans&&savedPlans.length);
  const hi=$('homeHint'); if(hi) hi.classList.toggle('hidden', !has);
  try{ renderVerseMeditations(); }catch(e){}
  try{renderCompletedPlans()}catch(e){}
}

function resumeLastRead(){
  const p=getActivePlan();
  if(!p){ view('read'); return; }
  openPlanReading(p.id,'last');
}
