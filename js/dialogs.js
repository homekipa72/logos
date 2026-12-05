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
    m.classList.remove('hidden');
    const done=(v)=>{ m.classList.add('hidden'); ok.onclick=null; cancel.onclick=null; resolve(v); };
    ok.onclick=()=>done(true);
    cancel.onclick=()=>done(false);
    m.onclick=(e)=>{ if(e.target===m && cancelLabel) done(false); };
  });
}

function appAlert(message, title){ return appDialog({title:title||'알림', message, confirmLabel:'확인'}); }

function appConfirm(message, title){ return appDialog({title:title||'확인', message, confirmLabel:'확인', cancelLabel:'취소'}); }
