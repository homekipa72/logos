/* dialogs.js — 알림·확인 대화상자(appDialog·appAlert·appConfirm) */

'use strict';

function appDialog({title, message, confirmLabel, cancelLabel, danger}){
  return new Promise(resolve=>{
    const m=$('appDialog'); if(!m){ resolve(window.confirm(message)); return; }
    $('appDialogTitle').textContent=title||'알림';
    $('appDialogMessage').textContent=message||'';
    const ok=$('appDialogOk'), cancel=$('appDialogCancel');
    ok.textContent=confirmLabel||'확인';
    if(cancelLabel){ cancel.classList.remove('hidden'); cancel.textContent=cancelLabel; }
    else cancel.classList.add('hidden');
    /* v169: 시작하기 창과 같은 수준의 Esc·초점 이동/복원·Tab 순환. */
    const returnFocus=document.activeElement||null;
    m.classList.remove('hidden');
    m.setAttribute('aria-hidden','false');
    const keydown=(e)=>{
      if(e.key==='Escape'){ e.preventDefault(); done(!!cancelLabel?false:true); return; }
      if(e.key!=='Tab') return;
      const focusables=[ok,cancel].filter(b=>b&&!b.classList.contains('hidden'));
      if(!focusables.length) return;
      const first=focusables[0], last=focusables[focusables.length-1];
      if(e.shiftKey&&document.activeElement===first){ e.preventDefault(); last.focus(); }
      else if(!e.shiftKey&&document.activeElement===last){ e.preventDefault(); first.focus(); }
    };
    const done=(v)=>{
      m.classList.add('hidden');
      m.setAttribute('aria-hidden','true');
      ok.onclick=null; cancel.onclick=null; m.onclick=null;
      document.removeEventListener('keydown',keydown);
      if(returnFocus&&typeof returnFocus.focus==='function'){ try{ returnFocus.focus(); }catch(e){} }
      resolve(v);
    };
    document.addEventListener('keydown',keydown);
    ok.onclick=()=>done(true);
    cancel.onclick=()=>done(false);
    m.onclick=(e)=>{ if(e.target===m && cancelLabel) done(false); };
    if(typeof ok.focus==='function') ok.focus();
  });
}

function appAlert(message, title){ return appDialog({title:title||'알림', message, confirmLabel:'확인'}); }

function appConfirm(message, title){ return appDialog({title:title||'확인', message, confirmLabel:'확인', cancelLabel:'취소'}); }
