/* guide.js — 말씀의 길 안내: 한 화면(소개·여정 여섯 단계·성경통독 40주간·자주 묻는 것).
 * 화면 정리 C에서 상세 페이지와 캡처 자리 표시를 없앴다. */
'use strict';
(function(){
  const steps = [
    {number:'01',title:'순례 만들기',summary:'읽을 범위와 기간을 정해 오늘의 분량을 만듭니다.',detail:'범위는 고른 책으로 고정됩니다. 말씀의 길은 전체통독, 연대순 통독은 연대순입니다. 기간은 100일·40주간·1년·2년 중에서 고릅니다. 진행 방식과 읽기 순서를 확인합니다. 연대순 통독은 12시대 핵심 본문만 포함합니다. 말씀의 길과 연대순 통독은 각각 계획 1개씩 보관할 수 있고, 실제 진행은 한 번에 하나만 합니다.',destination:'plan',destinationLabel:'순례 만들기'},
    {number:'02',title:'말씀의 길 걷기',summary:'오늘의 분량을 본문에서 읽고 읽은 구절을 표시합니다.',detail:'계획 카드에서 오늘 분량과 진행을 확인하고, 계획 보기를 누르면 밀린 분량 읽기·남은 기간에 다시 배분·건너뛰기를 고를 수 있습니다. 밀리면 자동 재배분을 켜 두면 남은 분량을 남은 기간에 나눠 담습니다. 화면 하단 중앙에 떠 있는 이전·이 장 완료·다음 장 버튼으로 장을 옮깁니다. 이 장 완료를 누르면 다음 장으로 바로 넘어갑니다.',destination:'read',destinationLabel:'말씀의 길 걷기'},
    {number:'03',title:'오늘의 말씀',summary:'매일미사 본문과 날짜별 말씀을 확인합니다.',detail:'홈 화면 아래쪽의 「오늘의 말씀 보기」 버튼으로 오늘의 말씀을 엽니다. 날짜는 기기 날짜 기준입니다. 본문은 온라인에서 불러옵니다.',destination:'missa',destinationLabel:'오늘의 말씀 열기'},
    {number:'04',title:'순례 지도',summary:'프로그램별 지금 위치와 이번 주 요약, 진행 중인 계획을 확인합니다.',detail:'말씀의 길은 범위별 카드에서 진행 막대와 n/m권·다음 책을 확인합니다. 연대순 통독은 12시대 카드에서 시대별 진도를 확인합니다. 전체 누적 기록은 환경 설정에서 확인합니다.',destination:'stats',destinationLabel:'순례 지도 보기'},
    {number:'05',title:'순례 묵상 노트',summary:'모든 순례일기와 묵상노트, 구절 묵상을 한곳에서 돌아봅니다.',detail:'순례 묵상 노트에서는 전체·말씀의 길·연대순 통독·성경통독 40주간으로 나누어 보관 기록을 봅니다. 이곳에서는 새 기록을 작성하지 않으며, 각 프로그램 안에서는 그 프로그램의 현재 여정 기록만 볼 수 있습니다.',destination:'notes',destinationLabel:'순례 묵상 노트 열기'},
    {number:'06',title:'증표·인증서 앨범',summary:'완료한 범위와 획득한 증표·인증서를 확인합니다.',detail:'프로그램 밖 앨범에서는 전체·말씀의 길·연대순 통독·성경통독 40주간으로 나누어 봅니다. 각 프로그램 안에서는 그 프로그램에서 받은 증표와 인증서만 보여줍니다.',destination:'badges',destinationLabel:'증표·인증서 앨범 보기'}
  ];
  const program40 = {
    title:'성경통독 40주간',
    body:'이름은 원 프로그램명을 따랐지만 실제 여정은 41주입니다. 가톨릭 성경 전체를 41주에 걸쳐 읽는 별도 프로그램입니다. 첫날부터 엿샛날까지 정해진 범위를 읽고, 이렛날에는 그 주 내용의 영상 강의를 앱 안에서 시청합니다. 영상은 90% 이상 시청하면 완료됩니다.',
    detail:'어느 요일에 시작해도 좋고, 하루를 놓치면 다음에 이어서 읽으면 됩니다. 실제 요일은 프로그램 화면에서 선택해 표시할 수 있습니다. 한 주의 첫날부터 이렛날까지 모두 마치면 주간 마스터 증서를 받고 퍼즐 조각 1개가 열립니다. 기존 말씀의 길 걷기 계획과는 별도로 진행되며, 순례 만들기에서 고르는 기간 “40주간”과는 다른 프로그램입니다.',
    destination:'program40',
    destinationLabel:'성경통독 40주간 열기'
  };
  const faqs = [
    {title:'기록 백업과 동기화는 어떻게 하나요?',body:'환경 설정의 ‘6. 백업’에서 JSON 내보내기·가져오기를, ‘7. 동기화’에서 동기화 코드와 계정 동기화를 할 수 있습니다. 백업 파일과 동기화 코드는 공개된 곳에 보관하지 마세요.',destination:'settingsBackup',destinationLabel:'백업·동기화 설정 열기'},
    {title:'글자 크기와 글꼴을 바꾸고 싶습니다',body:'환경 설정의 ‘4. 성경 읽기 · 텍스트’에서 글자 크기, 글꼴, 줄 간격을 조정합니다. 읽기 화면의 글자 바에서도 글자 크기를 조절할 수 있습니다.',destination:'settingsReading',destinationLabel:'읽기 환경 설정 열기'},
    {title:'앱을 홈 화면에 설치하려면 어떻게 하나요?',body:'환경 설정의 ‘2. 앱(App) 설치’ 카드에서 설치합니다. 설치는 여러 번 할 수 있습니다. 자동 설치 창이 뜨지 않아도 브라우저 메뉴에서 언제든 설치할 수 있습니다. 앱을 지운 뒤 다시 설치하려면 먼저 6. 백업에서 백업한 뒤 같은 방법으로 설치해 주세요. 카카오톡 등 앱 안에서 열었다면 Safari나 Chrome으로 열어 주세요.',destination:'settingsAppInstall',destinationLabel:'환경 설정 열기'},
    {title:'인증서는 어떻게 발급받나요?',body:'범위를 모두 읽으면 증표가 남고, 환경 설정의 나의 정보에 입력한 성명으로 인증서를 발급해 인증서함에 보관할 수 있습니다. 발급된 인증서는 다시 발급되지 않습니다.',destination:'badges',destinationLabel:'증표·인증서 앨범 보기'}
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
  function program40Html(){
    return '<h3 class="guide-section-title">'+escapeHtml(program40.title)+'</h3>'+
      '<p>'+escapeHtml(program40.body)+'</p><p class="muted">'+escapeHtml(program40.detail)+'</p>'+
      '<div class="guide-action-row"><button type="button" class="alt btn-compact-sm" data-action="openGuideDestination" data-arg="'+program40.destination+'">'+escapeHtml(program40.destinationLabel)+' →</button></div>';
  }
  function render(){
    const host = $('guideContent');
    if(!host) return;
    host.innerHTML =
      '<div class="guide-page">'+
      '<p class="guide-subtitle">말씀을 읽고, 묵상하고, 삶에 새기는 여정입니다.</p>'+
      '<h3 class="guide-section-title">시작하기</h3>'+
      '<ol class="guide-start">'+
      '<li><b>1. 순례 만들기</b><p>읽을 범위와 기간을 정해 오늘의 분량을 만듭니다.</p></li>'+
      '<li><b>2. 말씀의 길 걷기</b><p>오늘의 분량을 읽고 읽은 장을 표시합니다.</p></li>'+
      '<li><b>3. 순례 일기</b><p>하루의 묵상과 읽다가 떠오른 생각을 기록합니다. 기록은 이 기기에 저장되므로 환경 설정 6. 백업에서 가끔 백업해 두시면 안전합니다.</p></li></ol>'+
      '<div class="guide-action-row"><button type="button" data-action="openGuideDestination" data-arg="plan">순례 만들기부터 시작하기 →</button></div>'+
      '<h3 class="guide-section-title">여정 여섯 단계</h3>'+
      '<ol class="guide-steps">'+steps.map(stepHtml).join('')+'</ol>'+
      program40Html()+
      '<h3 class="guide-section-title">자주 묻는 것</h3>'+
      faqs.map(faqHtml).join('')+
      '</div>';
  }
  function openDestination(key){
    const targets={plan:'plan',read:'read',missa:'missa',notes:'notes',badges:'badges',stats:'stats',program40:'program40',settingsBackup:'settings',settingsReading:'settings',settingsAppInstall:'settings'};
    const target=targets[key];
    if(!target){ if(typeof window.toast==='function') window.toast('연결할 화면을 찾지 못했습니다. 메뉴에서 해당 기능을 선택해 주세요.'); return; }
    if(key==='badges'&&typeof window.openAllAlbum==='function') window.openAllAlbum('badges');
    else if(key==='notes'&&typeof window.view==='function'){
      window.view(target);
      if(typeof window.setNoteFilters==='function') window.setNoteFilters('all','all');
    }
    else if(typeof window.view==='function') window.view(target);
    const anchors={settingsBackup:'settingsBackup',settingsReading:'settingsReading',settingsAppInstall:'settingsAppInstall'};
    if(anchors[key]) window.setTimeout(()=>$(anchors[key])?.scrollIntoView({behavior:scrollBehavior(),block:'start'}),40);
  }
  window.renderGuide = render;
  window.logosGuideSteps = steps;
  window.logosGuideProgram40 = program40;
  window.logosGuideFaqs = faqs;
  window.openGuideDestination = openDestination;
  render();
})();
