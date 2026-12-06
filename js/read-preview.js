/* read-preview.js — 읽기 화면 미리보기(오늘·밀린 분량·통독 현황·일정) */

'use strict';

function renderReadPlanPreview(){
  const meta=$('readPlanMeta');
  const box=$('readPlanPreview');
  if(!box) return;
  // 다시 그릴 때 사용자가 접어 둔 상세 섹션이 강제로 펼쳐지지 않게, 현재 접힘 상태를 먼저 읽어 둔다.
  const wasOpen=(sel,def)=>{ const d=box.querySelector(sel); return d?d.open:def; };
  const todayOpen=wasOpen('.read-today-details',false);
  const backlogOpen=wasOpen('.read-backlog-details',false);
  const booksOpen=wasOpen('.read-books-details',false);
  const p=getActivePlan();
  if(!p){
    if(meta) meta.textContent='말씀의 길이 없습니다. 홈에서 「순례 만들기」로 저장해 주세요.';
    box.innerHTML='';
    syncBooksTypebar();
    return;
  }
  const pr=planProgress(p);
  // 9단계: 읽기 화면 위쪽 카드에 순례 계획의 내용을 함께 보인다 (이름·범위·
  // 시작일·기간·진도). 순례 만들기 화면의 저장된 계획 목록과 같은 내용을
  // 두 곳에 따로 두지 않고, 여기서 편집 버튼으로 바로 고칠 수 있다.
  const rangeLabel=(typeof planTypeLabel==='function')?planTypeLabel(p.planType):'';
  const durText=(p.days||'')+'일'+(p.skipSundays?' · 주일 제외':'');
  const endText=pr.endStr?(' · '+pr.endStr+'까지'):'';
  if(meta) meta.innerHTML='<b class="color-navy">'+safe(p.name)+'</b> · '+safe(rangeLabel)+' · '+(p.start?safe(p.start)+' 시작 · ':'')+safe(durText)+endText+' · '+pr.done+'/'+pr.total+' ('+pr.pct+'%) · '+safe(pr.status)+
    ' <button type="button" class="alt btn-compact-sm" data-action="editSavedPlan" data-plan-id="'+safe(p.id)+'">편집</button>';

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
    html+='<p class="small muted m-0">오늘 배정된 분량이 없습니다.</p>';
  }
  html+='</div></details>';

  // 밀린 분량 — 클릭(접기/펼치기)으로 상세
  if(pr.backlog && pr.backlog.length){
    html+='<details class="read-backlog-details mt-12"'+(backlogOpen?' open':'')+'>';
    html+='<summary class="read-progress-label">밀린 분량 '+pr.backlog.length+'개 · 자세히</summary>';
    html+='<div class="read-backlog-list mt-8">';
    html+=pr.backlog.map(it=>
      '<button type="button" class="alt chip-margin-gold" data-action="selectBookChapter" data-book="'+it.book+'" data-chapter="'+it.chapter+'">'+
      safe(it.label)+'</button>'
    ).join('');
    html+='</div>';
    html+='<div class="row flex-wrap-gap-6-mt-8">';
    html+='<button type="button" class="btn-compact" data-action="readBacklog" data-plan-id="'+p.id+'">밀린 분량부터 읽기</button>';
    html+='<button type="button" class="alt btn-compact" data-action="setCatchUp" data-plan-id="'+p.id+'" data-mode="follow">남은 기간에 다시 배분</button>';
    html+='<button type="button" class="alt btn-compact" data-action="skipBacklog" data-plan-id="'+p.id+'">건너뛰기</button>';
    html+='</div></details>';
  }

  // 나의 성경 통독 현황 — 책별 진도 + 인증서 발급
  // 완료된 권의 증표가 먼저 수여되게 한다 (그래야 발급 버튼이 바로 동작한다).
  try{ checkBadgeAwards(); }catch(e){}
  const seq=pr.seq||[];
  const byBook=new Map();
  for(const it of seq){
    if(!byBook.has(it.book)) byBook.set(it.book,{done:0,total:0});
    const o=byBook.get(it.book); o.total++;
    if(planChapterDone(p.id,verseKey(it.book,it.chapter))) o.done++;
  }
  if(byBook.size){
    html+='<details class="read-books-details mt-10"'+(booksOpen?' open':'')+'><summary class="read-progress-label">나의 성경 통독 현황</summary>';
    html+='<div class="mt-8">';
    for(const [bi,o] of [...byBook.entries()].sort((a,b)=>a[0]-b[0])){
      const done=o.done>=o.total;
      const bp=o.total?Math.round(o.done/o.total*100):0;
      html+='<div class="read-book-row">'+
        '<div class="row justify-between"><span><b>'+safe(books[bi][0])+'</b>'+(done?' <span class="badge-cert-chip read-cert-done">통독 완료</span>':'')+'</span>'+
        '<span class="muted">'+o.done+'/'+o.total+' · '+bp+'%</span></div>'+
        '<div class="progress"><span data-pct="'+bp+'" class="progress-fill"></span></div>'+
        (typeof readBookCertHtml==='function'?readBookCertHtml('book_'+bi,o.done,o.total):'')+
        '</div>';
    }
    html+='</div></details>';
  }

  box.innerHTML=html;
  // 현황이 펼쳐져 있는 동안 하단 글꼴 바(#readTypeBar, sticky)가 현황 목록을
  // 가리지 않게 숨긴다. 바 자체는 지우지 않고, 현황을 접으면 다시 보인다.
  syncBooksTypebar();
  const booksDetails=box.querySelector('.read-books-details');
  if(booksDetails) booksDetails.addEventListener('toggle',syncBooksTypebar);
}

function syncBooksTypebar(){
  try{
    const d=document.querySelector('.read-books-details');
    const open=!!(d&&d.open);
    document.body.classList.toggle('read-books-open', open);
    // 현황을 접으면 글꼴 바를 다시 보여준다 (가라앉아 있었다면 함께 해제).
    if(!open&&typeof showReadTypebar==='function') showReadTypebar();
  }catch(e){}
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
