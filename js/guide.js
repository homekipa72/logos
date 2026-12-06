/* guide.js — 사용방법 홈, 8개 기능 가이드, 기존 화면 연결 */
'use strict';
(function(){
  const topics = [
    {id:'reading-plan',number:'01',title:'말씀의 길 만들기',summary:'읽을 범위와 기간을 정해 오늘의 분량을 만듭니다.',purpose:'나에게 맞는 범위와 속도로 꾸준히 읽을 수 있도록 계획을 세웁니다.',destination:'plan',destinationLabel:'말씀의 길 만들기',steps:['말씀의 길 만들기 화면에서 계획 이름을 입력합니다.','범위/순서는 전체통독과 연대순 통독, 두 가지 중에서 고릅니다.','주일 제외 오른쪽의 기간 버튼을 눌러 100일·40주간·1년·2년 중에서 고릅니다.','진행 방식과 읽기 순서를 확인합니다.','저장 후 오늘의 분량 미리보기를 살펴봅니다.'],caution:'저장된 계획은 최대 4개까지 관리할 수 있습니다. 연대순 통독은 12시대 핵심 본문만 포함합니다. 전체 73권을 읽으려면 전체통독을 고르세요.'},
    {id:'bible-reading',number:'02',title:'성경 읽기',summary:'책과 장을 찾아 본문을 읽고 읽은 구절을 표시합니다.',purpose:'오늘의 분량을 본문에서 읽고 진행 상황을 Logos에 기록합니다.',destination:'read',destinationLabel:'성경 읽기',steps:['성경 읽기 화면을 엽니다.','성경 책과 장을 선택하거나 오늘의 분량으로 이동합니다.','본문을 읽고, 필요하면 글자 크기와 글꼴을 조절합니다.','읽은 장 또는 구절을 눌러 읽음 상태를 기록합니다.','화면 하단 중앙에 떠 있는 이전·이 장 완료·다음 장 버튼으로 장을 옮깁니다. 스크롤해도 버튼이 계속 보입니다. 이 장 완료를 누르면 다음 장으로 바로 넘어갑니다.'],caution:'장 읽음 표시와 구절별 읽음 표시는 서로 연결되어 진행률에 반영될 수 있습니다. 저장 후 색상과 진행 상태를 확인하세요.'},
    {id:'daily-word',number:'03',title:'오늘의 말씀',summary:'매일미사 본문과 날짜별 말씀을 확인합니다.',purpose:'오늘의 말씀 화면에서 매일미사 본문을 확인하고 날짜를 이동해 읽습니다.',destination:'missa',destinationLabel:'오늘의 말씀 열기',steps:['하단 또는 사이드 메뉴에서 오늘의 말씀을 엽니다.','화면에 표시된 날짜를 확인합니다.','날짜 선택 또는 이전·다음 이동으로 원하는 날을 찾습니다.','온라인에서 불러온 매일미사 본문을 읽습니다.','마음에 남은 내용은 말씀의 길 노트에 기록할 수 있습니다.'],caution:'매일미사 본문은 온라인에서 불러옵니다. 연결이 없으면 본문이 표시되지 않을 수 있으며, 오프라인 저장 대상으로 제공되지는 않습니다.'},
    {id:'meditation',number:'04',title:'말씀의 길 노트',summary:'오늘의 생각과 성경 구절 묵상을 기록하고 다시 봅니다.',purpose:'읽은 말씀을 되새기고 개인적인 묵상 기록을 날짜별로 보관합니다.',destination:'notes',destinationLabel:'말씀의 길 노트 열기',steps:['말씀의 길 노트를 엽니다.','오늘의 묵상 날짜와 기록 종류를 확인합니다.','마음에 남은 말씀이나 구절을 연결하고 묵상 내용을 작성합니다.','저장 버튼을 눌러 기록합니다.','검색과 정렬·필터로 이전 묵상을 찾아 다시 읽습니다.'],caution:'묵상 기록은 기본적으로 현재 브라우저에 저장됩니다. 다른 기기로 옮기려면 설정의 백업·동기화 기능을 확인하세요.'},
    {id:'badges',number:'05',title:'말씀의 길 인증',summary:'완료한 통독 범위와 획득한 증표를 확인합니다.',purpose:'읽기 여정에서 쌓인 기록을 살펴보고 다음 목표를 정합니다.',destination:'badges',destinationLabel:'말씀의 길 인증 보기',steps:['말씀의 길 인증 메뉴를 엽니다.','나의 증표함과 나의 인증서함에서 범위별 증표와 인증서를 살펴봅니다.','증표를 선택해 완료 기준과 기록된 정보를 확인합니다.','아직 완료하지 못한 범위가 있다면 성경 읽기로 이동해 읽음을 표시합니다.'],caution:'인증은 앱에 저장된 읽음 상태를 기준으로 계산됩니다. 빠진 기록이 있다면 읽기 화면에서 해당 범위를 확인하세요.'},
    {id:'statistics',number:'06',title:'나의 순례 지도',summary:'순례 지도에서 지금 위치와 계획별 진도, 전체 누적 통계를 확인합니다.',purpose:'현재 진행 상황과 읽기 기록을 한눈에 살펴봅니다.',destination:'stats',destinationLabel:'순례 지도 보기',steps:['순례 지도 메뉴를 엽니다.','전체통독 계획이면 범위별 카드에서 진행 막대와 n/m권·다음 책을 확인합니다.','연대순 통독 계획이면 12시대 카드에서 시대별 진도를 확인합니다.','책 점을 눌러 책별 진도를 보고 이어서 읽기로 이동합니다.','이번 주 통독 요약과 날짜별 기록을 살펴봅니다.'],caution:'표시되는 통계는 현재 저장된 읽기 기록을 기준으로 합니다. 기록이 여러 기기에 있다면 먼저 계정 동기화 또는 백업 복원을 확인하세요.'},
    {id:'backup-sync',number:'07',title:'기록 백업과 동기화',summary:'JSON 백업, 동기화 코드, 선택적 계정 동기화로 기록을 보관합니다.',purpose:'기기 변경이나 데이터 손실에 대비해 기록을 백업하고 옮깁니다.',destination:'settingsBackup',destinationLabel:'백업·동기화 설정 열기',steps:['환경 설정 화면의 ‘데이터 백업 · 기기 간 동기화’ 영역을 엽니다.','완전한 백업이 필요하면 JSON 내보내기를 눌러 파일을 안전한 곳에 보관합니다.','다른 브라우저나 기기로 옮길 때는 JSON 가져오기 또는 동기화 코드를 사용합니다.','가져오기 전에 확인창 내용을 읽고 현재 데이터 백업을 보관합니다.','계정을 연결했다면 통독 진도와 묵상 기록의 동기화 상태를 확인합니다.'],caution:'백업에는 통독 진도와 개인 묵상이 포함될 수 있습니다. 파일이나 동기화 코드를 공개 링크·공용 기기에 보관하지 마세요. 가져오기 전에는 현재 데이터가 자동 보관되는지 확인하세요.'},
    {id:'app-settings',number:'08',title:'앱 설치와 환경 설정',summary:'글꼴, 글자 크기, 줄 간격 등 읽기 환경을 조정합니다.',purpose:'편안하게 읽을 수 있도록 Logos의 화면을 나에게 맞춥니다.',destination:'settingsReading',destinationLabel:'읽기 환경 설정 열기',steps:['환경 설정을 엽니다.','성경 읽기·텍스트에서 글자 크기, 글꼴, 줄 간격을 선택합니다.','각주 번호 숨기기 등 필요한 표시 옵션을 조정합니다.','성경 읽기 화면으로 돌아가 변경된 모습을 확인합니다.','브라우저가 지원하면 브라우저 메뉴에서 홈 화면에 추가해 앱처럼 실행합니다.'],caution:'홈 화면 설치 메뉴는 브라우저와 기기에 따라 이름이나 제공 여부가 다를 수 있습니다. 읽기 화면의 글자 바에서도 글자 크기를 조절할 수 있습니다.'}
  ];
  let activeTopic = null;
  function scrollBehavior(){
    try{ return window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'; }
    catch(e){ return 'auto'; }
  }
  function focusElement(el){ if(el&&typeof el.focus==='function'){ try{ el.focus({preventScroll:true}); }catch(e){ el.focus(); } } }
  function focusHeading(){ const host=document.getElementById('guideContent'); if(host&&host.querySelector) focusElement(host.querySelector('.guide-heading')); }
  const $ = (id) => document.getElementById(id);
  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (ch) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  function topicLink(topic){
    return '<button type="button" class="guide-topic-card" data-action="openGuideTopic" data-arg="'+topic.id+'"><span class="guide-topic-number">'+topic.number+'</span><span class="guide-topic-arrow" aria-hidden="true">↗</span><b>'+escapeHtml(topic.title)+'</b><span class="guide-topic-summary">'+escapeHtml(topic.summary)+'</span></button>';
  }
  function renderHome(){
    return '<div class="guide-page"><div class="guide-hero"><div class="guide-hero-copy"><p class="guide-kicker">LOGOS GUIDE</p><h2 class="guide-heading" tabindex="-1">Logos 사용 안내</h2><p class="guide-subtitle">말씀을 읽고, 묵상하고, 삶에 새기는 여정</p><p>처음 시작하는 분도 필요한 기능을 따라가며 쉽게 익힐 수 있습니다.</p></div><div class="guide-hero-art" role="img" aria-label="실제 Logos 화면 캡처가 아닌 사용방법 안내 장식"><div class="guide-book-mark" aria-hidden="true"><span>LOGOS</span><i>VERBUM VITAE</i></div><small>화면 장식 · 실제 앱 캡처 아님</small></div></div><section class="guide-start card"><p class="guide-kicker">START HERE</p><h2>Logos를 처음 사용하시나요?</h2><p class="muted">아래 순서대로 따라 하면 쉽게 시작할 수 있습니다.</p><ol class="guide-start-steps"><li><span>01</span>말씀의 길 만들기</li><li><span>02</span>오늘의 성경 읽기</li><li><span>03</span>읽은 구절 표시하기</li><li><span>04</span>말씀의 길 노트 작성하기</li><li><span>05</span>말씀의 길 인증과 통계 확인하기</li></ol><div class="guide-action-row"><button type="button" data-action="openGuideDestination" data-arg="plan">처음부터 시작하기 <span aria-hidden="true">→</span></button><button type="button" class="alt" data-action="scrollGuideTopics">기능별 사용방법 보기</button><button type="button" class="alt" data-action="reopenGuideWelcome">처음 안내 다시 보기</button></div></section><section id="guideTopics" class="guide-topics"><p class="guide-kicker">EXPLORE LOGOS</p><h2 id="guideTopicsHeading" tabindex="-1">기능별 사용방법</h2><p class="muted">필요한 내용을 골라 확인할 수 있습니다.</p><div class="guide-topic-grid">'+topics.map(topicLink).join('')+'</div></section></div>';
  }
  function renderDetail(topic){
    const index = topics.findIndex((item) => item.id === topic.id);
    const previous = topics[index-1], next = topics[index+1];
    return '<article class="guide-page guide-detail"><button type="button" class="alt guide-back" data-action="openGuideHome">← 사용방법 전체 보기</button><p class="guide-kicker">'+topic.number+' / 08 · LOGOS GUIDE</p><h2 class="guide-heading" tabindex="-1">'+escapeHtml(topic.title)+'</h2><p class="guide-detail-purpose">'+escapeHtml(topic.purpose)+'</p><div class="guide-capture-placeholder" role="img" aria-label="실제 Logos 화면 캡처가 아직 등록되지 않았습니다."><span class="guide-capture-icon" aria-hidden="true">LOGOS</span><b>화면 캡처 준비 중</b><small>실제 Logos 화면을 검수한 뒤 추가합니다.</small></div><h3>이렇게 이용해 보세요</h3><ol class="guide-detail-steps">'+topic.steps.map((step,index)=>'<li><span>'+String(index+1).padStart(2,'0')+'</span><p>'+escapeHtml(step)+'</p></li>').join('')+'</ol>'+(topic.caution?'<aside class="guide-caution"><b>참고해 주세요</b><p>'+escapeHtml(topic.caution)+'</p></aside>':'')+'<button type="button" class="guide-destination" data-action="openGuideDestination" data-arg="'+topic.destination+'">'+escapeHtml(topic.destinationLabel)+' <span aria-hidden="true">→</span></button><nav class="guide-topic-pager" aria-label="다른 가이드">'+(previous?'<button type="button" class="alt" data-action="openGuideTopic" data-arg="'+previous.id+'">← '+escapeHtml(previous.title)+'</button>':'<span>첫 번째 안내</span>')+(next?'<button type="button" class="alt" data-action="openGuideTopic" data-arg="'+next.id+'">'+escapeHtml(next.title)+' →</button>':'<span>마지막 안내</span>')+'</nav></article>';
  }
  function render(){
    const host = $('guideContent');
    if(!host) return;
    const topic = topics.find((item)=>item.id===activeTopic);
    host.innerHTML = topic ? renderDetail(topic) : renderHome();
    document.querySelectorAll('[data-v="guide"]').forEach((button)=>{
      if(!button.classList.contains('active')) return;
      if(topic) button.setAttribute('aria-label','사용방법: '+topic.title);
      else button.removeAttribute('aria-label');
    });
  }
  function showTopic(id){
    if(!topics.some((topic)=>topic.id===id)) return;
    activeTopic=id;
    if(typeof window.view==='function') window.view('guide');
    else render();
    focusHeading();
  }
  function showHome(){ activeTopic=null; if(typeof window.view==='function') window.view('guide'); else render(); focusHeading(); }
  function openDestination(key){
    const targets={plan:'plan',read:'read',missa:'missa',notes:'notes',badges:'badges',stats:'stats',settingsBackup:'settings',settingsReading:'settings'};
    const target=targets[key];
    if(!target){ if(typeof window.toast==='function') window.toast('연결할 화면을 찾지 못했습니다. 메뉴에서 해당 기능을 선택해 주세요.'); return; }
    activeTopic=null;
    if(typeof window.view==='function') window.view(target);
    const anchors={settingsBackup:'settingsBackup',settingsReading:'settingsReading'};
    if(anchors[key]) window.setTimeout(()=>$(anchors[key])?.scrollIntoView({behavior:scrollBehavior(),block:'start'}),40);
  }
  window.renderGuide = render;
  window.logosGuideTopics = topics;
  window.openGuideTopic = showTopic;
  window.openGuideHome = showHome;
  window.openGuideDestination = openDestination;
  window.scrollGuideTopics = function(){ $('guideTopics')?.scrollIntoView({behavior:scrollBehavior(),block:'start'}); focusElement($('guideTopicsHeading')); };
  window.reopenGuideWelcome = function(){
    if(typeof window.openOnboardModal==='function') window.openOnboardModal();
    else { const modal=$('onboardModal'); if(modal) modal.classList.remove('hidden'); }
  };
  render();
})();
