/* plans-ui.js — 말씀의 길 UI (render·폼·버튼). 도메인: plans-domain, 저장: plans-storage */
'use strict';
async function deleteCompletedPlan(id){if(!(await appConfirm('완료 기록을 영구 삭제할까요?','완료 기록 삭제')))return;completedPlans=completedPlans.filter(x=>x.id!==id);persistCompletedPlans();renderCompletedPlans()}
function renderCompletedPlans(){const el=$('completedPlansList');if(!el)return;el.innerHTML=completedPlans.length?completedPlans.slice().reverse().map(p=>{const pr=planProgress({...p,id:p.id});return '<article class="card"><b>'+safe(p.name)+'</b><div class="small muted">완료 '+new Date(p.completedAt).toLocaleDateString('ko-KR')+' · '+(p.start||'')+' · '+pr.done+'/'+pr.total+' ('+pr.pct+'%)</div><div class="row"><button class="alt" data-action="deleteCompletedPlan" data-plan-id="'+safe(p.id)+'">기록 삭제</button></div></article>'}).join(''):'<p class="small muted">완료한 말씀의 길이 여기에 보관됩니다.</p>'}
function renderHomePlans(){
  const el=$('homePlanList');
  if(!el) return;
  if(!savedPlans.length){
    el.innerHTML=
      '<div class="card home-plan-empty">'+
        '<p class="muted m-0-0-6">진행 중인 말씀의 길이 없습니다.</p>'+
        '<p class="small muted m-0-0-12">순례 만들기로 범위와 기간을 정해 주세요. (최대 4개)</p>'+
      '</div>';
    // 순례 만들기 버튼은 두지 않는다. 진입점은 홈 히어로 하단의 버튼 하나뿐이다.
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
/* 오늘의 순례 분량 고르기 — 홈에 보이는 분량과 히어로 하단 "순례의 길 걷기" 버튼이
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
/* 홈 히어로의 "오늘의 순례" 블록. 실제 통독 기록에서 오늘 분량·범위·전체 진행률을 읽는다.
 * 설계도 3쪽: 홈에 "오늘 분량 읽기" 바로가기 버튼은 따로 두지 않으므로, 이 블록에는 버튼을 두지 않는다.
 * 히어로 하단의 버튼 하나가 "순례의 길 걷기"일 때 이 블록과 같은 분량으로 이어진다.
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
    el.innerHTML=
      '<div class="home-today-label">오늘의 순례</div>'+
      '<div class="home-today-row"><span class="home-today-portion">'+safe(pick.name)+'</span>'+
      '<span class="home-today-meta">'+(allDone?'오늘 분량 완료':'오늘 배정 없음')+' · 전체 '+pr.pct+'%</span></div>'+
      '<div class="home-today-progress" role="progressbar" aria-valuenow="'+pr.pct+'" aria-valuemin="0" aria-valuemax="100" aria-label="'+safe(pick.name)+' 진행률 '+pr.pct+'%"><span data-pct="'+pr.pct+'" class="progress-fill"></span></div>';
    return;
  }
  const pr=planProgress(pick);
  const era=eraLabelForBook(items[0].book);
  el.innerHTML=
    '<div class="home-today-label">오늘의 순례</div>'+
    '<div class="home-today-row"><span class="home-today-portion">'+safe(todayPortionLabel(items))+'</span>'+
    '<span class="home-today-meta">'+safe(era)+(era?' · ':'')+'전체 '+pr.pct+'%</span></div>'+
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
    // 히어로 하단 "순례의 길 걷기": 홈에 보이는 오늘의 순례 분량(아직 안 읽은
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
/* 홈 히어로 하단 버튼 하나(2단계b): 계획이 없으면 "순례 만들기", 있으면 "순례의 길 걷기".
 * 문구만 바꾸고 data-action은 homeHeroPlan 하나로 고정한다. dashboard()가 부르므로
 * 계획을 만들거나 삭제하면 문구가 바로 바뀐다. */
function renderHomeHeroPlanBtn(){
  const btn=$('homeHeroPlanBtn'); if(!btn) return;
  const has=!!getActivePlan();
  btn.textContent=has?'순례의 길 걷기':'순례 만들기';
  btn.setAttribute('aria-label', has?'순례의 길 걷기 — 오늘의 순례 분량으로 이동':'순례 만들기 — 순례 계획 만들기');
}
function goHomeHeroPlan(){
  if(!getActivePlan()){ view('plan'); return; }
  openTodayPortion();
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
  // 말씀의 길 홈 카드와 동일한 레이아웃
  box.innerHTML=
    '<p class="small muted mb-8">저장 후 말씀의 길에 표시될 카드 미리보기</p>'+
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
    appAlert('말씀의 길은 최대 4개까지 저장할 수 있습니다. 기존 계획을 삭제한 뒤 다시 저장해 주세요.');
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
  renderHomePlans();
  preview();
  appAlert('「'+name+'」 계획을 저장했습니다. ('+savedPlans.length+'/4)');
}
function completeToday(){
  const p=getActivePlan()||savedPlans[0];
  if(!p){ appAlert('저장된 말씀의 길이 없습니다.'); return; }
  completePlanToday(p.id);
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
  if(!savedPlans.length){el.textContent='저장된 말씀의 길이 없습니다.';return;}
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
function catchUpHtml(p,pr){
  let h='';
  const follow=p.catchUp==='follow';
  if(!follow&&pr.backlog.length){
    h+='<div class="notice mt-12 soft-panel">'+
      '<b>밀린 분량 '+pr.backlog.length+'개</b> · '+safe(pr.backlog[0].label)+(pr.backlog.length>1?' 외':'')+
      '<div class="row flex-wrap-gap-6-mt-8">'+
      '<button type="button" class="btn-compact" data-action="readBacklog" data-plan-id="'+p.id+'">밀린 분량부터 읽기</button>'+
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

