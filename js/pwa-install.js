/* pwa-install.js — PWA 앱 설치 프롬프트·안내
 * 설계 2-3번: beforeinstallprompt는 1회성이라 거절·수락 뒤에는 인앱 버튼이
 * 죽는다. 코드가 할 수 있는 것은 거절 직후 수동 설치 안내를 펼치고,
 * 브라우저별 맞춤 안내(A)와 인앱 브라우저 탈출 안내(C)를 주는 것이다.
 * Chrome의 거절 후 재표시 억제(약 90일)는 브라우저 정책이라 코드로 바꿀 수
 * 없다. 설치 진단 화면(B)은 이번 범위 밖이다. 네이티브 래퍼(스토어 앱)도
 * 별도 프로젝트라 범위 밖이다. */

'use strict';

/* PWA 앱 설치 */
(function setupPwaInstall(){
  let deferredPrompt = null;
  let showAllHelp = false;
  const btn = () => document.getElementById('pwaInstallBtn');
  const status = () => document.getElementById('pwaInstallStatus');
  const help = () => document.getElementById('pwaInstallHelp');
  function setStatus(msg){ const el=status(); if(el) el.textContent=msg; }
  function isStandalone(){
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
      || window.navigator.standalone === true;
  }
  // 환경 감지: 기능 감지를 우선하고 UA는 보조로 쓴다. UA는 바뀔 수 있어
  // 알 수 없는 환경이면 모든 안내를 보여준다.
  // 반환: { env, inApp, inAppName }
  // env: ios | android-chrome | android-samsung | android-firefox |
  //      desktop-chrome | mac-safari | desktop-firefox | unknown
  function detectInstallEnv(ua){
    const text = String(ua || (typeof navigator !== 'undefined' ? navigator.userAgent : '') || '');
    const inAppMatch =
      /KAKAOTALK/i.test(text) ? '카카오톡' :
      /Instagram/i.test(text) ? '인스타그램' :
      /FBAN|FBAV/i.test(text) ? '페이스북' :
      /Line\//i.test(text) ? '라인' :
      /NAVER/i.test(text) ? '네이버 앱' :
      /Twitter/i.test(text) ? '트위터' : '';
    const isIOS = /iPhone|iPad|iPod/i.test(text);
    const isAndroid = /Android/i.test(text);
    const isMac = /Macintosh/i.test(text);
    const isFirefox = /Firefox/i.test(text);
    const isSamsung = /SamsungBrowser/i.test(text);
    const isSafari = /Safari/i.test(text) && !/Chrome|CriOS|FxiOS/i.test(text);
    let env = 'unknown';
    if (isIOS) env = 'ios';
    else if (isAndroid && isSamsung) env = 'android-samsung';
    else if (isAndroid && isFirefox) env = 'android-firefox';
    else if (isAndroid) env = 'android-chrome';
    else if (isMac && isSafari) env = 'mac-safari';
    else if (isFirefox) env = 'desktop-firefox';
    else if (/Chrome|Edg|Brave/i.test(text)) env = 'desktop-chrome';
    return { env, inApp: !!inAppMatch, inAppName: inAppMatch };
  }
  function renderInstallHelp(){
    const list = help();
    if(!list) return;
    const { env } = detectInstallEnv();
    const items = list.querySelectorAll ? list.querySelectorAll('li[data-install-env]') : [];
    items.forEach((li) => {
      const match = showAllHelp || env === 'unknown' || li.getAttribute('data-install-env') === env;
      li.hidden = !match;
    });
    const allBtn = document.getElementById('pwaInstallHelpAllBtn');
    if(allBtn) allBtn.textContent = showAllHelp ? '내 브라우저 안내만 보기' : '다른 브라우저 안내 보기';
  }
  function renderInAppBanner(){
    const banner = document.getElementById('pwaInAppBanner');
    if(!banner) return;
    const { inApp, inAppName } = detectInstallEnv();
    if(!inApp || isStandalone()){ banner.classList.add('hidden'); return; }
    const text = document.getElementById('pwaInAppText');
    if(text) text.textContent = inAppName + ' 안에서 열려 있어 앱 설치가 안 됩니다. Safari(또는 Chrome)로 열어 설치해 주세요.';
    const hint = document.getElementById('pwaInAppHint');
    if(hint){
      hint.textContent = inAppName === '카카오톡' ? '카카오톡: 오른쪽 위 ⋯ → 다른 브라우저로 열기'
        : inAppName === '인스타그램' ? '인스타그램: 오른쪽 위 ⋯ → 브라우저에서 열기'
        : '인앱 브라우저 메뉴에서 “브라우저로 열기”를 선택해 주세요.';
    }
    banner.classList.remove('hidden');
  }
  function refreshUi(){
    renderInAppBanner();
    const b = btn();
    if(isStandalone()){
      if(b){ b.disabled = false; b.textContent = '설치 방법 보기'; }
      setStatus('앱으로 실행 중입니다. 앱을 지운 뒤 다시 설치하려면 버튼을 눌러 설치 방법을 확인해 주세요.');
      renderInstallHelp();
      return;
    }
    if(deferredPrompt){
      if(b){ b.disabled = false; b.textContent = '앱 설치하기'; }
      setStatus('이 기기에서 앱 설치를 지원합니다. 버튼을 눌러 설치할 수 있습니다.');
    } else {
      if(b){ b.disabled = false; b.textContent = '설치 방법 보기'; }
      setStatus('자동 설치 창은 브라우저 정책상 한 번만 뜹니다. 버튼을 누르면 이 기기에 맞는 설치 방법을 안내합니다.');
      // 수동 안내가 유일한 길인 환경에서는 처음부터 펼쳐 둔다.
      const h = help(); if(h) h.hidden = false;
    }
    renderInstallHelp();
  }
  window.promptPwaInstall = async function(){
    if(isStandalone()){ const h = help(); if(h) h.hidden = false; renderInstallHelp(); setStatus('앱으로 실행 중입니다. 삭제 후 재설치 방법은 아래 안내를 확인해 주세요.'); return; }
    if(!deferredPrompt){
      const h = help(); if(h) h.hidden = false;
      renderInstallHelp();
      setStatus('이 브라우저에서는 수동 설치가 필요합니다. 안내를 확인해 주세요.');
      return;
    }
    deferredPrompt.prompt();
    try{
      const choice = await deferredPrompt.userChoice;
      if(choice && choice.outcome === 'accepted') setStatus('설치를 수락했습니다. 잠시 후 홈 화면에서 확인할 수 있습니다.');
      else {
        // 거절해도 갈 길은 남긴다: 수동 설치 안내를 바로 펼친다.
        setStatus('이번에는 설치 안내를 닫았습니다. 브라우저 메뉴에서 직접 설치할 수 있습니다. 아래 안내를 확인해 주세요.');
        const h = help(); if(h) h.hidden = false;
        renderInstallHelp();
      }
    }catch(e){ setStatus('설치 요청 중 문제가 발생했습니다.'); }
    deferredPrompt = null;
    // 자동 설치 창은 1회성이라 다시 띄울 수 없다. 버튼을 죽이지 않고
    // '설치 방법 보기'로 바꿔 수동 설치 안내로 이어지게 한다 (v152).
    const b = btn(); if(b){ b.disabled = false; b.textContent = '설치 방법 보기'; }
  };
  window.togglePwaInstallHelp = function(){
    const h = help(); if(!h) return;
    h.hidden = !h.hidden;
    if(!h.hidden) renderInstallHelp();
  };
  window.togglePwaInstallHelpAll = function(){
    showAllHelp = !showAllHelp;
    const h = help(); if(h) h.hidden = false;
    renderInstallHelp();
  };
  window.copyPwaInstallLink = async function(){
    const url = (typeof location !== 'undefined' && location.href) || '';
    try{
      if(navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(url);
      else throw new Error('clipboard unavailable');
      setStatus('주소를 복사했습니다. Safari나 Chrome에 붙여 넣어 열어 주세요.');
    }catch(e){
      setStatus('자동 복사가 막혔습니다. 주소창의 주소를 길게 눌러 복사한 뒤 Safari나 Chrome에 붙여 넣어 주세요.');
    }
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
  // 브라우저가 프롬프트를 다시 주면 버튼이 다시 살아난다. 페이지가 다시
  // 보일 때도 상태를 다시 확인한다 (프롬프트를 강제로 다시 띄우는 API는 없다).
  window.addEventListener('pageshow', refreshUi);
  if(typeof document !== 'undefined' && document.addEventListener){
    document.addEventListener('visibilitychange', function(){
      if(!document.hidden) refreshUi();
    });
  }
  // 테스트·재사용용 환경 감지 노출 (화면 동작은 바꾸지 않는다).
  window.pwaInstallDetect = detectInstallEnv;
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ refreshUi(); bindHelpButtons(); });
  else { refreshUi(); bindHelpButtons(); }
  function bindHelpButtons(){
    const allBtn = document.getElementById('pwaInstallHelpAllBtn');
    if(allBtn && !allBtn.dataset.bound){ allBtn.dataset.bound = '1'; allBtn.addEventListener('click', window.togglePwaInstallHelpAll); }
    const copyBtn = document.getElementById('pwaCopyLinkBtn');
    if(copyBtn && !copyBtn.dataset.bound){ copyBtn.dataset.bound = '1'; copyBtn.addEventListener('click', window.copyPwaInstallLink); }
  }
})();
