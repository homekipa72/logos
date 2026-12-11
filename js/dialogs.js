/* dialogs.js — 알림·확인 대화상자(appDialog·appAlert·appConfirm·appPrompt) */

'use strict';

function appDialog({title, message, confirmLabel, cancelLabel, danger, input}){
  return new Promise(resolve=>{
    const m=$('appDialog'); if(!m){ resolve(window.confirm(message)); return; }
    $('appDialogTitle').textContent=title||'알림';
    $('appDialogMessage').textContent=message||'';
    const ok=$('appDialogOk'), cancel=$('appDialogCancel');
    ok.textContent=confirmLabel||'확인';
    if(cancelLabel){ cancel.classList.remove('hidden'); cancel.textContent=cancelLabel; }
    else cancel.classList.add('hidden');
    /* v172: 입력 확인(appPrompt) — 대화상자 안에 입력란을 둔다.
     * window.prompt 대신 쓴다. 확인을 누르면 입력값을, 취소·Esc·배경 클릭이면
     * null을 돌려준다. 입력란이 없을 때는 예전처럼 true/false를 돌려준다. */
    const inputWrap=$('appDialogInputWrap'), inputEl=$('appDialogInput'), inputLabel=$('appDialogInputLabel');
    if(input && inputWrap && inputEl){
      inputWrap.classList.remove('hidden');
      if(inputLabel) inputLabel.textContent=input.label||'';
      inputEl.value='';
      inputEl.placeholder=input.placeholder||'';
      inputEl.setAttribute('aria-label', input.label||'입력');
    } else if(inputWrap){
      inputWrap.classList.add('hidden');
      if(inputEl) inputEl.value='';
    }
    /* v169: 시작하기 창과 같은 수준의 Esc·초점 이동/복원·Tab 순환. */
    const returnFocus=document.activeElement||null;
    m.classList.remove('hidden');
    m.setAttribute('aria-hidden','false');
    const keydown=(e)=>{
      if(e.key==='Escape'){ e.preventDefault(); done(!!cancelLabel?false:true); return; }
      if(e.key!=='Tab') return;
      const focusables=[inputEl, ok, cancel].filter(b=>b&&!b.classList.contains('hidden')&&!(b===inputEl&&!input));
      if(!focusables.length) return;
      const first=focusables[0], last=focusables[focusables.length-1];
      if(e.shiftKey&&document.activeElement===first){ e.preventDefault(); last.focus(); }
      else if(!e.shiftKey&&document.activeElement===last){ e.preventDefault(); first.focus(); }
    };
    const done=(v)=>{
      m.classList.add('hidden');
      m.setAttribute('aria-hidden','true');
      ok.onclick=null; cancel.onclick=null; m.onclick=null;
      if(inputEl) inputEl.onkeydown=null;
      document.removeEventListener('keydown',keydown);
      if(returnFocus&&typeof returnFocus.focus==='function'){ try{ returnFocus.focus(); }catch(e){} }
      if(input){ resolve(v===true ? (inputEl?inputEl.value:'') : null); return; }
      resolve(v);
    };
    document.addEventListener('keydown',keydown);
    ok.onclick=()=>done(true);
    cancel.onclick=()=>done(false);
    m.onclick=(e)=>{ if(e.target===m && cancelLabel) done(false); };
    if(inputEl) inputEl.onkeydown=(e)=>{ if(e.key==='Enter'){ e.preventDefault(); done(true); } };
    if(input && inputEl && typeof inputEl.focus==='function') inputEl.focus();
    else if(typeof ok.focus==='function') ok.focus();
  });
}

function appAlert(message, title){ return appDialog({title:title||'알림', message, confirmLabel:'확인'}); }

function appConfirm(message, title){ return appDialog({title:title||'확인', message, confirmLabel:'확인', cancelLabel:'취소'}); }

/* v172: 입력 확인 — 확인 시 입력 문자열, 취소·Esc 시 null을 돌려준다. */
function appPrompt(message, title, input){
  return appDialog({title:title||'확인', message, confirmLabel:'확인', cancelLabel:'취소', input:input||{}});
}
