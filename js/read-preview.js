/* read-preview.js — 읽기 화면 미리보기(오늘·밀린 분량·일정).
 * '나의 성경 통독 현황'은 10단계에서 순례 지도 화면으로 옮겼다. */

'use strict';

/* 통합 4단계: 오늘 배정이 없을 때 이유를 함께 표시한다. 지금 앱에서 오늘 배정이
 * 비는 경우는 주일 제외(일요일)뿐이다. 계획 시작 전에는 1일차로 잡혀 비지 않고
 * (dayIndexForPlan이 1로 고정), 계획을 다 읽으면 보관함으로 옮겨져
 * (recoverCompletedPlans) 읽기 화면에 계획 자체가 안 보인다. 그 밖의 경우
 * (예: 남은 분량을 모두 건너뜀)는 배정 없음으로 둔다.
 * now는 테스트용으로만 받는다(없으면 오늘). */
function todayEmptyReason(p, now){
  const t=now||new Date(); t.setHours(0,0,0,0);
  if(p.skipSundays && t.getDay()===0) return '주일 제외로 오늘 배정이 없습니다.';
  return '오늘 배정된 분량이 없습니다.';
}

function renderReadPlanPreview(){
  const meta=$('readPlanMeta');
  const box=$('readPlanPreview');
  if(!box) return;
  // 다시 그릴 때 사용자가 접어 둔 상세 섹션이 강제로 펼쳐지지 않게, 현재 접힘 상태를 먼저 읽어 둔다.
  const wasOpen=(sel,def)=>{ const d=box.querySelector(sel); return d?d.open:def; };
  const todayOpen=wasOpen('.read-today-details',false);
  const backlogOpen=wasOpen('.read-backlog-details',false);
  const p=getActivePlan();
  const compact=$('readPlanCompact');
  if(!p){
    let programId=null;
    try{ if(typeof pilgrimCurrentProgramId==='function') programId=pilgrimCurrentProgramId(); }catch(e){}
    const programTitle=programId==='chrono'?'연대순 통독':'말씀의 길';
    if(compact) compact.innerHTML='<p class="muted m-0">'+programTitle+' 계획이 없습니다. 서재에서 「순례 만들기」로 저장해 주세요.</p>';
    if(meta) meta.textContent=programTitle+' 계획이 없습니다. 서재에서 「순례 만들기」로 저장해 주세요.';
    const editBtn=$('btnEditPlan');
    if(editBtn) editBtn.classList.add('hidden');
    box.innerHTML='';
    const manageNone=$('readPlanManage');
    if(manageNone) manageNone.innerHTML='';
    return;
  }
  const pr=planProgress(p);
  // 9단계: 읽기 화면 위쪽 카드에 순례 계획의 내용을 함께 보인다. 이름·범위·
  // 시작일·진도·상태는 공용 부품(planSummaryHtml, 축소형)으로 그리고,
  // 수정 버튼은 카드 오른쪽 위에 둔다(삭제는 순례 만들기 화면에서만).
  // 10단계: 위쪽 계획 카드를 '성경 본문 선택' 카드처럼 제목이 있는 섹션 카드로 보인다.
  /* v206: 요약 카드(compact)가 이름·기한·상태·진행률·구약/신약·일차·현재 책을
   * 이미 보여주므로, 상세 메타에는 요약에 없는 범위·주일 제외·여유 모드만 둔다.
   * 같은 정보를 두 번 표시하지 않는다. */
  if(meta){
    const rangeLabel2=(typeof planTypeLabel==='function')?planTypeLabel(p.planType):'';
    const flexible=(typeof planPaceMode==='function'&&planPaceMode(p)==='flexible');
    meta.innerHTML='<div class="small muted">범위 '+safe(rangeLabel2)+
      (p.skipSundays?' · 주일 제외':'')+
      (flexible?' · 여유 모드 · 기본 '+safe(pr.baseEndStr||'')+' → 예상 '+safe(pr.endStr||'')+(pr.extensionDays?' (+'+pr.extensionDays+'일)':' (일정 정상)'):'')+
      '</div>';
  }
  /* v164: 기본 계획 카드 — 말씀의 길 계획(이름·%·기한·상태·일차·진행 막대·
   * 구약/신약) + 미리보기(제 N일차/M일·총 분량) + 시대/범위 색 띠. */
  if(compact){
    const rangeLabel=(typeof planTypeLabel==='function')?planTypeLabel(p.planType):'';
    const otnt=(typeof planOtNtProgress==='function')?planOtNtProgress(p):null;
    const todayFirst=todayItemsForPlan(p)[0];
    let band='';
    if(todayFirst){
      if(p.planType==='chrono'&&typeof chronoRanges!=='undefined'&&typeof periods!=='undefined'){
        const r=chronoRanges.find(x=>x[0]===todayFirst.book&&todayFirst.chapter>=x[1]&&todayFirst.chapter<=x[2]);
        const per=r?periods[r[3]-1]:null;
        if(per) band='<div class="period-card" data-bg="'+per.color+'22" data-border-left="4px solid '+per.color+'"><b data-color="'+(per.id===12?'#334155':per.color)+'">'+safe(per.name)+'</b> <span class="small muted">'+safe(per.desc)+'</span></div>';
      } else if(typeof PILGRIM_MAP_ROWS!=='undefined'){
        const row=PILGRIM_MAP_ROWS.find(x=>todayFirst.book>=x.range[0]&&todayFirst.book<=x.range[1]);
        if(row) band='<div class="period-card" data-bg="'+row.color+'22" data-border-left="4px solid '+row.line+'"><b data-color="'+row.line+'">'+safe(row.label)+'</b> <span class="small muted">'+safe(books[todayFirst.book][0])+'</span></div>';
      }
    }
    const programTitle=(typeof planProgramId==='function'&&planProgramId(p)==='chrono')?'연대순 통독':'말씀의 길';
    compact.innerHTML='<div class="row row-between-start"><div><div class="small muted reading-plan-label">'+programTitle+' 계획</div>'+
      '<b class="color-navy reading-plan-name">'+safe(p.name||rangeLabel)+'</b>'+
      '<div class="small muted mt-3">기한 '+safe(p.start||'')+(pr.endStr?' ~ '+safe(pr.endStr):'')+' · '+(p.days||0)+'일</div>'+
      '<div class="small muted mt-3">상태 · '+safe(pr.status)+' · '+(pr.day||1)+'일차</div></div>'+
      '<div class="reading-plan-pct-wrap"><div class="reading-plan-pct"><b>'+pr.pct+'%</b></div><div class="small muted">'+pr.done+'/'+pr.total+'</div></div></div>'+
      '<div class="progress mt-8" role="progressbar" aria-valuenow="'+pr.pct+'" aria-valuemin="0" aria-valuemax="100" aria-label="진도 '+pr.pct+'%"><span data-pct="'+pr.pct+'" class="progress-fill"></span></div>'+
      (otnt?'<div class="small muted mt-6">구약 '+otnt.otD+'/'+otnt.otT+' ('+otnt.otP+'%) · 신약 '+otnt.ntD+'/'+otnt.ntT+' ('+otnt.ntP+'%)</div>':'')+
      '<div class="mt-8"><b>제 '+(pr.day||1)+'일차 / '+(p.days||0)+'일 · 총 '+pr.total+'개 분량</b></div>'+band;
  }
  // v151: 수정 버튼은 계획 카드 오른쪽 위(#btnEditPlan)로 옮겼다.
  const editBtn=$('btnEditPlan');
  if(editBtn){ editBtn.dataset.planId=p.id; editBtn.classList.remove('hidden'); }

  /* v162 통합 카드: 상태 한 줄 + 대표 버튼 하나 + 작은 버튼 줄 +
   * 분량 목록(접힘) 하나로 오늘·밀린·재배분을 함께 보여준다. */
  const today=todayItemsForPlan(p);
  const backlog=(pr.backlog&&pr.backlog.length)?pr.backlog:[];
  const todayDone=today.filter(x=>x.done).length;
  const follow=p.catchUp==='follow';
  let status;
  if(follow){
    const left=Math.max(0,pr.total-pr.done-pr.skipped);
    status='남은 분량 '+left+'개를 자동으로 나누는 중입니다'+(today.length?' · 오늘 '+todayDone+'/'+today.length+' 완료':'');
  } else if(backlog.length){
    status='밀린 분량 '+backlog.length+'개'+(today.length?' · 오늘 '+todayDone+'/'+today.length+' 완료':'');
  } else if(today.length&&todayDone<today.length){
    status='오늘 '+today.length+'개 중 '+todayDone+'개 완료';
  } else if(today.length){
    status='오늘 분량을 모두 마쳤습니다';
  } else {
    status=todayEmptyReason(p);
  }
  const skippedCount=p.skipped?Object.keys(p.skipped).length:0;
  let html='<div class="small color-navy"><b>'+safe(status)+'</b>'+(follow?' <span class="status done">자동 재배분 켜짐</span>':'')+'</div>';
  if(backlog.length&&!follow){
    html+='<div class="row mt-10 gap-8 flex-wrap"><button type="button" class="btn-compact" data-action="readBacklog" data-plan-id="'+p.id+'">밀린 분량 읽기</button>'+
      '<button type="button" class="alt btn-compact" data-action="setCatchUp" data-plan-id="'+safe(p.id)+'" data-mode="follow">남은 기간에 다시 배분</button>'+
      '<button type="button" class="alt btn-compact" data-action="skipBacklog" data-plan-id="'+p.id+'">건너뛰기</button></div>';
  } else if(!follow&&!skippedCount&&today.length&&todayDone<today.length){ /* v165: 자동 재배분 켜짐·건너뜀 상태에서는 이어 읽기 숨김 */
    html+='<div class="row mt-10"><button type="button" class="btn-compact" data-action="openTodayPortion">이어 읽기</button></div>';
  }
  html+='<div class="row small mt-10 gap-8 flex-wrap">';
  html+=follow
    ? '<button type="button" class="alt btn-compact-sm on" data-action="setCatchUp" data-plan-id="'+safe(p.id)+'" data-mode="date">날짜대로 읽기로 돌아가기</button>'
    : '<button type="button" class="alt btn-compact-sm" data-action="setCatchUp" data-plan-id="'+safe(p.id)+'" data-mode="follow">밀리면 자동 재배분 켜기</button>';
  if(skippedCount) html+='<button type="button" class="alt btn-compact-sm" data-action="unskipPlan" data-plan-id="'+safe(p.id)+'">건너뛴 '+skippedCount+'개 되돌리기</button>';
  html+='</div>';
  // 분량 목록 하나로 합침
  const chips=(items,gold)=>items.map(it=>'<button type="button" class="alt'+(it.done?' is-done':'')+(gold?' chip-margin-gold':' chip-margin')+'" data-action="selectBookChapter" data-book="'+it.book+'" data-chapter="'+it.chapter+'">'+safe(it.label)+(it.done?' ✓':'')+'</button>').join('');
  html+='<details class="read-today-details mt-12"'+(todayOpen||backlogOpen?' open':'')+'>';
  html+='<summary class="read-progress-label">분량 목록 보기</summary>';
  if(today.length) html+='<div class="small muted mt-8">오늘 분량</div><div class="read-today-list mt-6">'+chips(today,false)+'</div>';
  else html+='<p class="small muted mt-8 m-0">'+safe(todayEmptyReason(p))+'</p>';
  if(backlog.length) html+='<div class="small muted mt-10">밀린 분량</div><div class="read-backlog-list mt-6">'+chips(backlog,true)+'</div>';
  html+='</details>';

  box.innerHTML=html;
  /* v206: 중단·삭제는 펼쳐진 계획 카드 아래쪽에 둔다. */
  const manage=$('readPlanManage');
  if(manage){
    const programId=(typeof planProgramId==='function')?planProgramId(p):'malssumgil';
    manage.innerHTML=(typeof pilgrimProgramManageHtml==='function')
      ? pilgrimProgramManageHtml(programId) : '';
  }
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
