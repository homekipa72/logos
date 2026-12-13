/* navigation.js — 화면 전환(view)·문서 제목·초점·하단 네비 */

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
 *            보여주고 계획 카드와 책·장 선택은 '계획 보기'로 연다.
 *  direct:   직접 장 탐색(계획이 없을 때의 "말씀의 길 걷기" 등).
 *            책·장 선택을 처음부터 열어둔다.
 * 구분은 기존 호출 계약에서 온다. planId가 있으면 특정 책·장으로 들어가는
 * 진입이므로 continue, 없으면 직접 탐색이므로 direct가 기본이다.
 * v170: planId가 없어도 저장된 계획이 있으면 본문 우선(continue)이다.
 *        메뉴에서 걷기로 들어갈 때 계획표 요약이 아니라 본문이 바로 보인다.
 * 명시적으로 entry를 넘긴 호출은 그 값을 쓴다. 새 URL 체계나 전역 플래그는
 * 만들지 않는다. */
function readEntryMode(planId, entry, hasPlan){
  if(entry === 'continue' || entry === 'direct') return entry;
  if(planId) return 'continue';
  /* hasPlan은 호출자(view)가 hasSavedPlan()으로 넘긴다. 단독 로드
   * 테스트에서는 생략하면 계획 없음(direct)으로 본다. */
  return hasPlan ? 'continue' : 'direct';
}

/* v161: 계획 카드 접힘(요약)/펼침(상세) 전환. 닫기는 접힌 상태로 돌아간다. */
function expandPlanCard(){
  const c=$('readPlanCompact'), e=$('readPlanExpanded');
  if(c) c.classList.add('hidden');
  if(e) e.classList.remove('hidden');
  updatePlanToggleLabel();
}
function collapsePlanCard(){
  const c=$('readPlanCompact'), e=$('readPlanExpanded');
  if(c) c.classList.remove('hidden');
  if(e) e.classList.add('hidden');
  updatePlanToggleLabel();
}
/* v170: 계획 보기/계획 닫기 토글 문구. 상세 카드가 펼쳐져 있을 때만
 * '계획 닫기'이고, 그 외(접힌 요약·이어 읽기 진입으로 계획 카드 숨김)에는
 * '계획 보기'이다. */
function isPlanCardExpanded(){
  const bar=$('readPlanBar'), e=$('readPlanExpanded');
  if(!bar || bar.classList.contains('hidden')) return false;
  return !!(e && !e.classList.contains('hidden'));
}
function updatePlanToggleLabel(){
  let b=null;
  try{ b=$('btnChangeBook'); }catch(e){ return; }
  if(!b) return;
  const expanded=isPlanCardExpanded();
  b.textContent=expanded?'계획 닫기':'계획 보기';
  if(typeof b.setAttribute==='function'){
    b.setAttribute('aria-label', expanded
      ? '계획 닫기 — 계획 카드를 접힌 요약으로 돌리기'
      : '계획 보기 — 계획 카드와 성경 본문 선택 열기');
  }
}
/* v169: 기기 뒤로가기를 모든 주요 화면으로 일반화한다.
 * 화면 전환마다 history에 쌓고, popstate에서는 쌓인 화면으로 복원한다.
 * 메인(home)이 첫 기록이라 메인에서 뒤로가기를 누르면 앱을 나간다. */
let currentViewId='home';
let restoringView=false;
/* v187 딥링크: 첫 진입 주소를 해석해 첫 history 기록을 그 화면·정규화된
 * 주소로 맞춘다. 쿼리 없는 진입은 지금처럼 홈이다. */
try{
  const route=(typeof LogosRouter!=='undefined')
    ? LogosRouter.initialRoute(location.search,location.href) : null;
  if(route){
    currentViewId=route.viewId;
    history.replaceState({logosView:route.viewId},'',route.url);
  } else if(!history.state||!history.state.logosView) history.replaceState({logosView:'home'},'');
}catch(e){}

function applyReadEntry(entry){
  const showPicker = entry !== 'continue';
  const planBar = $('readPlanBar');
  const selectCard = $('readSelectCard');
  const changeBtn = $('btnChangeBook');
  if(planBar) planBar.classList.toggle('hidden', !showPicker);
  if(selectCard) selectCard.classList.toggle('hidden', !showPicker);
  // v151: '계획 보기'는 항상 보여, 계획 카드를 닫은 뒤에도 다시 열 수 있게 한다.
  if(changeBtn) changeBtn.classList.remove('hidden');
  updatePlanToggleLabel();
}

function view(id,planId,entry){
  if(id==='admin'&&!(window.cloudAccount&&window.cloudAccount.isAdmin)){ try{toast('관리자 화면 권한이 필요합니다.')}catch(e){} id='home'; }
  if(id==='certAdmin'&&!(window.cloudAccount&&window.cloudAccount.isAdmin)){ try{toast('관리자 화면 권한이 필요합니다.')}catch(e){} id='home'; }
  if(id==='verseShelf') id='notes';
  if(!restoringView&&id!==currentViewId){
    /* v187: 주소 동기화(딥링크 화면은 view 유지, 그 밖은 제거). */
    try{
      const url=(typeof LogosRouter!=='undefined') ? LogosRouter.urlForView(id,location.href) : '';
      history.pushState({logosView:id},'',url||undefined);
    }catch(e){}
  }
  currentViewId=id;
  if(id!=='read'&&noteVerseTarget==='today') noteVerseTarget='';
  /* v170: 읽기 화면을 벗어나면 스크롤로 숨긴 상단 헤더(aside-sunk)를 되돌린다. */
  try{ document.body.classList.remove('aside-sunk'); }catch(e){}
  /* v170: planId·entry 없는 진입은 저장된 계획을 활성 계획으로 읽는다.
   * 명시한 진입(지도에서 계획 밖 책 열기 등)은 그대로 둔다. */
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
  document.querySelectorAll('.nav button, .bottom-nav button').forEach(b=>{
    const on=b.dataset.v===id;
    b.classList.toggle('active',on);
    if(on) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current');
  });
  document.body.classList.toggle('read-mode', id==='read');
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
  if(id==='settings'){ try{ applyTextStyle(); }catch(e){} if(window.syncSettingsIdentity) window.syncSettingsIdentity(); try{ if(typeof renderBackupStatus==='function') renderBackupStatus(); }catch(e){} }
  if(id==='guide'&&window.renderGuide) window.renderGuide();
  if(id==='read'){refreshReadBookSelect(true);refreshReadChapterSelect(selectedChapter);loadChapter(false);renderReadPlanPreview();updateMarkButtons();try{ showReadTypebar(); }catch(e){} applyReadEntry(readEntryMode(planId, entry, hasSavedPlan()));}
  announceView(id);
  /* v177: 성경통독 40주간 화면을 그린다. 다른 화면으로 나가면 영상을 멈춘다
   * (a11y 테스트가 view() 앞부분 3000자 안에서 announceView를 찾으므로, 이 갈고리는 그 뒤에 둔다). */
  if(id==='program40'){ try{ renderProgram40(); }catch(e){} }
  else { try{ if(typeof stopProgram40Video==='function') stopProgram40Video(); }catch(e){} }
  window.scrollTo(0,0);
}

/* 기기 뒤로 가기(v169 일반화): 쌓인 화면 기록으로 복원한다.
 * 기록이 없으면(앱 밖에서 들어온 경우) 홈으로 돌린다.
 * "홈으로 돌아가기" 버튼은 history.back()으로 같은 경로를 탄다 (app.js backFromMissa). */
window.addEventListener('popstate', function(e){
  try{
    const target=(e&&e.state&&e.state.logosView)||'home';
    restoringView=true;
    try{ view(target); }finally{ restoringView=false; }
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
 * (옛 종류 계획은 전환 확인창을 거친다). */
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

/* 하단 네비: data-v 기반 (인라인 onclick 제거됨) */
document.querySelectorAll('.nav button[data-v], .bottom-nav button[data-v]').forEach(function(b){
  b.addEventListener('click', function(){
    if(b.dataset.v==='read'){ enterReadFromMenu(); return; }
    if(b.dataset.v==='plan' && b.id==='planNavBtn'){ enterPlanFromMenu(); return; }
    view(b.dataset.v);
  });
});

/* Logos 설계 Step 3: '계획 보기'는 계획 카드와 책·장 선택을 다시 연다.
 * v170: 계획 보기/계획 닫기 토글. 펼치면 '계획 닫기'가 되고, 누르면
 * 카드 안 닫기와 같은 효과로 접힌 요약 상태로 돌아간다.
 * 카드 안 닫기 버튼은 삭제했다. */
(function(){
  const b = document.getElementById('btnChangeBook');
  if(b && typeof b.addEventListener === 'function'){
    b.addEventListener('click', function(){
      if(isPlanCardExpanded()){
        /* v161: 닫기는 카드를 숨기지 않고 접힌 요약 상태로 돌아간다. */
        collapsePlanCard();
        return;
      }
      applyReadEntry('direct');
      /* v161: 계획 보기는 접힌 요약을 상세로 펼친다. 책 선택 칸 초점은
       * 폰에서 책 목록 창을 여므로 주지 않는다(v160). */
      expandPlanCard();
    });
    updatePlanToggleLabel();
  }
})();
