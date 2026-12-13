/* home.js — 홈 화면(오늘 분량·계획 요약·이어 읽기) */

'use strict';

function startItemsForPlan(p){
  const backlog=backlogForPlan(p).map(it=>({...it,done:false,planName:p.name||'',period:0}));
  const today=todayItemsForPlan(p).filter(t=>!t.done);
  const mode=p.readOrder||'backlogFirst';
  if(mode==='todayFirst')return [...today,...backlog.filter(b=>!today.some(t=>t.key===b.key))];
  if(mode==='mix'){
    const old=backlog.filter(b=>!today.some(t=>t.key===b.key)),out=[];
    for(let i=0;i<Math.max(old.length,today.length);i++){if(old[i])out.push(old[i]);if(today[i])out.push(today[i]);}
    return out;
  }
  return [...backlog,...today.filter(t=>!backlog.some(b=>b.key===t.key))];
}

/* 홈 대표 버튼: 정식 구현은 js/plans-ui.js의 homeHeroState()
 * (v141, 원격) — 표시와 이동이 한곳의 판정을 공유한다.
 * 로컬 Step 1의 homeNextAction()/applyHomeHeroAction()은 같은 기능의
 * 병렬 구현이어서 리베이스에서 제거했다. */


/* 메인 화면 구절: 인증서 구절 중 짧은 30개를 접속할 때마다 무작위로
 * 하나 보여 준다 (v156, 2026-12-08). 한 번의 접속 안에서는 바뀌지 않는다. */
const HOME_VERSES=[
  {sentence:'당신의 말씀은 제 발에 등불, 제 길에 빛입니다',ref:'시편 119,105'},
  {sentence:'한처음에 하느님께서 하늘과 땅을 창조하셨다',ref:'창세 1,1'},
  {sentence:'나는 있는 나다',ref:'탈출 3,14'},
  {sentence:'주님께서 그대에게 복을 내리시고 그대를 지켜 주시리라',ref:'민수 6,24'},
  {sentence:'이스라엘아, 들어라! 주 우리 하느님은 한 분이신 주님이시다',ref:'신명 6,4'},
  {sentence:'나와 내 집안은 주님을 섬길 것이다',ref:'여호 24,15'},
  {sentence:'주님, 말씀하십시오. 당신 종이 듣고 있습니다',ref:'1사무 3,10'},
  {sentence:'주님께 감사하여라, 그분은 좋으신 분, 주님의 자애는 영원하시다',ref:'1역대 16,34'},
  {sentence:'주님 안에서 기뻐하는 것이 여러분의 힘입니다',ref:'느헤 8,10'},
  {sentence:'주님은 나의 목자, 나는 아쉬울 것 없어라',ref:'시편 23,1'},
  {sentence:'주님을 경외함은 지식의 근본이다',ref:'잠언 1,7'},
  {sentence:'사랑은 죽음처럼 강하고 열정은 저승처럼 거세다',ref:'아가 8,6'},
  {sentence:'모든 지혜는 주님에게서 오며 영원히 그분과 함께 있다',ref:'집회 1,1'},
  {sentence:'공정이 물처럼 흐르게 하고 정의가 강물처럼 흐르게 하여라',ref:'아모 5,24'},
  {sentence:'옷이 아니라 너희 마음을 찢어라',ref:'요엘 2,13'},
  {sentence:'구원은 주님의 것입니다',ref:'요나 2,10'},
  {sentence:'공정을 실천하고 신의를 사랑하며 겸손하게 네 하느님과 함께 걷는 것이 아니냐?',ref:'미카 6,8'},
  {sentence:'의인은 성실함으로 살 것이다',ref:'하바 2,4'},
  {sentence:'나를 따라오너라. 내가 너희를 사람 낚는 어부로 만들겠다',ref:'마태 4,19'},
  {sentence:'보라, 내가 세상 끝 날까지 언제나 너희와 함께 있겠다',ref:'마태 28,20'},
  {sentence:'때가 차서 하느님의 나라가 가까이 왔다. 회개하고 복음을 믿어라',ref:'마르 1,15'},
  {sentence:'사람의 아들은 잃은 이들을 찾아 구원하러 왔다',ref:'루카 19,10'},
  {sentence:'말씀이 사람이 되시어 우리 가운데 사셨다',ref:'요한 1,14'},
  {sentence:'의인은 믿음으로 살 것이다',ref:'로마 1,17'},
  {sentence:'사랑은 기다리며 사랑을 베풀고, 시기하지 않으며 자랑하지 않습니다',ref:'1코린 13,4'},
  {sentence:'나는 약할 때에 강합니다',ref:'2코린 12,10'},
  {sentence:'나에게 힘을 주시는 분 안에서 나는 모든 것을 할 수 있습니다',ref:'필리 4,13'},
  {sentence:'실천이 없는 믿음은 죽은 것입니다',ref:'야고 2,17'},
  {sentence:'하느님은 사랑이십니다',ref:'1요한 4,8'},
  {sentence:'보라, 내가 모든 것을 새롭게 만든다',ref:'묵시 21,5'}
];
let homeVersePicked=false;
function pickHomeVerse(random){
  const r=typeof random==='function'?random():Math.random();
  return HOME_VERSES[Math.min(HOME_VERSES.length-1,Math.floor(r*HOME_VERSES.length))];
}
function renderHomeVerse(){
  if(homeVersePicked)return;
  homeVersePicked=true;
  const v=pickHomeVerse();
  const verseEl=$('homeHeroVerseText'),sourceEl=$('homeHeroVerseSource');
  if(verseEl)verseEl.textContent='“'+v.sentence+'.”';
  if(sourceEl)sourceEl.textContent=v.ref;
  fitHomeVerse();
}

/* 구절 칸(너비·높이 고정) 안에 들어가도록 글자 크기를 자동으로 줄인다
 * (v157, 2026-12-08). 짧은 구절은 30px, 긴 구절은 칸에 맞게 작아진다. */
function fitHomeVerse(){
  const box=$('homeHeroVerse'),text=$('homeHeroVerseText');
  if(!box||!text)return;
  let size=20;
  box.style.fontSize=size+'px';
  while(size>15&&text.offsetHeight>box.clientHeight){
    size-=1;
    box.style.fontSize=size+'px';
  }
}
/* 시작하기 창(v168, A안): 걷기 계획이 없을 때만 메인 진입 시 띄운다.
 * 계획 유무는 homeHeroState()의 noPlan 판정을 그대로 재사용한다.
 * X 닫기는 이번 접속(페이지 로드) 안에서만 유효하고, 「오늘 하루 보지
 * 않기」는 기기 날짜(YYYY-MM-DD)를 저장해 오늘은 다시 뜨지 않는다. */
const START_WINDOW_HIDDEN_KEY='startWindowHiddenDate_v1';
let startWindowClosedThisSession=false;
let startWindowReturnFocus=null;
function startWindowTodayKey(now){
  const d=now||new Date();
  const pad=(n)=>String(n).padStart(2,'0');
  return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
}
function shouldShowStartWindow(state,hiddenDate,todayKey,closedThisSession){
  return state==='noPlan'&&!closedThisSession&&hiddenDate!==todayKey;
}
function startWindowKeydown(e){
  const modal=$('startWindow');
  if(!modal||modal.classList.contains('hidden'))return;
  if(e.key==='Escape'){ e.preventDefault(); closeStartWindow(); return; }
  if(e.key!=='Tab')return;
  const focusables=Array.from(modal.querySelectorAll('button:not([disabled])'));
  if(!focusables.length)return;
  const first=focusables[0],last=focusables[focusables.length-1];
  if(e.shiftKey&&document.activeElement===first){ e.preventDefault(); last.focus(); }
  else if(!e.shiftKey&&document.activeElement===last){ e.preventDefault(); first.focus(); }
}
function maybeShowStartWindow(){
  const modal=$('startWindow');
  if(!modal||!modal.classList.contains('hidden'))return;
  const home=$('home');
  if(!home||home.classList.contains('hidden'))return;
  let state='';
  try{ state=homeHeroState().state; }catch(e){ return; }
  let hiddenDate=null;
  try{ hiddenDate=store.getItem(START_WINDOW_HIDDEN_KEY); }catch(e){}
  if(!shouldShowStartWindow(state,hiddenDate,startWindowTodayKey(),startWindowClosedThisSession))return;
  startWindowReturnFocus=document.activeElement||null;
  modal.classList.remove('hidden');
  modal.setAttribute('aria-hidden','false');
  document.addEventListener('keydown',startWindowKeydown);
  const closeBtn=$('startWindowCloseBtn');
  if(closeBtn&&typeof closeBtn.focus==='function')closeBtn.focus();
}
function closeStartWindow(){
  startWindowClosedThisSession=true;
  const modal=$('startWindow');
  if(modal){ modal.classList.add('hidden'); modal.setAttribute('aria-hidden','true'); }
  document.removeEventListener('keydown',startWindowKeydown);
  if(startWindowReturnFocus&&typeof startWindowReturnFocus.focus==='function'){
    try{ startWindowReturnFocus.focus(); }catch(e){}
  }
  startWindowReturnFocus=null;
}
function hideStartWindowToday(){
  try{ store.setItem(START_WINDOW_HIDDEN_KEY,startWindowTodayKey()); }catch(e){}
  closeStartWindow();
}
function startWindowGoPlan(){
  startWindowReturnFocus=null;
  closeStartWindow();
  if(typeof window!=='undefined'&&typeof window.openGuideDestination==='function')window.openGuideDestination('plan');
  else if(typeof view==='function')view('plan');
}
function dashboard(){
  try{ renderHomeVerse(); }catch(e){}
  const t=$('today');
  if(t) t.textContent=new Date().toLocaleDateString('ko-KR',{year:'numeric',month:'long',day:'numeric',weekday:'long'});
  try{ renderHomeTodayCta(); }catch(e){}
  try{ renderHomeHeroPlanBtn(); }catch(e){}
  try{ renderLogosPrograms(); }catch(e){}
  /* 6단계: 홈 하단 순례 계획 목록은 없앴다. v187부터 히어로 아래
   * Logos 홈 프로그램 목록 카드가 프로그램 진입점을 맡는다. */
  
  try{renderCompletedPlans()}catch(e){}
  try{ maybeShowStartWindow(); }catch(e){}
}

function resumeLastRead(){
  const p=getActivePlan();
  if(!p){ view('read'); return; }
  openPlanReading(p.id,'last');
}
