/* pwa-install.js — PWA 앱 설치 프롬프트·안내 */

'use strict';

/* PWA 앱 설치 */
(function setupPwaInstall(){
  let deferredPrompt = null;
  const btn = () => document.getElementById('pwaInstallBtn');
  const status = () => document.getElementById('pwaInstallStatus');
  const help = () => document.getElementById('pwaInstallHelp');
  function setStatus(msg){ const el=status(); if(el) el.textContent=msg; }
  function isStandalone(){
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
      || window.navigator.standalone === true;
  }
  function refreshUi(){
    const b = btn();
    if(isStandalone()){
      if(b){ b.disabled = true; b.textContent = '이미 설치됨'; }
      setStatus('Logos가 홈 화면/앱으로 실행 중입니다.');
      return;
    }
    if(deferredPrompt){
      if(b){ b.disabled = false; b.textContent = '앱 설치하기'; }
      setStatus('이 기기에서 앱 설치를 지원합니다. 버튼을 눌러 설치할 수 있습니다.');
    } else {
      if(b){ b.disabled = true; b.textContent = '앱 설치하기'; }
      setStatus('자동 설치 프롬프트를 쓸 수 없습니다. 「설치 방법 안내」를 확인해 주세요.');
    }
  }
  window.promptPwaInstall = async function(){
    if(isStandalone()){ setStatus('이미 앱으로 실행 중입니다.'); return; }
    if(!deferredPrompt){
      const h = help(); if(h) h.hidden = false;
      setStatus('이 브라우저에서는 수동 설치가 필요합니다. 안내를 확인해 주세요.');
      return;
    }
    deferredPrompt.prompt();
    try{
      const choice = await deferredPrompt.userChoice;
      if(choice && choice.outcome === 'accepted') setStatus('설치를 수락했습니다. 잠시 후 홈 화면에서 확인할 수 있습니다.');
      else setStatus('설치가 취소되었습니다.');
    }catch(e){ setStatus('설치 요청 중 문제가 발생했습니다.'); }
    deferredPrompt = null;
    refreshUi();
  };
  window.togglePwaInstallHelp = function(){
    const h = help(); if(!h) return;
    h.hidden = !h.hidden;
  };
  window.addEventListener('beforeinstallprompt', function(e){
    e.preventDefault();
    deferredPrompt = e;
    refreshUi();
  });
  window.addEventListener('appinstalled', function(){
    deferredPrompt = null;
    setStatus('앱이 설치되었습니다.');
    refreshUi();
  });
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', refreshUi);
  else refreshUi();
})();
