/* guide.js — 말씀의 길 안내: 한 화면(소개·여정 5단계·자주 묻는 것).
 * 화면 정리 C에서 상세 페이지와 캡처 자리 표시를 없앴다. */
'use strict';
(function(){
  const steps = [
    {number:'01',title:'순례 만들기',summary:'읽을 범위와 기간을 정해 오늘의 분량을 만듭니다.',detail:'범위는 전체통독과 연대순 통독, 두 가지 중에서 고릅니다. 기간은 100일·40주간·1년·2년 중에서 고릅니다. 진행 방식과 읽기 순서를 확인합니다. 연대순 통독은 12시대 핵심 본문만 포함합니다. 저장된 계획은 1개만 관리할 수 있습니다.',destination:'plan',destinationLabel:'순례 만들기'},
    {number:'02',title:'말씀의 길 걷기',summary:'오늘의 분량을 본문에서 읽고 읽은 구절을 표시합니다.',detail:'화면 하단 중앙에 떠 있는 이전·이 장 완료·다음 장 버튼으로 장을 옮깁니다. 이 장 완료를 누르면 다음 장으로 바로 넘어갑니다.',destination:'read',destinationLabel:'말씀의 길 걷기'},
    {number:'03',title:'오늘의 말씀',summary:'매일미사 본문과 날짜별 말씀을 확인합니다.',detail:'홈 화면 아래쪽의 「오늘의 말씀 보기」 버튼으로 오늘의 말씀을 엽니다. 날짜는 기기 날짜 기준입니다. 본문은 온라인에서 불러옵니다.',destination:'missa',destinationLabel:'오늘의 말씀 열기'},
    {number:'04',title:'나의 순례 지도',summary:'지금 위치와 계획별 진도, 전체 누적 통계를 확인합니다.',detail:'전체통독이면 범위별 카드에서 진행 막대와 n/m권·다음 책을 확인합니다. 연대순 통독이면 12시대 카드에서 시대별 진도를 확인합니다.',destination:'stats',destinationLabel:'순례 지도 보기'},
    {number:'05',title:'말씀의 길 인증',summary:'완료한 범위와 획득한 증표·인증서를 확인합니다.',detail:'나의 증표함과 나의 인증서함에서 범위별 증표와 인증서를 살펴봅니다.',destination:'badges',destinationLabel:'말씀의 길 인증 보기'}
  ];
  const faqs = [
    {title:'기록 백업과 동기화는 어떻게 하나요?',body:'환경 설정의 ‘데이터 백업 · 기기 간 동기화’에서 상태 확인, JSON 내보내기·가져오기, 동기화 코드와 계정 동기화를 할 수 있습니다. 백업 파일과 동기화 코드는 공개된 곳에 보관하지 마세요.',destination:'settingsBackup',destinationLabel:'백업·동기화 설정 열기'},
    {title:'글자 크기와 글꼴을 바꾸고 싶습니다',body:'환경 설정의 ‘성경 읽기 · 텍스트’에서 글자 크기, 글꼴, 줄 간격을 조정합니다. 읽기 화면의 글자 바에서도 글자 크기를 조절할 수 있습니다.',destination:'settingsReading',destinationLabel:'읽기 환경 설정 열기'},
    {title:'앱을 홈 화면에 설치하려면 어떻게 하나요?',body:'환경 설정의 ‘앱(App) 설치’ 카드에서 설치합니다. 버튼이 보이지 않으면 브라우저 메뉴에서 홈 화면에 추가해 주세요. 카카오톡 등 앱 안에서 열었다면 Safari나 Chrome으로 열어 주세요.',destination:'settingsReading',destinationLabel:'환경 설정 열기'},
    {title:'인증서는 어떻게 발급받나요?',body:'범위를 모두 읽으면 증표가 남고, 환경 설정의 나의 정보에 입력한 성명으로 인증서를 발급해 인증서함에 보관할 수 있습니다. 발급된 인증서는 다시 발급되지 않습니다.',destination:'badges',destinationLabel:'말씀의 길 인증 보기'}
  ];
  const $ = (id) => document.getElementById(id);
  const escapeHtml = (value) => String(value).replace(/[&<>\"']/g, (ch) => ({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[ch]));
  function scrollBehavior(){
    try{ return window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'; }
    catch(e){ return 'auto'; }
  }
  function stepHtml(step){
    return '<li class="guide-step"><span class="guide-step-number">'+step.number+'</span>'+
      '<div class="guide-step-body"><b>'+escapeHtml(step.title)+'</b>'+
      '<p>'+escapeHtml(step.summary)+'</p><p class="muted">'+escapeHtml(step.detail)+'</p>'+
      '<button type="button" class="alt btn-compact-sm" data-action="openGuideDestination" data-arg="'+step.destination+'">'+escapeHtml(step.destinationLabel)+' →</button></div></li>';
  }
  function faqHtml(faq){
    return '<details class="guide-faq"><summary>'+escapeHtml(faq.title)+'</summary>'+
      '<p class="muted">'+escapeHtml(faq.body)+'</p>'+
      '<button type="button" class="alt btn-compact-sm" data-action="openGuideDestination" data-arg="'+faq.destination+'">'+escapeHtml(faq.destinationLabel)+' →</button></details>';
  }
  function render(){
    const host = $('guideContent');
    if(!host) return;
    host.innerHTML =
      '<div class="guide-page">'+
      '<h2 class="guide-heading" tabindex="-1">말씀의 길 안내</h2>'+
      '<p class="guide-subtitle">말씀을 읽고, 묵상하고, 삶에 새기는 여정입니다.</p>'+
      '<div class="guide-action-row"><button type="button" data-action="openGuideDestination" data-arg="plan">순례 만들기부터 시작하기 →</button></div>'+
      '<h3 class="guide-section-title">여정 다섯 단계</h3>'+
      '<ol class="guide-steps">'+steps.map(stepHtml).join('')+'</ol>'+
      '<h3 class="guide-section-title">자주 묻는 것</h3>'+
      faqs.map(faqHtml).join('')+
      '</div>';
  }
  function openDestination(key){
    const targets={plan:'plan',read:'read',missa:'missa',notes:'notes',badges:'badges',stats:'stats',settingsBackup:'settings',settingsReading:'settings'};
    const target=targets[key];
    if(!target){ if(typeof window.toast==='function') window.toast('연결할 화면을 찾지 못했습니다. 메뉴에서 해당 기능을 선택해 주세요.'); return; }
    if(typeof window.view==='function') window.view(target);
    const anchors={settingsBackup:'settingsBackup',settingsReading:'settingsReading'};
    if(anchors[key]) window.setTimeout(()=>$(anchors[key])?.scrollIntoView({behavior:scrollBehavior(),block:'start'}),40);
  }
  window.renderGuide = render;
  window.logosGuideSteps = steps;
  window.logosGuideFaqs = faqs;
  window.openGuideDestination = openDestination;
  render();
})();
