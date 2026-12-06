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

function view(id,planId){
  if(id==='admin'&&!(window.cloudAccount&&window.cloudAccount.isAdmin)){ try{toast('관리자 화면 권한이 필요합니다.')}catch(e){} id='home'; }
  if(id==='certAdmin'&&!(window.cloudAccount&&window.cloudAccount.isAdmin)){ try{toast('관리자 화면 권한이 필요합니다.')}catch(e){} id='home'; }
  if(id==='verseShelf') id='notes';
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
    // 날짜가 바뀌면 접속한 날짜의 전례로 다시 불러온다 (설계도 4쪽 날짜 기준).
    else if(typeof missaDateIsStale==='function'&&missaDateIsStale())loadMissa();
    // 기기 뒤로 가기: 오늘의 말씀 보기에서 뒤로 가면 홈으로 돌아간다.
    try{
      if(!history.state||history.state.logosView!=='missa') history.pushState({logosView:'missa'}, '');
    }catch(e){}
  }
  if(id==='plan'){onAutoModeChange();if($('autoEnd')&&!$('autoEnd').value){const d=new Date();d.setDate(d.getDate()+364);$('autoEnd').value=d.toISOString().slice(0,10)}renderRangePreview();renderSavedPlans();renderCompletedPlans();syncPeriodFromAuto();preview();}
  if(id==='notes'){renderNotes();try{renderVerseMeditations();}catch(e){}try{renderVerseShelf();}catch(e){}}
  if(id==='stats')stats();
  if(id==='admin'&&window.cloudAccount)window.cloudAccount.renderAdmin(false);
  if(id==='certAdmin'&&window.renderCertAdmin)window.renderCertAdmin();
  if(id==='badges'){checkBadgeAwards();renderBadges();}
  if(id==='settings'){ try{ applyTextStyle(); }catch(e){} if(window.syncSettingsIdentity) window.syncSettingsIdentity(); }
  if(id==='guide'&&window.renderGuide) window.renderGuide();
  if(id==='read'){refreshReadBookSelect(true);refreshReadChapterSelect(selectedChapter);loadChapter(false);renderReadPlanPreview();updateMarkButtons();try{ showReadTypebar(); }catch(e){}try{ document.body.classList.remove('read-dock-on'); }catch(e){}}
  announceView(id);
  window.scrollTo(0,0);
}

/* 기기 뒤로 가기: 오늘의 말씀 보기 상태가 걷히면 홈으로 돌아간다.
 * "홈으로 돌아가기" 버튼은 history.back()으로 같은 경로를 탄다 (app.js backFromMissa). */
window.addEventListener('popstate', function(){
  try{
    const missa=$('missa');
    if(missa&&!missa.classList.contains('hidden')) view('home');
  }catch(e){}
});

/* 하단 네비: data-v 기반 (인라인 onclick 제거됨) */
document.querySelectorAll('.nav button[data-v], .bottom-nav button[data-v]').forEach(function(b){
  b.addEventListener('click', function(){ view(b.dataset.v); });
});
