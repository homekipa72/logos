/* navigation.js — 화면 전환(view)·문서 제목·초점·사이드 네비 */

'use strict';

/** 화면 전환 후 문서 제목을 갱신하고, 스크린리더·키보드 사용자가 새 화면을 알 수 있게 해당 화면의 h1로 초점을 옮깁니다. */
function announceView(id){
  try{
    const sec=$(id), h=sec&&sec.querySelector?sec.querySelector('h1'):null;
    document.title=(h&&h.textContent?h.textContent.trim()+' · ':'')+'Logos';
    const target=h||$('main');
    if(!target||typeof target.focus!=='function') return;
    if(typeof target.hasAttribute==='function'&&!target.hasAttribute('tabindex')) target.setAttribute('tabindex','-1');
    try{ target.focus({preventScroll:true}); }catch(e){ target.focus(); }
  }catch(e){}
}

/* 저장된 계획이 있는지(단독 로드 테스트에서는 savedPlans가 없을 수 있다). */
function hasSavedPlan(){
  try{ return typeof savedPlans !== 'undefined' && Array.isArray(savedPlans) && savedPlans.length > 0; }
  catch(e){ return false; }
}

/* Logos 설계 Step 3 — 읽기 진입 구분.
 *  continue: 홈 이어 읽기·지도에서 책 열기·특정 장 딥링크. 본문·제목을 먼저
 *            보여주고 계획 카드와 책·장 선택은 '순례 계획/통독 계획'으로 연다.
 *  direct:   직접 장 탐색(계획이 없을 때의 "말씀의 길 걷기" 등).
 *            책·장 선택을 처음부터 열어둔다.
 * 구분은 기존 호출 계약에서 온다. planId가 있으면 특정 책·장으로 들어가는
 * 진입이므로 continue, 없으면 직접 탐색이므로 direct가 기본이다.
 * v170: planId가 없어도 저장된 계획이 있으면 본문 우선(continue)이다.
 *        메뉴에서 걷기로 들어갈 때 계획표 요약이 아니라 본문이 바로 보인다.
 * 명시적으로 entry를 넘긴 호출은 그 값을 쓴다. 새 URL 체계나 전역 플래그는
 * 만들지 않는다. */
let readContext=null;
function readEntryMode(planId, entry, hasPlan){
  if(entry === 'continue' || entry === 'direct' || entry === 'text-only') return entry;
  if(planId) return 'continue';
  /* hasPlan은 호출자(view)가 hasSavedPlan()으로 넘긴다. 단독 로드
   * 테스트에서는 생략하면 계획 없음(direct)으로 본다. */
  return hasPlan ? 'continue' : 'direct';
}

/* v161: 계획 카드 접힘(요약)/펼침(상세) 전환. 닫기는 접힌 상태로 돌아간다.
 * v202: 계획을 펼치면 성경 본문 선택·본문·장 이동·웹 지도 요약을 숨겨 계획만 보인다(v209). */
function expandPlanCard(){
  const bar=$('readPlanBar'), c=$('readPlanCompact'), e=$('readPlanExpanded');
  if(bar) bar.classList.remove('hidden');
  /* v206: 계획 화면 한곳에 요약(compact)과 상세(expanded)를 함께 보인다.
   * 두 화면으로 나뉘어 있던 내용을 한 화면에 담고, 중복 표시는 상세 쪽에서 뺀다. */
  if(c) c.classList.remove('hidden');
  if(e) e.classList.remove('hidden');
  updatePlanToggleLabel();
}
function collapsePlanCard(){
  const c=$('readPlanCompact'), e=$('readPlanExpanded');
  if(c) c.classList.remove('hidden');
  if(e) e.classList.add('hidden');
  updatePlanToggleLabel();
}
/* v206: 가운데 메뉴 라벨은 프로그램별로 고정한다(말씀의 길 순례 계획,
 * 연대순 통독 통독 계획). 펼침 상태는 선택 표시로만 구분한다. */
function isPlanCardExpanded(){
  const bar=$('readPlanBar'), e=$('readPlanExpanded');
  if(!bar || bar.classList.contains('hidden')) return false;
  return !!(e && !e.classList.contains('hidden'));
}
function updatePlanToggleLabel(){
  let onRead=true; try{ onRead=(typeof currentViewId === 'undefined' || currentViewId === 'read'); }catch(e){}
  const planExpanded=isPlanCardExpanded();
  const expanded=planExpanded && onRead;
  /* 계획을 펼치면 계획 카드만 남긴다. 계획 카드 자체가 숨은 이어 읽기·
   * 40주간 본문 진입에서는 본문을 보이고 성경 본문 선택만 숨긴다. */
  try{
    const bar=$('readPlanBar');
    const planBarHidden=!bar || bar.classList.contains('hidden');
    const selectCard=$('readSelectCard');
    if(selectCard) selectCard.classList.toggle('hidden', planExpanded || planBarHidden);
    ['readTypeBar','readBodyCard','readNavFloat','readBodyNote','readBodySource','readMapSummary'].forEach(function(id){
      const el=$(id);
      if(el) el.classList.toggle('hidden', planExpanded);
    });
  }catch(e){}
  let buttons=[];
  try{ buttons=document.querySelectorAll('.plan-toggle-btn'); }catch(e){ return; }
  buttons.forEach(function(b){
    const arg=(b.dataset&&b.dataset.arg)||(typeof b.getAttribute==='function'?b.getAttribute('data-arg'):'');
    const label=(typeof pilgrimPlanMenuLabel==='function')
      ? pilgrimPlanMenuLabel(arg)
      : (arg==='chrono'?'통독 계획':'순례 계획');
    b.textContent=label;
    b.classList.toggle('on', expanded);
    if(typeof b.setAttribute==='function'){
      b.setAttribute('aria-label', expanded
        ? label+' 닫기 — 성경 본문으로 돌아가기'
        : label+' 열기 — 계획 카드 열기');
      if(expanded) b.setAttribute('aria-current','page');
      else if(typeof b.removeAttribute==='function') b.removeAttribute('aria-current');
    }
  });
}
/* v201: 계획 메뉴는 상단에 있다. 읽기 화면에서는 토글하고,
 * 주차 목록·순례 지도에서는 읽기 화면으로 이동해 계획을 펼친다. */
function togglePlanCard(id){
  if(id==='malssumgil'||id==='chrono'){
    try{ if(typeof pilgrimMenuProgramId !== 'undefined') pilgrimMenuProgramId=id; }catch(e){}
  }
  if(typeof currentViewId !== 'undefined' && currentViewId !== 'read'){
    view('read', undefined, 'direct');
    expandPlanCard();
    return;
  }
  if(isPlanCardExpanded()){ collapsePlanCard(); return; }
  applyReadEntry('direct');
  expandPlanCard();
}
/* v169: 기기 뒤로가기를 모든 주요 화면으로 일반화한다.
 * 화면 전환마다 history에 쌓고, popstate에서는 쌓인 화면으로 복원한다.
 * 메인(home)이 첫 기록이라 메인에서 뒤로가기를 누르면 앱을 나간다. */
let currentViewId='home';
let restoringView=false;
/* v198: 화면 이동 기록. 큰 화면뿐 아니라 40주간 안쪽 화면(주차·날짜·
 * 영상·묵상 노트·증표·인증서)과 묵상 노트 기록 화면까지 한 단계씩 쌓아,
 * 기기 뒤로가기와 화면의 돌아가기 버튼이 같은 곳으로 가게 한다.
 * 각 기록은 떠날 때 스크롤 위치를 저장해 목록으로 돌아올 때 복원한다. */
let navStack=[{view:'home',sub:null,scroll:0}];
let navIndex=0;
let navCurrentSub=null;
function navSubKey(sub){ try{ return JSON.stringify(sub||null); }catch(e){ return ''; } }
function navSaveScroll(){
  try{ if(navStack[navIndex]) navStack[navIndex].scroll=window.scrollY||0; }catch(e){}
}
function navRouteLabel(entry){
  if(!entry) return '서재';
  const sub=entry.sub||{};
  if(entry.view==='program40'){
    if(sub.mode==='weeks') return '주차 목록';
    if(sub.mode==='week'||sub.mode==='day') return '제'+(sub.week||1)+'주';
    if(sub.mode==='video') return '이렛날 영상';
    if(sub.mode==='notes') return '묵상 노트';
    if(sub.mode==='certs') return '증표·인증서';
    return '성경통독 40주간';
  }
  if(entry.view==='programEntry'){
    if(sub.kind==='weeks') return '주차 목록';
    if(sub.kind==='week') return '제'+(sub.week||1)+'주';
    return '묵상 노트';
  }
  if(entry.view==='read'&&sub.context&&sub.context.title) return sub.context.title;
  if(entry.view==='read'){
    let programId=null;
    try{
      if(sub.context&&(sub.context.programId==='malssumgil'||sub.context.programId==='chrono')) programId=sub.context.programId;
      else if(typeof pilgrimCurrentProgramId==='function') programId=pilgrimCurrentProgramId();
    }catch(e){}
    return (programId==='chrono'?'연대순 통독':'말씀의 길')+' 걷기';
  }
  return {home:'서재',missa:'오늘의 말씀',read:'말씀의 길 걷기',plan:'순례 만들기',
    notes:'묵상 노트',badges:'증표·인증서',stats:'순례 지도',guide:'안내',
    settings:'설정',admin:'관리자 화면',certAdmin:'인증번호 관리'}[entry.view]||'서재';
}
function updateBackButtons(){
  try{
    document.querySelectorAll('.nav-back-btn').forEach(function(b){ b.textContent='‹ 서재'; });
  }catch(e){}
}
/* 같은 화면 안의 거르기 전환처럼 새 단계를 만들지 않고 현재 기록만 바꾼다. */
function navReplaceSub(viewId,sub){
  navCurrentSub=sub||null;
  if(navStack[navIndex]) navStack[navIndex].sub=sub||null;
  try{
    const url=(typeof LogosRouter!=='undefined') ? LogosRouter.urlForView(viewId,location.href) : '';
    history.replaceState({logosView:viewId,logosSub:sub||null,logosIndex:navIndex},'',url||undefined);
  }catch(e){}
  updateBackButtons();
}
/* v200: 화면의 이동 버튼은 목적지와 관계없이 ‹ 서재 하나로 고정한다.
 * 기기·브라우저 뒤로가기는 기존 history 복원을 그대로 쓴다. */
function navBack(){
  if(currentViewId!=='home') view('home');
}
/* 같은 큰 화면 안의 하위 화면 전환을 기록에 쌓는다(40주간·묵상 노트). */
function navPushSub(viewId,sub){
  if(currentViewId===viewId&&navSubKey(navCurrentSub)===navSubKey(sub)) return false;
  navSaveScroll();
  navStack=navStack.slice(0,navIndex+1);
  navStack.push({view:viewId,sub:sub||null,scroll:0});
  navIndex=navStack.length-1;
  navCurrentSub=sub||null;
  try{
    const url=(typeof LogosRouter!=='undefined') ? LogosRouter.urlForView(viewId,location.href) : '';
    history.pushState({logosView:viewId,logosSub:sub||null,logosIndex:navIndex},'',url||undefined);
  }catch(e){}
  updateBackButtons();
  return true;
}
/* v187 딥링크: 첫 진입 주소를 해석해 첫 history 기록을 그 화면·정규화된
 * 주소로 맞춘다. 쿼리 없는 진입은 지금처럼 홈이다. */
try{
  const route=(typeof LogosRouter!=='undefined')
    ? LogosRouter.initialRoute(location.search,location.href) : null;
  if(route){
    currentViewId=route.viewId;
    navStack=[{view:route.viewId,sub:null,scroll:0}];
    history.replaceState({logosView:route.viewId,logosSub:null,logosIndex:0},'',route.url);
  } else if(!history.state||!history.state.logosView) history.replaceState({logosView:'home',logosSub:null,logosIndex:0},'');
}catch(e){}

function applyReadEntry(entry){
  const textOnly = entry === 'text-only';
  const showPicker = entry !== 'continue' && !textOnly;
  const planBar = $('readPlanBar');
  const selectCard = $('readSelectCard');
  const title = $('readTitle');
  if(planBar) planBar.classList.toggle('hidden', !showPicker);
  if(selectCard) selectCard.classList.toggle('hidden', !showPicker);
  /* v202: 연대순 통독으로 읽을 때는 제목과 계획 카드도 연대순 통독으로
   * 표시한다. 실제 읽는 계획이 있으면 그 계획을 먼저 보고, 계획이 없을
   * 때만 서재에서 고른 프로그램(pilgrimCurrentProgramId)을 따른다. */
  let programId = null;
  try{
    if(readContext && (readContext.programId==='malssumgil'||readContext.programId==='chrono')) programId=readContext.programId;
    else if(typeof activeReadPlanId!=='undefined' && activeReadPlanId && typeof savedPlans!=='undefined'){
      const plan=savedPlans.find(function(p){ return p && p.id===activeReadPlanId; });
      if(plan && typeof planProgramId==='function') programId=planProgramId(plan);
    }
    if(!programId && typeof pilgrimCurrentProgramId==='function') programId=pilgrimCurrentProgramId();
  }catch(e){}
  const programTitle = programId==='chrono' ? '연대순 통독' : '말씀의 길';
  if(title) title.textContent = textOnly && readContext && readContext.title ? readContext.title : programTitle+' 걷기';
  try{
    const planTitle=document.querySelector('#readPlanBar h3');
    if(planTitle) planTitle.textContent=programTitle+' 걷기 계획';
    const navReadBtn=document.getElementById('navReadBtn');
    if(navReadBtn && !(readContext && readContext.programId==='program40')) navReadBtn.textContent=programTitle+' 걷기';
  }catch(e){}
  updatePlanToggleLabel();
  try{ if(typeof renderPilgrimProgramChrome==='function') renderPilgrimProgramChrome(); }catch(e){}
}

function view(id,planId,entry,opts){
  if(id==='admin'&&!(window.cloudAccount&&window.cloudAccount.isAdmin)){ try{toast('관리자 화면 권한이 필요합니다.')}catch(e){} id='home'; }
  if(id==='certAdmin'&&!(window.cloudAccount&&window.cloudAccount.isAdmin)){ try{toast('관리자 화면 권한이 필요합니다.')}catch(e){} id='home'; }
  if(id==='verseShelf') id='notes';
  const nextSub=(opts&&Object.prototype.hasOwnProperty.call(opts,'sub'))?opts.sub:(id===currentViewId?navCurrentSub:null);
  if(id==='read'){
    if(nextSub&&nextSub.context) readContext=nextSub.context;
    else if(entry!=='text-only') readContext=null;
  }
  /* v198: 화면·하위 화면 전환을 기록에 쌓는다(navPushSub가 같은 화면·같은
   * 하위 화면이면 쌓지 않고, 주소 동기화도 함께 한다). */
  if(!restoringView) navPushSub(id,nextSub);
  navCurrentSub=nextSub||null;
  currentViewId=id;
  if(id!=='read'&&noteVerseTarget==='today') noteVerseTarget='';
  /* v170: 읽기 화면을 벗어나면 스크롤로 숨긴 상단 헤더(aside-sunk)를 되돌린다. */
  try{ document.body.classList.remove('aside-sunk'); document.body.classList.remove('read-nav-sunk'); }catch(e){}
  /* v170: planId·entry 없는 진입은 저장된 계획을 활성 계획으로 읽는다. */
  if(id==='read'){
    let resolvedPlanId=planId||'';
    if(!resolvedPlanId && !entry && readEntryMode('', entry, hasSavedPlan())==='continue'){
      try{
        const active=(typeof getActivePlan==='function')?getActivePlan():null;
        if(active && active.id) resolvedPlanId=active.id;
      }catch(e){}
    }
    activeReadPlanId=resolvedPlanId;
  }
  document.querySelectorAll('main section').forEach(s=>s.classList.add('hidden'));
  $(id).classList.remove('hidden');
  document.querySelectorAll('.nav button').forEach(b=>{
    const on=b.dataset.v===id;
    b.classList.toggle('active',on);
    if(on) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current');
  });
  document.body.classList.toggle('read-mode', id==='read');
  renderViewHooks(id,planId,entry);
  announceView(id);
  /* v177: 성경통독 40주간 화면을 그린다. 다른 화면으로 나가면 영상을 멈춘다
   * (a11y 테스트가 view() 앞부분 3000자 안에서 announceView를 찾으므로, 이 갈고리는 그 뒤에 둔다). */
  if(id==='program40'){ try{ renderProgram40(); }catch(e){} }
  else { try{ if(typeof stopProgram40Video==='function') stopProgram40Video(); }catch(e){} }
  /* v198: 말씀의 길·연대순 상단 메뉴와 순례 지도 관리 영역 갱신. */
  try{ if(typeof renderPilgrimProgramChrome==='function') renderPilgrimProgramChrome(); }catch(e){}
  updateBackButtons();
  if(!(opts&&opts.keepScroll)) window.scrollTo(0,0);
}

/* 화면별 렌더 갈고리. view() 본문이 길어지지 않게 분리했다(v198). */
function renderViewHooks(id,planId,entry){
  if(id==='home')dashboard();
  if(id==='missa'){
    if(!missaLoaded)loadMissa();
    // 날짜가 바뀌면 기기 로컬 날짜의 전례로 다시 불러온다 (설계 2-2번 안 A).
    else if(typeof missaDateIsStale==='function'&&missaDateIsStale())loadMissa();
  }
  if(id==='plan'){onAutoModeChange();if($('autoEnd')&&!$('autoEnd').value){const d=new Date();d.setDate(d.getDate()+364);$('autoEnd').value=d.toISOString().slice(0,10)}renderSavedPlans();renderCompletedPlans();syncPeriodFromAuto();preview();}
  if(id==='notes'){renderNotes();try{renderVerseShelf();}catch(e){}}
  if(id==='stats')stats();
  if(id==='admin'&&window.cloudAccount)window.cloudAccount.renderAdmin(false);
  if(id==='certAdmin'&&window.renderCertAdmin)window.renderCertAdmin();
  if(id==='badges'){checkBadgeAwards();renderBadges();}
  if(id==='settings'){ try{ applyTextStyle(); }catch(e){} if(window.syncSettingsIdentity) window.syncSettingsIdentity(); try{ if(typeof renderBackupStatus==='function') renderBackupStatus(); }catch(e){} try{ if(typeof renderOverallRecords==='function') renderOverallRecords(); }catch(e){} }
  if(id==='guide'&&window.renderGuide) window.renderGuide();
  if(id==='read'){refreshReadBookSelect(true);refreshReadChapterSelect(selectedChapter);loadChapter(false);renderReadPlanPreview();updateMarkButtons();try{ showReadTypebar(); }catch(e){} applyReadEntry(readEntryMode(planId, entry, hasSavedPlan()));try{ if(typeof renderReadMapSummary==='function') renderReadMapSummary(); }catch(e){}}
}

/* 기기 뒤로 가기(v169 일반화): 쌓인 화면 기록으로 복원한다.
 * 기록이 없으면(앱 밖에서 들어온 경우) 홈으로 돌린다.
 * "홈으로 돌아가기" 버튼은 history.back()으로 같은 경로를 탄다 (app.js backFromMissa). */
window.addEventListener('popstate', function(e){
  try{
    const state=(e&&e.state)||{};
    const target=state.logosView||'home';
    const idx=(typeof state.logosIndex==='number')?state.logosIndex:null;
    navSaveScroll();
    let entry=null;
    if(idx!==null&&navStack[idx]){ navIndex=idx; entry=navStack[idx]; }
    else { navStack=[{view:target,sub:state.logosSub||null,scroll:0}]; navIndex=0; entry=navStack[0]; }
    const sub=entry.sub||state.logosSub||null;
    /* 하위 화면 상태 복원: 40주간 모드와 묵상 노트 기록 화면. */
    try{
      if(target==='program40'&&sub&&sub.mode&&typeof program40View!=='undefined'){
        program40View={mode:sub.mode,week:sub.week||0,day:sub.day||0};
      }
      if(target==='programEntry'&&sub&&sub.kind==='records'&&typeof renderProgramRecordsBody==='function'){
        renderProgramRecordsBody(sub.program,sub.type||'all');
      }
      if(target==='programEntry'&&sub&&sub.kind==='weeks'&&typeof renderPilgrimWeeksBody==='function'){
        renderPilgrimWeeksBody(sub.program);
      }
      if(target==='programEntry'&&sub&&sub.kind==='week'&&typeof renderPilgrimWeekBody==='function'){
        renderPilgrimWeekBody(sub.program,sub.week||1);
      }
    }catch(err2){}
    restoringView=true;
    try{ view(target,undefined,undefined,{sub:sub,keepScroll:true}); }finally{ restoringView=false; }
    try{ window.scrollTo(0,entry.scroll||0); }catch(err3){}
    updateBackButtons();
  }catch(err){ restoringView=false; }
});

/* v170: 메뉴에서 걷기로 들어가면 홈 대표 버튼과 같은 곳으로 간다.
 *        읽을 분량 남음 → 오늘의 순례 분량 첫 장, 오늘 완료+밀림 →
 *        밀린 분량 첫 장, 오늘 모두 끝남 → 마지막 읽은 곳, 계획 없음 →
 *        직접 장 탐색(view('read')). */
function enterReadFromMenu(){
  if(!hasSavedPlan()){ view('read'); return; }
  try{
    const st=(typeof homeHeroState==='function')?homeHeroState():null;
    if(st){
      if(st.state==='continue' && typeof openTodayPortion==='function'){ openTodayPortion(); return; }
      if(st.state==='backlog' && typeof readBacklog==='function'){ readBacklog(st.plan.id); return; }
      if(st.state==='done' && typeof resumeLastRead==='function'){ resumeLastRead(); return; }
    }
  }catch(e){}
  view('read');
}

/* v172: 사이드 메뉴에서 순례 만들기로 들어가면 계획이 있으면 수정 화면으로,
 * 없으면 만들기 화면으로 간다. 수정은 기존 editSavedPlan 진입을 재사용한다
 */
function enterPlanFromMenu(){
  try{
    const active=(typeof getActivePlan==='function')?getActivePlan():null;
    if(active && active.id && typeof editSavedPlan==='function'){ editSavedPlan(active.id); return; }
    if(hasSavedPlan() && typeof editSavedPlan==='function'){
      const first=(typeof savedPlans!=='undefined' && savedPlans[0]) ? savedPlans[0] : null;
      if(first && first.id){ editSavedPlan(first.id); return; }
    }
  }catch(e){}
  view('plan');
}

/* 사이드 네비: data-v 기반 (인라인 onclick 제거됨) */
document.querySelectorAll('.nav button[data-v]').forEach(function(b){
  b.addEventListener('click', function(){
    if(b.dataset.v==='read'){ enterReadFromMenu(); return; }
    if(b.dataset.v==='plan' && b.id==='planNavBtn'){ enterPlanFromMenu(); return; }
    if(b.dataset.v==='badges' && typeof openAllAlbum==='function'){ openAllAlbum('badges'); return; }
    view(b.dataset.v);
  });
});

/* v201: 계획 메뉴 토글은 상단 메뉴의 togglePlanCard 액션으로 연결한다. */
