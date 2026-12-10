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
    if(compact) compact.innerHTML='<p class="muted m-0">말씀의 길이 없습니다. 홈에서 「순례 만들기」로 저장해 주세요.</p>';
    if(meta) meta.textContent='말씀의 길이 없습니다. 홈에서 「순례 만들기」로 저장해 주세요.';
    const editBtn=$('btnEditPlan');
    if(editBtn) editBtn.classList.add('hidden');
    box.innerHTML='';
    return;
  }
  const pr=planProgress(p);
  // 9단계: 읽기 화면 위쪽 카드에 순례 계획의 내용을 함께 보인다. 이름·범위·
  // 시작일·진도·상태는 공용 부품(planSummaryHtml, 축소형)으로 그리고,
  // 수정 버튼은 카드 오른쪽 위에 둔다(삭제는 순례 만들기 화면에서만).
  // 10단계: 위쪽 계획 카드를 '성경 본문 선택' 카드처럼 제목이 있는 섹션 카드로 보인다.
  if(meta) meta.innerHTML=planSummaryHtml(p,'compact');
  /* v161: 접힌 요약 — 이름, 그 아래 정보 한 줄, 진행 상태 n%, 계획 보기. */
  if(compact){
    const rangeLabel=(typeof planTypeLabel==='function')?planTypeLabel(p.planType):'';
    compact.innerHTML='<div class="row row-between-start"><div><b class="color-navy">'+safe(p.name||rangeLabel)+'</b>'+
      '<div class="small muted mt-3">'+safe(rangeLabel)+' · 제 '+(pr.day||1)+'일차 / '+(p.days||0)+'일'+(p.start?' · '+safe(p.start)+' 시작':'')+' · '+safe(pr.status)+'</div></div>'+
      '<span class="muted"><b>'+pr.pct+'%</b></span></div>'+
      '<div class="progress mt-6" role="progressbar" aria-valuenow="'+pr.pct+'" aria-valuemin="0" aria-valuemax="100" aria-label="진도 '+pr.pct+'%"><span data-pct="'+pr.pct+'" class="progress-fill"></span></div>'+
      '<div class="row mt-10"><button type="button" class="alt btn-compact-sm" data-action="expandPlanCard">계획 보기</button></div>';
  }
  // v151: 수정 버튼은 계획 카드 오른쪽 위(#btnEditPlan)로 옮겼다.
  const editBtn=$('btnEditPlan');
  if(editBtn){ editBtn.dataset.planId=p.id; editBtn.classList.remove('hidden'); }

  let html='';

  // 여유 모드 안내 (일정 미리보기 없음)
  if(p.catchUp==='follow'){
    const left=pr.total-pr.done-pr.skipped;
    html+='<div class="notice mb-10">남은 <b>'+Math.max(0,left)+'</b>개를 남은 기간에 자동으로 나눕니다. 오늘 분량은 하루 동안 고정됩니다.</div>';
  }

  // 오늘 분량 — 밀린 분량과 같은 접기/펼치기 상세
  const today=todayItemsForPlan(p);
  html+='<details class="read-today-details"'+(todayOpen?' open':'')+'>';
  html+='<summary class="read-progress-label">오늘 분량'+(today.length?' · '+today.filter(x=>x.done).length+'/'+today.length:' · 배정 없음')+' · 자세히</summary>';
  html+='<div class="read-today-block mt-8">';
  if(today.length){
    html+='<div class="read-today-list">'+today.map(it=>
      '<button type="button" class="alt'+(it.done?' is-done':'')+' chip-margin" data-action="selectBookChapter" data-book="'+it.book+'" data-chapter="'+it.chapter+'">'+
      safe(it.label)+(it.done?' ✓':'')+'</button>'
    ).join('')+'</div>';
  } else {
    html+='<p class="small muted m-0">'+safe(todayEmptyReason(p))+'</p>';
  }
  html+='</div></details>';

  // 밀린 분량 — 클릭(접기/펼치기)으로 상세. 통합 4단계: 밀린 분량이 없어도
  // 섹션을 항상 표시한다. 없으면 모드와 함께 없고, 있으면 목록 + 밀린 분량부터 읽기·건너뛰기 버튼을 보인다. 재배분 토글은 위 재배분 행 한 곳에서만 한다(v151).
  const backlog=(pr.backlog&&pr.backlog.length)?pr.backlog:[];
  html+='<details class="read-backlog-details mt-12"'+(backlogOpen?' open':'')+'>';
  html+='<summary class="read-progress-label">'+(backlog.length?'밀린 분량 '+backlog.length+'개 · 자세히':(p.catchUp==='follow'?'밀린 분량 없음 · 자동 재배분 중입니다':'밀린 분량 없음'))+'</summary>';
  if(backlog.length){
    html+='<div class="read-backlog-list mt-8">';
    html+=backlog.map(it=>
      '<button type="button" class="alt chip-margin-gold" data-action="selectBookChapter" data-book="'+it.book+'" data-chapter="'+it.chapter+'">'+
      safe(it.label)+'</button>'
    ).join('');
    html+='</div>';
    html+='<div class="row flex-wrap-gap-6-mt-8">';
    html+='<button type="button" class="btn-compact" data-action="readBacklog" data-plan-id="'+p.id+'">밀린 분량부터 읽기</button>';
    html+='<button type="button" class="alt btn-compact" data-action="skipBacklog" data-plan-id="'+p.id+'">건너뛰기</button>';
    html+='</div>';
    /* v161: 재배분 켜기/복귀를 밀린 분량 안에서도 항상 보이게 한다. */
    html+='<div class="row small mt-10 gap-8 flex-wrap">'+(p.catchUp==='follow'
      ? '<span>자동 재배분 중</span><button type="button" class="alt btn-compact-sm" data-action="setCatchUp" data-plan-id="'+safe(p.id)+'" data-mode="date">날짜 고정으로</button>'
      : '<span>날짜 고정</span><button type="button" class="alt btn-compact-sm" data-action="setCatchUp" data-plan-id="'+safe(p.id)+'" data-mode="follow">자동 재배분 켜기</button>')+'</div>';
  } else {
    html+='<p class="small muted mt-8 m-0">밀린 분량이 없습니다.'+(p.catchUp==='follow'?' 남은 분량은 자동으로 다시 배분 중입니다.':'')+'</p>';
  }
  html+='</details>';

  // 10단계: '나의 성경 통독 현황'은 읽기 화면에서 빼서 순례 지도 화면으로
  // 옮겼다 (js/stats.js renderStatsBooksStatus). 내용은 그대로 둔다.
  box.innerHTML=html;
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
