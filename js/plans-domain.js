/* plans-domain.js — 통독 일정·진도 도메인 계산 */
'use strict';

function planState(id){if(!id)return null;if(!planReadingState[id])planReadingState[id]={chapters:{},verses:{}};const st=planReadingState[id];if(!st.chapters)st.chapters={};if(!st.verses)st.verses={};return st}
function planChapterDone(id,key){const st=planReadingState[id];return !!(st&&st.chapters&&st.chapters[key])}
function planVerseMarks(id,key){const st=planReadingState[id];return st&&st.verses&&Array.isArray(st.verses[key])?st.verses[key]:[]}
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
  const elapsedCalendarDays=calendarDaysInclusive(start,today);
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
/* 달력 일수(양끝 포함): 로컬 자정끼리 빼면 DST 전환을 지나는 구간에서 23시간짜리
 * 날 때문에 하루가 적게 나온다(2027-03-14 전환 포함 구간). Date.UTC 기준 날짜만으로
 * 세면 시간대와 무관하게 정확하다. plans-domain.js와 plans-ui.js에 같은 헬퍼가
 * 있다: 테스트가 plans-ui 함수를 단독으로 꺼내 실행하기 때문이다. */
function calendarDaysInclusive(a,b){
  if(!a||!b||isNaN(a.getTime())||isNaN(b.getTime())) return 0;
  return Math.floor((Date.UTC(b.getFullYear(),b.getMonth(),b.getDate())-Date.UTC(a.getFullYear(),a.getMonth(),a.getDate()))/86400000)+1;
}
function rawPlanReadingDay(p,atDate){
  const t=new Date(atDate||Date.now());t.setHours(0,0,0,0);
  const startStr=p.start||start;
  if(p.skipSundays)return countReadingDaysElapsed(startStr,t,true);
  const s=new Date(startStr+'T00:00:00');
  return calendarDaysInclusive(s,t);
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
function totalChapters(){return planSeq.length}
function flatChapter(index){if(index<0)index=0;if(index>=planSeq.length)index=planSeq.length-1;return planSeq[index]}
function dailyRange(){let elapsed=Math.max(1,calendarDaysInclusive(new Date(start+'T00:00:00'),new Date())),day=Math.min(days,elapsed),total=totalChapters(),{a,z}=chapterRangeForDay(day,total,days);return{day,a,z}}
function effectiveDays(){
  // 통합 흐름: autoDays / 숨은 days 셀렉트 동기화값 사용
  if($('days') && $('days').value==='customDays') return Math.max(7, Math.min(2000, +($('customDays')&&$('customDays').value)||365));
  if($('days') && $('days').value && $('days').value!=='customDays') return +$('days').value;
  return Math.max(7, Math.min(2000, +($('autoDays')&&$('autoDays').value)||days||365));
}
function planTypeLabel(t){
  return ({all:'전체통독',ot:'구약',nt:'신약',chrono:'연대순 통독',psalms:'시편',gospels:'복음서',custom:'연대순 통독',customBooks:'개별 선택'})[t]||t||'전체통독';
}
function ymdLocal(d){ const z=n=>String(n).padStart(2,'0'); return d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate()); }
function rawDayIndex(p){
  const t=new Date(); t.setHours(0,0,0,0);
  const startStr=p.start||start;
  if(p.skipSundays) return countReadingDaysElapsed(startStr,t,true);
  const s0=new Date(startStr+'T00:00:00');
  return calendarDaysInclusive(s0,t);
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
