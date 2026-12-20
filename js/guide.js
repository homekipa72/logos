/* guide.js — Logos Library 안내 (v203).
 * 처음 온 사람은 단계별 따라 하기로 시작하고, 이미 시작한 사람은
 * 궁금할 때 찾기에서 필요한 답만 골라 본다. */
'use strict';
(function(){
  const steps = [
    {
      number:'01', title:'로그인 없이 시작할 수 있습니다',
      summary:'먼저 책을 골라 읽어 보세요. 동기화와 백업은 필요할 때 연결할 수 있습니다.',
      detail:'기록은 이 기기에 먼저 저장됩니다. 다른 기기와 이어서 보려면 상단 동기화에서 계정을 연결하고, 환경 설정의 백업에서 파일로도 보관할 수 있습니다.',
      destination:'home', destinationLabel:'서재에서 책 고르기'
    },
    {
      number:'02', title:'나에게 맞는 책을 고르세요',
      summary:'세 가지 통독 중 지금의 생활과 마음에 맞는 하나를 고릅니다.',
      detail:'범위는 고른 책으로 고정됩니다. 말씀의 길은 성경 73권을 처음부터 끝까지 읽고, 연대순 통독은 사건의 시간 순서대로 구원의 역사를 따라 읽으며 12시대 핵심 본문만 포함합니다. 성경통독 40주간은 매일 읽고 이렛날 영상 강의로 한 주를 마무리합니다.',
      destination:'home', destinationLabel:'서재에서 책 고르기',
      bodyHtml:'<div class="guide-card-grid">'+
        '<div class="guide-mini-card"><b>말씀의 길</b><p>73권을 처음부터 끝까지</p></div>'+
        '<div class="guide-mini-card"><b>연대순 통독</b><p>사건의 시간 순서대로</p></div>'+
        '<div class="guide-mini-card guide-mini-wide"><b>성경통독 40주간</b><p>매일 읽고 이렛날 영상 강의와 주간 퍼즐</p></div></div>'
    },
    {
      number:'03', title:'기간과 하루 분량을 정하세요',
      summary:'말씀의 길과 연대순 통독은 내 생활에 맞게 속도를 정할 수 있습니다.',
      detail:'책 고르기 → 시작하기 → 시작일 정하기 → 자세히 설정 열기 → 방식 고르기 → 미리보기 확인 → 계획 저장 순서로 정합니다. 성경통독 40주간은 이름과 달리 실제 41주 일정으로 진행합니다.',
      destination:'plan', destinationLabel:'순례 만들기에서 정해 보기',
      bodyHtml:'<div class="guide-card-grid guide-method-grid">'+
        '<div class="guide-mini-card"><b>기간으로 정하기</b><p>100일 · 40주간 · 1년 · 2년 또는 직접 입력하면 하루 분량이 자동으로 나뉩니다.</p></div>'+
        '<div class="guide-mini-card"><b>하루 분량으로 정하기</b><p>하루에 읽을 장 수를 정하면 끝나는 날짜가 자동으로 계산됩니다.</p></div>'+
        '<div class="guide-mini-card"><b>종료일로 정하기</b><p>마치고 싶은 날짜를 정하면 하루 분량이 자동으로 나뉩니다.</p></div></div>'+
        '<p class="guide-note">주일 제외, 목표일 고정·여유 모드, 밀린 분량과 오늘 분량의 읽기 순서도 정할 수 있습니다. 저장 전 미리보기에서 하루 평균 분량과 예상 종료일을 확인하세요.</p>'
    },
    {
      number:'04', title:'오늘 분량을 읽으세요',
      summary:'진행 책의 이어 읽기를 누르면 오늘 분량으로 바로 갑니다.',
      detail:'말씀의 길과 연대순 통독은 주차 목록·순례 계획(연대순 통독은 통독 계획)·순례 지도로 여정을 확인합니다. 순례 계획이나 통독 계획을 펼치면 요약과 상세가 한 화면에 함께 보이고 본문은 잠시 숨겨지며, 같은 메뉴를 다시 누르면 본문으로 돌아옵니다. 프로그램 중단과 진행 기록 삭제도 펼쳐진 계획 아래쪽에 있습니다. 화면 가장 아래 막대에서 장을 옮기고 완료를 표시하며, 이 장 완료를 누르면 다음 장으로 바로 넘어갑니다. 본문을 스크롤하는 동안 막대는 잠시 숨겨집니다.',
      destination:'readCurrent', destinationLabel:'오늘 분량 읽기'
    },
    {
      number:'05', title:'짧게라도 묵상을 남기세요',
      summary:'마음에 남은 구절과 하루의 생각을 기록으로 남깁니다.',
      detail:'본문에서 구절을 선택해 구절 묵상을 남기고, 묵상 노트는 주차 목록에서 날마다 묵상 쓰기을 눌러 씁니다. 묵상 노트는 모든 기록을 보관해 돌아보는 곳이며, 그곳에서는 새 기록을 작성하지 않습니다.',
      destination:'notes', destinationLabel:'묵상 노트 열기'
    },
    {
      number:'06', title:'여정을 돌아보세요',
      summary:'순례 지도, 기록, 증표와 인증서를 한곳에서 확인합니다.',
      detail:'순례 지도에서는 말씀의 길 범위별 카드에서 진행 막대와 n/m권·다음 책을 확인하고, 연대순 통독은 12시대 카드에서 시대별 진도를 확인합니다. 묵상 노트와 증표·인증서 앨범에서는 전체, 말씀의 길, 연대순 통독, 성경통독 40주간으로 나누어 볼 수 있습니다. 오늘의 말씀에서는 매일미사 독서와 복음을 날짜별로 읽습니다. 날짜는 기기 날짜 기준입니다.',
      destination:'badges', destinationLabel:'증표·인증서 앨범 보기'
    }
  ];
  const program40 = {
    title:'성경통독 40주간',
    body:'이름은 원 프로그램명을 따랐지만 실제 여정은 41주입니다. 가톨릭 성경 전체를 41주에 걸쳐 읽는 별도 프로그램입니다. 첫날부터 엿샛날까지 정해진 범위를 읽고, 이렛날에는 그 주 내용의 영상 강의를 앱 안에서 시청합니다. 영상은 90% 이상 시청하면 완료됩니다.',
    detail:'어느 요일에 시작해도 좋고, 하루를 놓치면 다음에 이어서 읽으면 됩니다. 실제 요일은 프로그램 화면에서 선택해 표시할 수 있습니다. 한 주의 첫날부터 이렛날까지 모두 마치면 주간 마스터 증서를 받고 퍼즐 조각 1개가 열립니다. 말씀의 길과 연대순 통독은 각각 계획 1개씩 보관할 수 있고 실제 진행은 한 번에 하나만 하며, 순례 만들기에서 고르는 기간 “40주간”과는 다른 프로그램입니다.',
    destination:'program40',
    destinationLabel:'성경통독 40주간 열기'
  };
  const categories = [
    {id:'all',label:'전체'},
    {id:'program',label:'시작·프로그램'},
    {id:'pace',label:'기간·분량'},
    {id:'reading',label:'읽기·기록'},
    {id:'certificate',label:'증표·인증서'},
    {id:'settings',label:'백업·설정'}
  ];
  const faqs = [
    {category:'program',title:'다른 프로그램으로 바꿀 수 있나요?',body:'현재 여정을 중단하면 위치와 기록을 보존한 채 다른 책을 시작할 수 있습니다. 실제 진행은 한 번에 하나만 하며, 말씀의 길과 연대순 통독은 각각 계획 1개씩 보관할 수 있습니다.',destination:'home',destinationLabel:'서재로 가기'},
    {category:'program',title:'중단과 삭제는 무엇이 다른가요?',body:'중단하면 같은 자리에서 이어서 시작할 수 있습니다. 삭제하면 현재 여정만 지워지고 묵상 노트, 증표·인증서, 읽음 표시는 남습니다.',destination:'home',destinationLabel:'서재에서 확인하기'},
    {category:'program',title:'성경통독 40주간은 어떻게 진행하나요?',body:'실제로는 41주입니다. 첫날부터 엿샛날까지 읽고 이렛날 영상 강의를 시청합니다. 영상은 90% 이상 시청하면 완료되고, 한 주를 모두 마치면 주간 마스터 증서와 퍼즐 조각을 받습니다.',destination:'program40',destinationLabel:'성경통독 40주간 열기'},
    {category:'pace',title:'기간과 하루 분량은 어떻게 정하나요?',body:'말씀의 길이나 연대순 통독을 시작할 때 시작일을 정하고 자세히 설정을 여세요. 기간, 하루 분량, 종료일 중 한 가지 방식으로 정할 수 있으며 나머지 값은 자동으로 계산됩니다. 주일 제외와 읽기 순서도 함께 정할 수 있습니다.',destination:'plan',destinationLabel:'순례 만들기 열기'},
    {category:'pace',title:'기간·분량을 바꾸고 싶어요',body:'순례 계획(연대순 통독은 통독 계획)에서 계획 수정을 열어 기간과 하루 분량 설정을 다시 바꿀 수 있습니다. 밀린 분량이 있으면 밀린 분량 읽기, 남은 기간에 다시 배분, 건너뛰기 중 하나를 고를 수도 있습니다.',destination:'plan',destinationLabel:'계획 수정 열기'},
    {category:'pace',title:'밀린 분량은 어떻게 하나요?',body:'순례 계획(연대순 통독은 통독 계획)에서 밀린 분량을 먼저 읽거나, 남은 분량을 남은 기간에 다시 나누거나, 건너뛸 수 있습니다. 자동 재배분을 켜 두면 남은 분량을 남은 기간에 나누어 담습니다.',destination:'readCurrent',destinationLabel:'순례 계획 열기'},
    {category:'reading',title:'순례 계획·통독 계획에서 본문이 왜 안 보이나요?',body:'계획만 집중해서 볼 수 있도록 성경 본문 선택과 본문을 잠시 숨깁니다. 같은 메뉴를 다시 누르거나 계획에서 분량을 고르면 본문으로 돌아옵니다.',destination:'readCurrent',destinationLabel:'읽기 화면 열기'},
    {category:'reading',title:'기록은 어디에서 보나요?',body:'묵상 노트에서 전체, 말씀의 길, 연대순 통독, 성경통독 40주간으로 나누어 봅니다. 프로그램 안에서는 해당 프로그램의 현재 여정 기록만 보입니다.',destination:'notes',destinationLabel:'묵상 노트 열기'},
    {category:'reading',title:'오늘의 말씀은 어디에서 읽나요?',body:'진행 중 화면 아래쪽의 오늘의 말씀 책을 누르면 매일미사 독서와 복음을 바로 엽니다. 날짜는 기기 날짜 기준입니다.',destination:'missa',destinationLabel:'오늘의 말씀 열기'},
    {category:'certificate',title:'증표와 인증서는 어디에서 보나요?',body:'증표·인증서 앨범에서 전체 또는 프로그램별로 봅니다. 나의 증표함과 나의 인증서함은 앨범 안에서 바꿀 수 있습니다.',destination:'badges',destinationLabel:'증표·인증서 앨범 보기'},
    {category:'certificate',title:'인증서는 어떻게 발급받나요?',body:'범위를 모두 읽으면 증표가 남고, 환경 설정의 나의 정보에 입력한 성명으로 인증서를 발급해 인증서함에 보관할 수 있습니다. 발급된 인증서는 다시 발급되지 않습니다.',destination:'badges',destinationLabel:'증표·인증서 앨범 보기'},
    {category:'settings',title:'기록 백업과 동기화는 어떻게 하나요?',body:'환경 설정의 ‘6. 백업’에서 JSON 내보내기·가져오기를, ‘7. 동기화’에서 동기화 코드와 계정 동기화를 할 수 있습니다. 백업 파일과 동기화 코드는 공개된 곳에 보관하지 마세요.',destination:'settingsBackup',destinationLabel:'백업·동기화 설정 열기'},
    {category:'settings',title:'글자 크기와 글꼴을 바꾸고 싶습니다',body:'환경 설정의 ‘4. 성경 읽기 · 텍스트’에서 글자 크기, 글꼴, 줄 간격을 조정합니다. 읽기 화면의 글자 바에서도 글자 크기를 조절할 수 있습니다. 보통은 22px이며 최대 40px까지 키울 수 있습니다.',destination:'settingsReading',destinationLabel:'읽기 환경 설정 열기'},
    {category:'settings',title:'앱을 홈 화면에 설치하려면 어떻게 하나요?',body:'환경 설정의 ‘2. 앱(App) 설치’ 카드에서 설치합니다. 자동 설치 창이 뜨지 않아도 브라우저 메뉴에서 설치할 수 있습니다. 카카오톡 등 앱 안에서 열었다면 Safari나 Chrome으로 열어 주세요.',destination:'settingsAppInstall',destinationLabel:'환경 설정 열기'}
  ];
  const $ = (id) => document.getElementById(id);
  const escapeHtml = (value) => String(value).replace(/[&<>\"']/g, (ch) => ({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[ch]));
  let mode = null;
  let stepIndex = 0;
  let helpCategory = 'all';
  let guideTouched = false;

  function scrollBehavior(){
    try{ return window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'; }
    catch(e){ return 'auto'; }
  }
  function programStates(){
    try{
      if(typeof readingProgramStates==='function') return readingProgramStates() || [];
    }catch(e){}
    try{
      if(window.readingProgramStates) return window.readingProgramStates() || [];
    }catch(e){}
    return [];
  }
  function stateSummary(){
    const states = programStates();
    const active = states.find((p)=>p && p.progress && p.progress.state==='in_progress');
    const paused = states.find((p)=>p && p.progress && p.progress.state==='paused');
    const completed = states.find((p)=>p && p.progress && p.progress.state==='completed');
    return {states,active,paused,completed};
  }
  function defaultMode(){
    const s = stateSummary();
    if(s.active || s.completed) return 'help';
    return 'start';
  }
  function defaultStep(){
    const s = stateSummary();
    if(s.active) return 3;
    if(s.paused) return 1;
    return 0;
  }
  function stepDestination(step){
    const s = stateSummary();
    if(step.destination==='plan' && !s.active && !s.paused) return {destination:'home',label:'서재에서 책 고르기'};
    if(step.destination==='readCurrent' && !s.active) return {destination:'home',label:'서재에서 이어 읽기'};
    return {destination:step.destination,label:step.destinationLabel};
  }
  function startHtml(){
    const step = steps[stepIndex];
    const dest = stepDestination(step);
    const dots = steps.map((item,index)=>
      '<button type="button" class="guide-progress-dot'+(index<=stepIndex?' on':'')+'" data-action="setGuideStep" data-arg="'+index+'" aria-label="'+(index+1)+'단계 '+escapeHtml(item.title)+'"></button>'
    ).join('');
    return '<div class="guide-progress" aria-label="처음 시작하기 진행">'+dots+'</div>'+
      '<p class="guide-step-count">'+(stepIndex+1)+'/'+steps.length+'단계</p>'+
      '<h3 class="guide-current-title">'+escapeHtml(step.title)+'</h3>'+
      '<p class="guide-current-summary">'+escapeHtml(step.summary)+'</p>'+
      (step.bodyHtml || '')+
      '<p class="guide-current-detail">'+escapeHtml(step.detail)+'</p>'+
      '<div class="guide-action-row"><button type="button" data-action="openGuideDestination" data-arg="'+dest.destination+'">'+escapeHtml(dest.label)+' →</button></div>'+
      '<div class="guide-step-nav">'+
        (stepIndex>0?'<button type="button" class="alt" data-action="setGuideStep" data-arg="'+(stepIndex-1)+'">이전</button>':'<span></span>')+
        '<button type="button" class="alt" data-action="setGuideStep" data-arg="'+(stepIndex>=steps.length-1?0:stepIndex+1)+'">'+(stepIndex>=steps.length-1?'처음으로':'다음 단계')+'</button>'+
      '</div>';
  }
  function faqHtml(faq){
    return '<details class="guide-faq"><summary>'+escapeHtml(faq.title)+'</summary>'+
      '<p class="muted">'+escapeHtml(faq.body)+'</p>'+
      '<button type="button" class="alt btn-compact-sm" data-action="openGuideDestination" data-arg="'+faq.destination+'">'+escapeHtml(faq.destinationLabel)+' →</button></details>';
  }
  function helpHtml(){
    const chips = categories.map((cat)=>
      '<button type="button" class="guide-help-chip'+(helpCategory===cat.id?' on':'')+'" data-action="setGuideHelpCategory" data-arg="'+cat.id+'"'+(helpCategory===cat.id?' aria-current="true"':'')+'>'+escapeHtml(cat.label)+'</button>'
    ).join('');
    const visible = faqs.filter((faq)=>helpCategory==='all' || faq.category===helpCategory);
    return '<p class="guide-help-intro">궁금한 주제를 고르면 필요한 답만 보여줍니다.</p>'+
      '<div class="guide-help-chips" aria-label="안내 주제">'+chips+'</div>'+
      visible.map(faqHtml).join('');
  }
  function render(nextMode){
    const host = $('guideContent');
    if(!host) return;
    if(nextMode==='start' || nextMode==='help'){
      if(mode!==nextMode && nextMode==='start' && mode===null) stepIndex = defaultStep();
      mode = nextMode;
    }else if(mode===null || !guideTouched){
      mode = defaultMode();
      if(mode==='start') stepIndex = defaultStep();
    }
    host.innerHTML =
      '<div class="guide-page">'+
      '<p class="guide-subtitle">처음에는 따라 하며 시작하고, 이후에는 궁금한 것만 찾아보세요.</p>'+
      '<div class="guide-mode-tabs" role="tablist" aria-label="안내 방식">'+
        '<button type="button" role="tab" aria-selected="'+(mode==='start')+'" class="guide-mode-tab'+(mode==='start'?' on':'')+'" data-action="setGuideMode" data-arg="start">처음 시작하기</button>'+
        '<button type="button" role="tab" aria-selected="'+(mode==='help')+'" class="guide-mode-tab'+(mode==='help'?' on':'')+'" data-action="setGuideMode" data-arg="help">궁금할 때 찾기</button>'+
      '</div>'+
      (mode==='start' ? startHtml() : helpHtml())+
      '</div>';
  }
  function setMode(nextMode){ guideTouched = true; render(nextMode); }
  function setStep(index){
    const next = Number(index);
    guideTouched = true;
    stepIndex = Number.isFinite(next) ? Math.max(0,Math.min(steps.length-1,next)) : 0;
    render('start');
  }
  function setHelpCategory(category){
    guideTouched = true;
    helpCategory = categories.some((cat)=>cat.id===category) ? category : 'all';
    render('help');
  }
  function openStart(){
    guideTouched = true;
    if(typeof window.view==='function') window.view('guide');
    render('start');
  }
  function openDestination(key){
    const s = stateSummary();
    if(key==='home'){
      if(typeof window.view==='function') window.view('home');
      return;
    }
    if(key==='readCurrent'){
      if(s.active && s.active.id==='program40'){
        if(typeof window.openProgram40Weeks==='function') window.openProgram40Weeks();
        else if(typeof window.view==='function') window.view('program40');
      }else if(s.active){
        if(typeof window.view==='function') window.view('read');
      }else if(typeof window.view==='function') window.view('home');
      return;
    }
    if(key==='badges'&&typeof window.openAllAlbum==='function'){ window.openAllAlbum('badges'); return; }
    if(key==='notes'&&typeof window.view==='function'){
      window.view('notes');
      if(typeof window.setNoteFilters==='function') window.setNoteFilters('all','all');
      return;
    }
    const targets={plan:'plan',read:'read',missa:'missa',badges:'badges',stats:'stats',program40:'program40',settingsBackup:'settings',settingsReading:'settings',settingsAppInstall:'settings'};
    const target=targets[key];
    if(!target){ if(typeof window.toast==='function') window.toast('연결할 화면을 찾지 못했습니다. 메뉴에서 해당 기능을 선택해 주세요.'); return; }
    if(typeof window.view==='function') window.view(target);
    const anchors={settingsBackup:'settingsBackup',settingsReading:'settingsReading',settingsAppInstall:'settingsAppInstall'};
    if(anchors[key]){
      const scrollToAnchor=(tries)=>{
        const el=$(anchors[key]);
        if(el) el.scrollIntoView({behavior:scrollBehavior(),block:'start'});
        else if(tries>0) window.setTimeout(()=>scrollToAnchor(tries-1),120);
      };
      window.setTimeout(()=>scrollToAnchor(5),40);
      window.setTimeout(()=>scrollToAnchor(0),420);
    }
  }
  window.renderGuide = render;
  window.setGuideMode = setMode;
  window.setGuideStep = setStep;
  window.setGuideHelpCategory = setHelpCategory;
  window.openGuideStart = openStart;
  window.logosGuideSteps = steps;
  window.logosGuideProgram40 = program40;
  window.logosGuideFaqs = faqs;
  window.openGuideDestination = openDestination;
  render();
})();
