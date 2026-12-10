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

/* Logos 설계 Step 3 — 읽기 진입 구분.
 *  continue: 홈 이어 읽기·지도에서 책 열기·특정 장 딥링크. 본문·제목을 먼저
 *            보여주고 계획 카드와 책·장 선택은 '계획 보기'로 연다.
 *  direct:   직접 장 탐색(계획 화면의 "말씀의 길 걷기" 등, planId 없음).
 *            책·장 선택을 처음부터 열어둔다.
 * 구분은 기존 호출 계약에서 온다. planId가 있으면 특정 책·장으로 들어가는
 * 진입이므로 continue, 없으면 직접 탐색이므로 direct가 기본이다.
 * 명시적으로 entry를 넘긴 호출은 그 값을 쓴다. 새 URL 체계나 전역 플래그는
 * 만들지 않는다. */
function readEntryMode(planId, entry){
  if(entry === 'continue' || entry === 'direct') return entry;
  return planId ? 'continue' : 'direct';
}

/* v161: 계획 카드 접힘(요약)/펼침(상세) 전환. 닫기는 접힌 상태로 돌아간다. */
function expandPlanCard(){
  const c=$('readPlanCompact'), e=$('readPlanExpanded');
  if(c) c.classList.add('hidden');
  if(e) e.classList.remove('hidden');
}
function collapsePlanCard(){
  const c=$('readPlanCompact'), e=$('readPlanExpanded');
  if(c) c.classList.remove('hidden');
  if(e) e.classList.add('hidden');
}
/* v169: 기기 뒤로가기를 모든 주요 화면으로 일반화한다.
 * 화면 전환마다 history에 쌓고, popstate에서는 쌓인 화면으로 복원한다.
 * 메인(home)이 첫 기록이라 메인에서 뒤로가기를 누르면 앱을 나간다. */
let currentViewId='home';
let restoringView=false;
try{ if(!history.state||!history.state.logosView) history.replaceState({logosView:'home'},''); }catch(e){}

function applyReadEntry(entry){
  const showPicker = entry !== 'continue';
  const planBar = $('readPlanBar');
  const selectCard = $('readSelectCard');
  const changeBtn = $('btnChangeBook');
  if(planBar) planBar.classList.toggle('hidden', !showPicker);
  if(selectCard) selectCard.classList.toggle('hidden', !showPicker);
  // v151: '계획 보기'는 항상 보여, 계획 카드를 닫은 뒤에도 다시 열 수 있게 한다.
  if(changeBtn) changeBtn.classList.remove('hidden');
}

function view(id,planId,entry){
  if(id==='admin'&&!(window.cloudAccount&&window.cloudAccount.isAdmin)){ try{toast('관리자 화면 권한이 필요합니다.')}catch(e){} id='home'; }
  if(id==='certAdmin'&&!(window.cloudAccount&&window.cloudAccount.isAdmin)){ try{toast('관리자 화면 권한이 필요합니다.')}catch(e){} id='home'; }
  if(id==='verseShelf') id='notes';
  if(!restoringView&&id!==currentViewId){
    try{ history.pushState({logosView:id},''); }catch(e){}
  }
  currentViewId=id;
  if(id!=='read'&&noteVerseTarget==='today') noteVerseTarget='';
  if(id==='read') activeReadPlanId=planId||'';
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
  if(id==='read'){refreshReadBookSelect(true);refreshReadChapterSelect(selectedChapter);loadChapter(false);renderReadPlanPreview();updateMarkButtons();try{ showReadTypebar(); }catch(e){} applyReadEntry(readEntryMode(planId, entry));}
  announceView(id);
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

/* 하단 네비: data-v 기반 (인라인 onclick 제거됨) */
document.querySelectorAll('.nav button[data-v], .bottom-nav button[data-v]').forEach(function(b){
  b.addEventListener('click', function(){ view(b.dataset.v); });
});

/* Logos 설계 Step 3: '계획 보기'는 계획 카드와 책·장 선택을 다시 연다.
 * v151: 카드의 '닫기'는 걷기 계획 카드만 숨기고, 다시 여는 경로는
 * 상단의 '계획 보기' 버튼이다. */
(function(){
  const b = document.getElementById('btnChangeBook');
  if(b && typeof b.addEventListener === 'function'){
    b.addEventListener('click', function(){
      applyReadEntry('direct');
      /* v161: 계획 보기는 접힌 요약을 상세로 펼친다. 책 선택 칸 초점은
       * 폰에서 책 목록 창을 여므로 주지 않는다(v160). */
      expandPlanCard();
    });
  }
  const closeBtn = document.getElementById('btnClosePlanCard');
  if(closeBtn && typeof closeBtn.addEventListener === 'function'){
    closeBtn.addEventListener('click', function(){
      /* v161: 닫기는 카드를 숨기지 않고 접힌 요약 상태로 돌아간다. */
      collapsePlanCard();
    });
  }
})();
