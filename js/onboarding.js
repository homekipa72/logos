/* onboarding.js — 첫 시작 환영 안내(오늘 하루 닫기·ESC·Tab 순환·포커스 복귀) */

'use strict';

const ONBOARD_HIDE_KEY='onboardHideUntil_v1';

const LEGACY_ONBOARD_DONE_KEY='logos.guide.welcomeDismissed.v1';

let onboardHideTimer=null;

function nextMidnightTimestamp(){
  const d=new Date();
  d.setHours(24,0,0,0);
  return d.getTime();
}

function scheduleOnboardShow(delay){
  if(onboardHideTimer) clearTimeout(onboardHideTimer);
  onboardHideTimer=setTimeout(function(){
    onboardHideTimer=null;
    store.removeItem(ONBOARD_HIDE_KEY);
    maybeShowOnboard();
  },Math.max(0,delay));
}

function maybeShowOnboard(){
  const m=$('onboardModal'); if(!m) return;
  const hideUntil=Number(store.getItem(ONBOARD_HIDE_KEY)||0);
  const remaining=hideUntil-Date.now();
  if(remaining>0){ scheduleOnboardShow(remaining); return; }
  if(onboardHideTimer){ clearTimeout(onboardHideTimer); onboardHideTimer=null; }
  if(hideUntil) store.removeItem(ONBOARD_HIDE_KEY);
  // 이전 버전의 영구 닫기 플래그는 사용하지 않습니다. 접속할 때마다 안내를 다시 표시합니다.
  store.removeItem(LEGACY_ONBOARD_DONE_KEY);
  store.removeItem('onboardDone_v1');
  openOnboardModal();
}

// 환영 안내 대화상자: 열릴 때 첫 버튼으로 포커스 이동, Tab 순환, ESC 닫기.
// 닫힌 뒤 원래 요소로 포커스 복귀. 하단 '오늘 하루 그만보기'(dismissOnboardToday)만
// 자정까지 숨김을 저장합니다. X 닫기와 하단 '닫기'(closeOnboardModal)는
// 닫기만 하고 숨김을 저장하지 않습니다. 숨김 키는 기존 onboardHideUntil_v1을
// 그대로 쓴다. 새 키를 만들면 기존 자정 숨김과 테스트가 깨진다.
let onboardReturnFocus=null, onboardKeyHandler=null;

function onboardFocusable(m){
  return Array.prototype.filter.call(
    m.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled])'),
    function(el){ return el.getClientRects().length>0; });
}

function openOnboardModal(){
  const m=$('onboardModal'); if(!m) return;
  if(!m.classList.contains('hidden')) return;
  const active=document.activeElement;
  onboardReturnFocus=(active&&active!==document.body)?active:null;
  m.classList.remove('hidden');
  onboardKeyHandler=function(event){
    if(event.key==='Escape'){ event.preventDefault(); closeOnboardModal(true); return; }
    if(event.key!=='Tab') return;
    const items=onboardFocusable(m); if(!items.length) return;
    const first=items[0], last=items[items.length-1], inside=m.contains(document.activeElement);
    if(event.shiftKey&&(!inside||document.activeElement===first)){ event.preventDefault(); last.focus(); }
    else if(!event.shiftKey&&(!inside||document.activeElement===last)){ event.preventDefault(); first.focus(); }
  };
  document.addEventListener('keydown',onboardKeyHandler);
  const items=onboardFocusable(m); if(items.length) items[0].focus();
}

function closeOnboardModal(restoreFocus){
  const m=$('onboardModal'); if(m) m.classList.add('hidden');
  if(onboardKeyHandler){ document.removeEventListener('keydown',onboardKeyHandler); onboardKeyHandler=null; }
  const back=onboardReturnFocus; onboardReturnFocus=null;
  if(restoreFocus&&back&&document.contains(back)&&typeof back.focus==='function') back.focus();
}

function finishOnboard(target){
  const leaving=!!target&&target!=='home';
  closeOnboardModal(!leaving);
  if(leaving) view(target);
}

function dismissOnboardToday(){
  const until=nextMidnightTimestamp();
  store.setItem(ONBOARD_HIDE_KEY,String(until));
  closeOnboardModal(true);
  scheduleOnboardShow(until-Date.now());
}

function hideOnboardForDay(){ dismissOnboardToday(); }

document.addEventListener('DOMContentLoaded',function(){ try{ maybeShowOnboard(); }catch(e){} });
