/* plans-ui.js — 말씀의 길 UI (render·폼·버튼). 도메인: plans-domain, 저장: plans-storage */
'use strict';
async function deleteCompletedPlan(id){if(!(await appConfirm('완료 기록을 영구 삭제할까요?','완료 기록 삭제')))return;completedPlans=completedPlans.filter(x=>x.id!==id);persistCompletedPlans();renderCompletedPlans()}
/* 화면 정리 A: 완료한 말씀의 길 기록 — 최신 3개를 먼저 보이고 나머지는
 * 접이식으로 둔다. 각 기록은 한 줄 요약, 펼치면 상세와 기록 삭제. */
function completedPlanHtml(p){
  const pr=planProgress({...p,id:p.id});
  const doneDate=new Date(p.completedAt);
  const doneLabel=isNaN(doneDate.getTime())?'':doneDate.toLocaleDateString('ko-KR');
  const rangeLabel=(typeof planTypeLabel==='function')?planTypeLabel(p.planType):'';
  return '<details class="completed-plan"><summary><b>'+safe(p.name)+'</b> <span class="small muted">완료 '+safe(doneLabel)+'</span></summary>'+
    '<div class="small muted mt-8">'+(rangeLabel?safe(rangeLabel)+' · ':'')+(p.start?safe(p.start)+' 시작 · ':'')+pr.done+'/'+pr.total+' ('+pr.pct+'%)</div>'+
    '<div class="row mt-8"><button class="alt" data-action="deleteCompletedPlan" data-plan-id="'+safe(p.id)+'">기록 삭제</button></div></details>';
}
function renderCompletedPlans(){
  const el=$('completedPlansList'); if(!el) return;
  if(!completedPlans.length){ el.innerHTML='<p class="small muted">완료한 말씀의 길이 여기에 보관됩니다.</p>'; return; }
  const list=completedPlans.slice().reverse();
  const head=list.slice(0,3).map(completedPlanHtml).join('');
  const rest=list.slice(3);
  el.innerHTML=head+(rest.length
    ? '<details class="completed-plans-more"><summary class="small">이전 기록 보기 ('+rest.length+'개)</summary>'+rest.map(completedPlanHtml).join('')+'</details>'
    : '');
}
/* 6단계: 홈 하단 순례 계획 카드(홈 계획 목록)를 없앤다. renderHomePlans는
 * 그 목록만 그리던 함수라 함께 지운다. 계획 데이터·계획 관리(저장된 말씀의 길
 * 목록·완료 기록·캘린더 알림)는 그대로 둔다. 홈 진입점은 히어로 하단
 * "말씀의 길 걷기 / 순례 만들기" 버튼 하나뿐이다. */
/* 책이 속한 성경 범위 이름 (변경 설계도 2쪽 표기).
 * 경계는 증표·인증서 보관함의 CERT_ERAS를 재사용하고, 표시 이름만 설계도 표기로 맞춘다
 * (지혜서 → 시서와 지혜서, 묵시록 → 요한 묵시록). */
function eraLabelForBook(bi){
  const overrides={wisdom:'시서와 지혜서', revelation:'요한 묵시록'};
  for(const e of CERT_ERAS){
    if(e.range && bi>=e.range[0] && bi<=e.range[1]) return overrides[e.id]||e.label;
  }
  return '';
}
/* 오늘 분량을 한 줄로: 같은 책의 연속된 장이면 범위로 묶는다(레위기 12-14장).
 * 책이 다르거나 장이 이어지지 않으면 첫 분량 + 외 N개로 보여준다. */
function todayPortionLabel(items){
  if(!items.length) return '';
  const first=items[0];
  const sameBook=items.every(x=>x.book===first.book);
  const consecutive=items[items.length-1].chapter-first.chapter===items.length-1;
  if(sameBook && consecutive && items.length>1){
    return books[first.book][0]+' '+first.chapter+'–'+items[items.length-1].chapter+unit(first.book);
  }
  return first.label+(items.length>1?' · 외 '+(items.length-1)+'개':'');
}
/* 오늘의 순례 분량 고르기 — 홈에 보이는 분량과 히어로 하단 "말씀의 길 걷기" 버튼이
 * 같은 계획·분량으로 이어지게, 고르는 기준을 한곳에 둔다. 활성 계획을 먼저 보고,
 * 활성 계획에 아직 안 읽은 오늘 분량이 없으면 다른 진행 중 계획을 본다.
 * 아직 안 읽은 오늘 분량이 하나도 없으면 null을 돌려준다(호출하는 쪽이 이어읽기로 간다).
 * 완료된 계획은 archiveIfComplete가 savedPlans에서 빼므로 여기에 들어오지 않는다. */
function todayPortionPick(){
  if(!savedPlans.length) return null;
  const active=getActivePlan&&getActivePlan();
  const order=active?[active,...savedPlans.filter(p=>p.id!==active.id)]:savedPlans.slice();
  for(const p of order){
    const items=todayItemsForPlan(p).filter(x=>!x.done);
    if(items.length) return {plan:p, items};
  }
  return null;
}
/* 설계 3 단계 1 — 홈 대표 버튼 상태. 표시(문구·부가 정보)와 이동(클릭 목적지)이
 * 같은 판정을 쓰도록 한곳에서 정한다. 새 전역 상태나 중복 진도 계산은 만들지 않고,
 * 이미 있는 결정 결과(todayPortionPick·todayItemsForPlan·backlogForPlan)만 재사용한다.
 * - noPlan: 계획 없음 → 오늘의 말씀 보기 (순례 만들기는 보조 버튼)
 * - continue: 안 읽은 오늘 분량 있음 → 말씀의 길 이어 읽기 (오늘 분량 첫 장으로)
 * - backlog: 오늘 분량 완료(또는 오늘 배정 없음) + 밀린 분량 있음 → 남은 분량 이어 읽기
 * - done: 오늘 읽을 분량 모두 끝남(밀린 분량 없음) → 오늘의 말씀 보기 (순례 지도는 보조 버튼) */
function homeHeroState(){
  if(!savedPlans.length) return {state:'noPlan'};
  const found=todayPortionPick();
  if(found) return {state:'continue', plan:found.plan, items:found.items};
  const active=getActivePlan&&getActivePlan();
  const order=active?[active,...savedPlans.filter(p=>p.id!==active.id)]:savedPlans.slice();
  for(const p of order){
    const backlog=backlogForPlan(p);
    if(backlog.length){
      const items=todayItemsForPlan(p);
      const todayDone=items.length>0 && items.every(x=>x.done);
      return {state:'backlog', plan:p, backlog, todayDone, todayItems:items};
    }
  }
  return {state:'done', plan:active||savedPlans[0]};
}
/* 홈 히어로의 "오늘의 순례" 블록. 실제 통독 기록에서 오늘 분량·범위·전체 진행률을 읽는다.
 * 설계도 3쪽: 홈에 "오늘 분량 읽기" 바로가기 버튼은 따로 두지 않으므로, 이 블록에는 버튼을 두지 않는다.
 * 히어로 하단의 버튼 하나가 "말씀의 길 걷기"일 때 이 블록과 같은 분량으로 이어진다.
 * 묵상은 버튼이 아니라 안내 문장으로만 잇는다. */
function renderHomeTodayCta(){
  const el=$('homeTodayCta'); if(!el) return;
  if(!savedPlans.length){
    el.innerHTML=
      '<div class="home-today-label">오늘의 순례</div>'+
      '<p class="home-today-note">진행 중인 순례가 없습니다. 아래 「순례 만들기」로 범위와 기간을 정해 주세요.</p>';
    return;
  }
  let pick=null, items=[];
  const found=todayPortionPick();
  if(found){ pick=found.plan; items=found.items; }
  if(!pick){
    pick=(getActivePlan&&getActivePlan())||savedPlans[0];
    items=todayItemsForPlan(pick);
    const pr=planProgress(pick);
    const allDone=items.length && items.every(x=>x.done);
    // 설계 3 단계 1: 오늘 분량이 없어도 밀린 분량이 있으면 그 내용을 함께 보인다.
    const backlog=backlogForPlan(pick);
    el.innerHTML=
      '<div class="home-today-label">오늘의 순례</div>'+
      '<div class="home-today-row"><span class="home-today-portion">'+safe(pick.name)+'</span>'+
      '<span class="home-today-meta">'+(allDone?'오늘 분량 완료':'오늘 배정 없음')+(backlog.length?' · 밀린 분량 '+backlog.length+'개':'')+' · 전체 '+pr.pct+'%</span></div>'+
      '<div class="home-today-progress" role="progressbar" aria-valuenow="'+pr.pct+'" aria-valuemin="0" aria-valuemax="100" aria-label="'+safe(pick.name)+' 진행률 '+pr.pct+'%"><span data-pct="'+pr.pct+'" class="progress-fill"></span></div>'+
      (backlog.length?'<p class="home-today-hint">밀린 분량은 '+safe(todayPortionLabel(backlog))+'입니다. 아래 「남은 분량 이어 읽기」로 이어 읽을 수 있습니다.</p>':'');
    return;
  }
  const pr=planProgress(pick);
  const era=eraLabelForBook(items[0].book);
  el.innerHTML=
    '<div class="home-today-label">오늘의 순례</div>'+
    '<div class="home-today-row"><span class="home-today-portion">'+safe(todayPortionLabel(items))+'</span>'+
    '<span class="home-today-meta">'+safe(pick.name)+(era?' · '+safe(era):'')+' · 전체 '+pr.pct+'%</span></div>'+
    '<div class="home-today-progress" role="progressbar" aria-valuenow="'+pr.pct+'" aria-valuemin="0" aria-valuemax="100" aria-label="'+safe(pick.name)+' 진행률 '+pr.pct+'%"><span data-pct="'+pr.pct+'" class="progress-fill"></span></div>'+
    '<p class="home-today-hint">읽은 뒤 「오늘의 묵상 작성」에서 구절과 묵상을 기록해 주세요.</p>';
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
  } else if(mode==='todayPortion'){
    // 히어로 하단 "말씀의 길 걷기": 홈에 보이는 오늘의 순례 분량(아직 안 읽은
    // 오늘 배정)의 첫 분량으로 간다. 밀린 분량부터 가는 'today'와 다르다.
    // 오늘 분량이 없으면 이어읽기로 간다(마지막 읽은 곳 → 시작 분량).
    const todays=todayItemsForPlan(p).filter(x=>!x.done);
    if(todays.length){ bi=todays[0].book; ch=todays[0].chapter; }
    else {
      const lr=lastReadByPlan[planId];
      if(lr){ bi=lr.book; ch=lr.chapter; }
      else {
        const items=startItemsForPlan(p);
        if(items.length){ bi=items[0].book; ch=items[0].chapter; }
      }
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
  // 홈에 보이는 오늘의 순례 분량과 같은 계획·분량으로 간다.
  const found=todayPortionPick();
  if(found){ openPlanReading(found.plan.id,'todayPortion'); return; }
  // 오늘 분량이 없으면(오늘 분량을 다 읽었거나 오늘 배정이 없으면) 이어읽기로 간다.
  if(!getActivePlan()){ view('plan'); return; }
  resumeLastRead();
}
/* 설계 3 단계 1 — 홈 히어로 하단 대표 버튼 하나: homeHeroState()의 네 상태에 따라
 * 문구와 보조 버튼이 바뀐다. 대표 버튼의 data-action은 homeHeroPlan 하나로 고정하고,
 * 보조 버튼의 data-action은 homeHeroSub 하나로 고정한다. dashboard()가 부르므로
 * 계획을 만들거나 삭제하거나 읽음 상태가 바뀌면 문구가 바로 바뀐다.
 * - 계획 없음: 대표 "오늘의 말씀 보기"(→ 매일미사), 보조 "순례 만들기"(→ 순례 만들기)
 * - 읽을 분량 남음: 대표 "말씀의 길 이어 읽기"(→ 오늘 분량), 보조 숨김
 * - 오늘 완료 + 밀림 있음: 대표 "남은 분량 이어 읽기"(→ 밀린 분량), 보조 숨김
 * - 오늘 모두 끝남: 대표 "오늘의 말씀 보기"(→ 매일미사), 보조 "순례 지도 보기"(→ 순례 지도) */
function renderHomeHeroPlanBtn(){
  const btn=$('homeHeroPlanBtn'); if(!btn) return;
  const st=homeHeroState();
  const label={
    noPlan:['오늘의 말씀 보기','오늘의 말씀 보기 — 오늘의 말씀으로 이동'],
    continue:['말씀의 길 이어 읽기','말씀의 길 이어 읽기 — 오늘의 순례 분량으로 이동'],
    backlog:['남은 분량 이어 읽기','남은 분량 이어 읽기 — 밀린 분량부터 이동'],
    done:['오늘의 말씀 보기','오늘의 말씀 보기 — 오늘의 말씀으로 이동']
  }[st.state];
  btn.textContent=label[0];
  btn.setAttribute('aria-label', label[1]);
  const sub=$('homeHeroSubBtn');
  if(!sub) return;
  if(st.state==='noPlan'){
    sub.classList.remove('hidden');
    sub.textContent='순례 만들기';
    sub.setAttribute('aria-label','순례 만들기 — 순례 계획 만들기');
  } else if(st.state==='done'){
    sub.classList.remove('hidden');
    sub.textContent='순례 지도 보기';
    sub.setAttribute('aria-label','순례 지도 보기 — 순례 지도로 이동');
  } else {
    sub.classList.add('hidden');
  }
}
function goHomeHeroPlan(){
  const st=homeHeroState();
  if(st.state==='noPlan'){ view('missa'); return; }
  if(st.state==='continue'){ openTodayPortion(); return; }
  if(st.state==='backlog'){ readBacklog(st.plan.id); return; }
  view('missa');
}
function goHomeHeroSub(){
  const st=homeHeroState();
  if(st.state==='noPlan'){ view('plan'); return; }
  if(st.state==='done'){ view('stats'); return; }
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
  // 말씀의 길 홈 카드와 동일한 레이아웃
  box.innerHTML=
    '<p class="small muted mb-8">저장 후 말씀의 길에 표시될 카드 미리보기</p>'+
    '<div class="card border-gold">'+
      '<div class="row-between-start">'+
        '<div><h2 class="font-title-navy">'+safe(name)+'</h2>'+
        '<div class="small muted">기한 '+safe(periodText)+'</div>'+
        '<div class="small mt-4">상태 · <b>'+status+'</b></div></div>'+
        '<div class="text-right"><div class="metric font-metric">0%</div><div class="small muted">0/'+total+'</div></div>'+
      '</div>'+
      '<div class="progress mt-12"><span data-pct="0" class="progress-fill"></span></div>'+
      '<div class="row mt-14 flex-wrap gap-8">'+
        '<button type="button" disabled>성경 읽기</button>'+
        
        
      '</div></div>';
}
/* 달력 일수(양끝 포함): 로컬 자정끼리 빼면 DST 전환을 지나는 구간에서 23시간짜리
 * 날 때문에 하루가 적게 나온다(2027-03-14 전환 포함 구간). Date.UTC 기준 날짜만으로
 * 세면 시간대와 무관하게 정확하다. plans-domain.js와 plans-ui.js에 같은 헬퍼가
 * 있다: 테스트가 plans-ui 함수를 단독으로 꺼내 실행하기 때문이다. */
function calendarDaysInclusive(a,b){
  if(!a||!b||isNaN(a.getTime())||isNaN(b.getTime())) return 0;
  return Math.floor((Date.UTC(b.getFullYear(),b.getMonth(),b.getDate())-Date.UTC(a.getFullYear(),a.getMonth(),a.getDate()))/86400000)+1;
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
      nDays=calendarDaysInclusive(s,e);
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
  syncPlanDurationSelect();
  const notice=$('sundaySkipNotice');
  if(notice){notice.classList.toggle('hidden',!planSkipSundays);if(planSkipSundays){const end=new Date(startStr+'T00:00:00');end.setDate(end.getDate()+calendarDays-1);notice.textContent='주일을 제외해 총 '+calendarDays+'일 중 실제 읽기 '+nDays+'일로 배분합니다. 예상 종료일은 '+end.toLocaleDateString('ko-KR',{year:'numeric',month:'long',day:'numeric'})+'입니다.'}}
  renderPlanCardPreview();
  preview();
}
function renderSavedPlans(){
  try{ renderIcsOptions(); }catch(e){}
  const el=$('savedPlansList');
  const lab=$('planCountLabel');
  if(lab) lab.textContent='('+savedPlans.length+'/1)';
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
/* 설계 2-1번 (ii): 옛 종류 → 편집 시 전환 목표. custom은 같은 12시대
 * 계열인 chrono(12시대 전부)로, 나머지는 all(전체통독)로 바꾼다.
 * all·chrono가 아니면 null을 돌려준다. */
function legacyPlanTypeTarget(t){
  return {custom:'chrono',ot:'all',nt:'all',psalms:'all',gospels:'all',customBooks:'all'}[t]||null;
}
/* 설계 2-1번 §5.3 값 가드: 숨은 옛 종류 옵션을 삭제했으므로, 선택 상자에
 * 없는 값을 넣으면 선택이 풀려 비어 보인다. 없는 값이면 'all'로 떨어뜨린다.
 * app.js 첫 진입·backup.js 복원과 함께 3곳 가드 중 하나이다. */
function setPlanTypeSelectValue(v){
  const el=$('planType'); if(!el) return;
  const ok=el.options&&[...el.options].some(o=>o.value===v);
  el.value=ok?v:'all';
}
async function editSavedPlan(planId){
  const p=savedPlans.find(x=>x.id===planId);if(!p)return;
  if(editingPlanId===planId)return;
  if(editingPlanId){if(!(await appConfirm('현재 편집 중인 변경 사항을 취소하고 다른 계획을 편집할까요?','편집 취소')))return;cancelPlanEdit()}
  // 설계 2-1번 (ii) 편집 시 전환: 옛 종류 계획은 확인창을 거쳐 전체통독·
  // 연대순 통독으로 바꾸어 편집한다. 취소하면 편집을 시작하지 않고 계획
  // 데이터는 그대로 둔다. 전환은 폼에서만 일어나고, 저장할 때 savePlan이
  // 선택 상자 값을 읽어 계획에 덮어쓴다. custom은 12시대 전부로 넓어진다.
  const legacyTarget=legacyPlanTypeTarget(p.planType);
  let editPlanType=p.planType||'all';
  if(legacyTarget){
    const ok=await appConfirm('이 계획은 옛 종류('+planTypeLabel(p.planType)+')입니다. '+planTypeLabel(legacyTarget)+'(으)로 바꾸어 편집합니다. 분량이 늘어날 수 있으니 미리보기에서 총 분량을 확인하세요.','옛 종류 계획 편집');
    if(!ok) return;
    editPlanType=legacyTarget;
  }
  const priorEditingId=editingPlanId;
  const formValues={};
  ['planName','planType','planReadOrder','planPaceMode','start','autoMode','autoDays','autoPerDay','autoEnd','days','customDays'].forEach(id=>{const el=$(id);if(el)formValues[id]=el.value});
  editingPlanSnapshot={formValues,priorEditingId,activePlanId,planType,customPeriodSet:customPeriodSet.slice(),customBookSet:customBookSet.slice(),planSkipSundays,planCalendarDays,days,start};
  editingPlanId=p.id;
  $('planName').value=p.name||'';
  setPlanTypeSelectValue(editPlanType);
  if($('planReadOrder'))$('planReadOrder').value=p.readOrder||'backlogFirst';
  if($('planPaceMode'))$('planPaceMode').value=p.paceMode||'fixed';
  // 옛 custom 계획은 chrono(12시대 전부)로 전환하므로 부분집합 대신 전부로 둔다.
  customPeriodSet=(p.planType==='custom'?[1,2,3,4,5,6,7,8,9,10,11,12]:(p.customPeriodSet||[1,2,3,4,5,6,7,8,9,10,11,12])).slice();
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
  /* 설계 2-1번: 연대순 안내(12시대 핵심 본문만 포함)는 연대순 통독(chrono)을
   * 고를 때 보인다. 조건은 chrono||custom 그대로 둔다 — 새로 만들기에서는
   * custom이 될 수 없어 실질적으로 chrono일 때만 보이고, 옛 custom 계획을
   * 편집할 때도 안내가 필요하다. 시대·개별 선택 패널은 삭제했다. */
  if($('chronoInfoCard')) $('chronoInfoCard').classList.toggle('hidden', !(planType==='chrono'||planType==='custom'));
  rebuildPlanSeq();
  syncPeriodFromAuto();
}
/* 9단계: 순례 만들기 기간 선택 상자 — 아래쪽 '읽기 순서' 선택 상자와 같은 방식.
 * 100일·40주간(280일)·1년(365일)·2년(730일)만 고른다. 고르면 총 일수
 * 방식(autoDays)으로 기간이 정해진다. 목록에 없는 일수(직접 입력)는
 * '직접 입력'으로 보이고, 고르면 일수 입력란으로 이동한다.
 * 하루 분량(하루 3장·5장)은 방식 '하루 분량' + '하루 장 수' 입력으로 정한다.
 * 6단계의 프리셋 줄(40일·100일·1년·2년·하루 3장·하루 5장)은 9단계에서 지웠다. */
/* 10단계: 하루 분량·종료일 방식의 계산된 읽기 일수.
 * syncPeriodFromAuto()와 같은 계산(미리보기와 같은 값)을 쓴다.
 * 하루 분량: 총 분량 / 하루 장 수. 종료일: 시작일~종료일 일수. */
function planComputedReadingDays(){
  const mode=($('autoMode')&&$('autoMode').value)||'days';
  if(mode==='perDay'){
    const total=totalChapters();
    const per=Math.max(1, Math.min(50, +($('autoPerDay')&&$('autoPerDay').value)||3));
    return Math.max(7, Math.ceil((total||1)/per));
  }
  if(mode==='endDate'){
    const startStr=($('start')&&$('start').value)||start||new Date().toISOString().slice(0,10);
    const endStr=$('autoEnd')&&$('autoEnd').value;
    if(endStr){
      const s=new Date(startStr+'T00:00:00'), e=new Date(endStr+'T00:00:00');
      return Math.max(7, Math.min(2000, calendarDaysInclusive(s,e)));
    }
    return days||365;
  }
  return Math.max(7, Math.min(2000, +($('autoDays')&&$('autoDays').value)||365));
}
function syncPlanDurationSelect(){
  const sel=$('planDurationSelect'); if(!sel) return;
  const mode=($('autoMode')&&$('autoMode').value)||'days';
  sel.disabled=mode!=='days';
  if(mode!=='days'){
    // 10단계: 하루 분량·종료일 방식이면 선택 상자가 비어 있던 오류를 고친다.
    // 계산된 읽기 일수(예: 하루 3장 × 총 1328분량 = 443일)를 보여준다.
    // 선택 상자는 비활성화 상태로 두고, 값만 계산된 기간으로 둔다.
    const n=planComputedReadingDays();
    let opt=null;
    if(typeof sel.querySelector==='function') opt=sel.querySelector('option[value="computed"]');
    if(!opt && typeof document!=='undefined' && typeof document.createElement==='function'){
      opt=document.createElement('option'); opt.value='computed';
      if(typeof sel.appendChild==='function') sel.appendChild(opt);
    }
    if(opt) opt.textContent=n+'일';
    sel.value='computed';
    return;
  }
  const n=Math.max(7, Math.min(2000, +($('autoDays')&&$('autoDays').value)||365));
  sel.value=[100,280,365,730].includes(n)?String(n):'custom';
}
function onPlanDurationSelect(){
  const sel=$('planDurationSelect'); if(!sel) return;
  const v=sel.value;
  if(v==='computed') return; // 계산된 기간 표시(하루 분량·종료일 방식) — 바꿀 값이 아니다.
  if(v==='custom'){ const d=$('autoDays'); if(d) d.focus(); return; }
  setPlanDuration(v);
}
function setPlanDuration(n){
  n=Math.max(7, Math.min(2000, Math.round(+n)||365));
  // 기간을 바꿔도 주일 제외 설정은 유지한다(2026-12-08 결정). 예상 종료일 안내가 함께 갱신된다.
  if($('autoMode')) $('autoMode').value='days';
  if($('autoDays')) $('autoDays').value=String(n);
  onAutoModeChange();
  syncPlanDurationSelect();
}
async function rebuildPlanSeqAsync(){
  if (!_workerMetaReady) await initWorkerMeta();
  const seq = await workerCall('buildPlan', { planType, customPeriodSet, customBookSet });
  planSeq = seq;
  return seq;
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
    appAlert('선택한 범위에 분량이 없습니다.');
    return;
  }
  const existing=editingPlanId?savedPlans.find(x=>x.id===editingPlanId):null;
  // 9단계: 계획은 1개만 만든다. 이미 저장된 계획은 그대로 보이고 읽힌다.
  // 편집 중인 계획을 다시 저장하는 경우는 개수 제한에 걸리지 않는다.
  if(!existing&&savedPlans.length>=1){
    appAlert('말씀의 길은 1개만 저장할 수 있습니다. 기존 계획을 편집하거나 삭제한 뒤 다시 저장해 주세요.');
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
  /* 5단계: 낡은 단일 계획 키(days·start·planType)를 저장하지 않는다.
   * 저장할 때마다 이관 조건(store.planType && store.start)이 다시 갖춰져,
   * 마지막 계획을 삭제한 뒤 다시 들어오면 계획이 되살아났다. 계획 자체는
   * savedPlans에 있고, 폼 기본값은 in-memory 변수와 365일·오늘·'전체통독'
   * 폴백으로 충분하다. */
  store.customPeriods=JSON.stringify(customPeriodSet);
  store.customBooks=JSON.stringify(customBookSet);
  renderSavedPlans();
  dashboard();
  preview();
  appAlert('「'+name+'」 계획을 저장했습니다. ('+savedPlans.length+'/1)');
}
function completeToday(){
  const p=getActivePlan()||savedPlans[0];
  if(!p){ appAlert('저장된 말씀의 길이 없습니다.'); return; }
  completePlanToday(p.id);
}
/* 통합 3단계: 계획 요약 공용 부품. 순례 지도 진행 중 카드와 읽기 화면
 * 계획 카드가 같은 요약을 쓴다.
 * - 전체형(mode 생략·'full'): 계획 이름·범위·시작일·종료일·진도 n/m장 · %·
 *   상태·오늘 n/m·밀림 n·건너뜀 n + 구약·신약 미니 막대.
 * - 축소형(mode 'compact'): 미리보기 형식 — 제 N일차/M일 큰 제목, 부제
 *   한 줄, 진행 막대, 재배분 모드 행(화면 정리 B).
 * 계획 이름이 범위와 같으면(예: 이름 없이 저장한 연대순 통독 계획) 한 번만
 * 보인다(읽기 화면 카드의 옛 규칙을 공용 부품으로 옮김). */
function planSummaryHtml(p, mode){
  const pr=planProgress(p);
  const rangeLabel=(typeof planTypeLabel==='function')?planTypeLabel(p.planType):'';
  const namePart=(p.name&&p.name!==rangeLabel)?'<b class="color-navy">'+safe(p.name)+'</b> · ':'';
  // 통합 4단계: 재분배 모드 표시 + 켜기/끄기 버튼. follow면 '자동 재배분 중' +
  // '끄기'(date로 바꿈), date면 '날짜 고정' + '자동 재배분 켜기'(follow로 바꿈).
  const modeHtml=(p.catchUp==='follow')
    ? '<span>자동 재배분 중</span><button type="button" class="alt btn-compact-sm" data-action="setCatchUp" data-plan-id="'+safe(p.id)+'" data-mode="date">끄기</button>'
    : '<span>날짜 고정</span><button type="button" class="alt btn-compact-sm" data-action="setCatchUp" data-plan-id="'+safe(p.id)+'" data-mode="follow">자동 재배분 켜기</button>';
  if(mode==='compact'){
    /* 화면 정리 B: 순례 만들기 미리보기와 같은 형식 — 큰 제목(일차/기간·
     * 총 분량), 부제 한 줄, 진행 막대, 재배분 모드 행. */
    const titleName=(p.name&&p.name!==rangeLabel)?safe(p.name)+' · ':'';
    return '<div class="read-plan-title">제 '+(pr.day||1)+'일차 / '+(p.days||0)+'일 · 총 '+pr.total+'개 분량</div>'+
      '<div class="small muted mt-3">'+titleName+safe(rangeLabel)+(p.start?' · '+safe(p.start)+' 시작':'')+' · '+safe(pr.status)+'</div>'+
      '<div class="row mt-10 justify-between"><span><b>'+pr.done+'</b><span class="muted"> / '+pr.total+'</span></span><span class="muted">'+pr.pct+'%</span></div>'+
      '<div class="progress mt-6" role="progressbar" aria-valuenow="'+pr.pct+'" aria-valuemin="0" aria-valuemax="100" aria-label="진도 '+pr.pct+'%"><span data-pct="'+pr.pct+'" class="progress-fill"></span></div>'+
      '<div class="row small mt-10 gap-8 flex-wrap">'+modeHtml+'</div>';
  }
  const otnt=planOtNtProgress(p);
  const today=todayItemsForPlan(p);
  const todayDone=today.filter(x=>x.done).length;
  const stClass=pr.status.indexOf('완료')>=0?'done':(pr.backlog&&pr.backlog.length?'warn':'');
  return '<div class="row row-between-start">'+
    '<div>'+
      '<b class="color-navy">'+safe(p.name)+'</b>'+
      '<div class="small muted mt-3">'+
        safe(rangeLabel)+' · '+safe(p.start||'')+' 시작'+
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
  '<div class="row small mt-10 gap-8 flex-wrap">'+modeHtml+'</div>';
}
function renderPlanItemProgress(){
  const box=$('planItemProgress');
  const label=$('planProgressLabel');
  if(!box) return;
  if(label) label.textContent='진행 중인 계획별 통계와, 지금까지의 전체 누적 말씀의 길 통계를 확인합니다.';

  if(!savedPlans.length){
    box.innerHTML=
      '<div class="stats-empty">'+
        '<p class="muted m-0-0-8">저장된 말씀의 길이 없습니다.</p>'+
        '<p class="small muted m-0-0-12">말씀의 길에서 계획을 만들면 여기에 계획별 진도가 표시됩니다.</p>'+
        '<button type="button" data-action="view" data-arg="home">말씀의 길으로</button>'+
      '</div>';
    return;
  }

  box.innerHTML=savedPlans.map(p=>{
    const today=todayItemsForPlan(p);

    return '<article class="stats-plan-card">'+
      planSummaryHtml(p)+
      '<div class="row mt-10 gap-8 flex-wrap">'+
        '<button type="button" data-plan-id="'+safe(p.id)+'" data-action="openPlanReading" data-mode="today" aria-label="'+safe(p.name)+' 성경 읽기">성경 읽기</button>'+
        '<button type="button" class="alt" data-plan-id="'+safe(p.id)+'" data-action="viewPilgrimMapForPlan" aria-label="'+safe(p.name)+' 순례 지도에서 보기">지도에서 보기</button>'+
      '</div>'+
      (today.length
        ? '<details class="mt-10"><summary class="small cursor-strong">오늘 목록</summary>'+
          '<div class="small mt-8"><b>오늘</b> · '+today.map(it=>safe(it.label)+(it.done?' ✓':'')).join(' · ')+'</div></details>'
        : '')+
    '</article>';
  }).join('');
}
/* 통합 2단계: 진행 중 카드의 "지도에서 보기" — 순례 지도로 이동해
 * 해당 계획의 첫 미완독 책을 선택 상태로 표시한다. 책별 진도를 보는
 * 자리는 지도 하나로 통일했기 때문이다. 계획 분량을 다 읽었거나
 * 계획이 없으면 지금 위치(누적 기준 첫 미완독 책)를 보여준다. */
function viewPilgrimMapForPlan(planId){
  const p=savedPlans.find(x=>x.id===planId);
  let bi=null;
  try{
    if(p){
      const seq=buildSeqForPlan(p);
      for(const it of seq){ if(!planChapterDone(p.id,verseKey(it.book,it.chapter))){ bi=+it.book; break; } }
    }
  }catch(e){}
  if(bi==null){ try{ bi=pilgrimCurrentBook(); }catch(e){ bi=null; } }
  if(bi!=null){ try{ pilgrimSelectedBook=bi; }catch(e){} }
  view('stats');
}
function renderWeeklySummary(){
  const el=$('weeklySummary');if(!el)return;
  if(!savedPlans.length){el.textContent='저장된 말씀의 길이 없습니다.';return;}
  const selected=store.weeklyPlanId||activePlanId||savedPlans[0].id;
  const p=savedPlans.find(x=>x.id===selected)||savedPlans[0];store.weeklyPlanId=p.id;
  const map=new Map(planSchedule(p).map(row=>[row.date,row.items]));
  const today=new Date();today.setHours(0,0,0,0);const monday=new Date(today);monday.setDate(monday.getDate()-(monday.getDay()+6)%7);const sunday=new Date(monday);sunday.setDate(sunday.getDate()+6);
  let weekTotal=0,weekDone=0;for(let d=new Date(monday);d<=sunday;d.setDate(d.getDate()+1)){const items=map.get(ymdLocal(d))||[];weekTotal+=items.length;weekDone+=items.filter(it=>planChapterDone(p.id,verseKey(it.book,it.chapter))).length;}
  let streak=0;const byDate=new Map(map);for(let i=0;i<366;i++){const d=new Date(today);d.setDate(today.getDate()-i);const items=byDate.get(ymdLocal(d))||[];if(!items.length)continue;if(items.every(it=>planChapterDone(p.id,verseKey(it.book,it.chapter))))streak++;else break;}
  const needs=weekTotal>weekDone;
  el.innerHTML='<label>계획 <select data-change="weeklyPlan">'+savedPlans.map(x=>'<option value="'+safe(x.id)+'" '+(x.id===p.id?'selected':'')+'>'+safe(x.name)+'</option>').join('')+'</select></label><div class="grid mt-10"><div class="card soft-card">이번 주 완료<div class="metric">'+weekDone+' / '+weekTotal+'</div></div><div class="card soft-card">연속 달성 읽기일<div class="metric">'+streak+'일</div></div></div><div class="progress"><span data-pct="'+(weekTotal?Math.round(weekDone/weekTotal*100):0)+'" class="progress-fill"></span></div><p class="small muted">이번 주 일정 기준으로 계산합니다. '+(planPaceMode(p)==='flexible'?'여유 모드 종료일 조정과는 별도 표기입니다.':'')+'</p>'+(needs&&p.catchUp!=='follow'?'<button type="button" class="alt" data-plan-id="'+safe(p.id)+'" data-action="setCatchUp" data-mode="follow">남은 기간에 다시 배분</button>':p.catchUp==='follow'?'<div class="small color-navy">남은 분량을 자동 재배분 중입니다.</div>':'');
}
/* 6단계: catchUpHtml은 홈 계획 카드 안에서만 쓰던 밀린 분량 안내 HTML이라
 * 홈 계획 카드와 함께 지운다. 밀린 분량 동작(readBacklog·setCatchUp·
 * skipBacklog·unskipPlan) 자체는 읽기 화면 미리보기(read-preview.js)에서도
 * 쓰므로 남긴다. 통합 4단계: rebalanceRemainingPlan은 setCatchUp과 같은
 * 동작이라 삭제하고, 이번 주 요약의 재분배 버튼도 setCatchUp 하나로 합쳤다. */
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
  p.snap=null; persistPlans(); dashboard(); stats(); renderReadPlanPreview();
}

rebuildPlanSeq();

