/* reader.js — 성경 본문 읽기·장 이동·완료 */
'use strict';
let notes=jget('notes',[],Array.isArray),days=+(store.days||365),start=store.start||new Date().toISOString().slice(0,10);
let verseTotal=jget('verseTotal_v1',{},isPlainObj);let verseRead=jget('verseRead_v1',{},isPlainObj),chapterRead=jget('chapterRead_v1',{},isPlainObj),selectedBook=0,selectedChapter=1,currentVerses=[];
if(store.planReadingMigrated_v1!=='1'){const legacyPlan=savedPlans.find(p=>p.id===activePlanId)||savedPlans[0];if(legacyPlan&&Object.keys(chapterRead).length){planReadingState[legacyPlan.id]={chapters:{...chapterRead},verses:{...verseRead}};savePlanReadingState()}store.planReadingMigrated_v1='1'}
backfillCumulative();
recoverCompletedPlans();

/* IndexedDB 본문 캐시는 bible-content.js(BibleContent)로 이동. 호환 래퍼만 유지. */
function cacheGet(key){ return window.BibleContent.cacheGet(key); }
function cachePut(key,value){ return window.BibleContent.cachePut(key,value); }
function exitReading(target){
  activeReadPlanId='';
  view(target==='plan'?'plan':'home');
}
function getActiveReadPlan(){
  if(!activeReadPlanId) return null;
  return savedPlans.find(x=>x.id===activeReadPlanId)||null;
}
function getActiveReadSeq(){
  const p=getActiveReadPlan();
  if(!p) return null;
  try{ return buildSeqForPlan(p); }catch(e){ return null; }
}
function booksInReadScope(){
  const seq=getActiveReadSeq();
  if(!seq||!seq.length) return books.map((_,i)=>i);
  return [...new Set(seq.map(it=>+it.book))].filter(bi=>bi>=0&&bi<books.length).sort((a,b)=>a-b);
}
function chaptersInReadScope(bi){
  const seq=getActiveReadSeq();
  if(!seq||!seq.length) return Array.from({length:books[bi][2]},(_,i)=>i+1);
  const ch=[...new Set(seq.filter(it=>+it.book===+bi).map(it=>+it.chapter))].filter(c=>c>=1).sort((a,b)=>a-b);
  return ch.length?ch:Array.from({length:books[bi][2]},(_,i)=>i+1);
}
function refreshReadBookSelect(keepSelection){
  const el=$('verseBook'); if(!el) return;
  const scope=booksInReadScope();
  const prev=keepSelection?selectedBook:+el.value;
  el.innerHTML=scope.map(n=>'<option value="'+n+'">'+books[n][0]+'</option>').join('');
  let next=scope.includes(prev)?prev:(scope[0]??0);
  selectedBook=next;
  el.value=String(next);
  const hint=$('readScopeHint');
  if(hint){
    const p=getActiveReadPlan();
    let programId=null;
    try{
      if(p && typeof planProgramId==='function') programId=planProgramId(p);
      else if(typeof pilgrimCurrentProgramId==='function') programId=pilgrimCurrentProgramId();
    }catch(e){}
    const programTitle=programId==='chrono'?'연대순 통독':'말씀의 길';
    hint.textContent=p
      ?('「'+p.name+'」 계획 범위의 책·장만 선택할 수 있습니다.')
      :(programTitle+'에서 성경 읽기를 시작하면 해당 계획 범위만 표시됩니다.');
  }
}
function refreshReadChapterSelect(preferCh){
  const countList=chaptersInReadScope(selectedBook);
  const u=unit(selectedBook);
  if($('chapterUnitLabel')) $('chapterUnitLabel').childNodes[0].textContent=u+' ';
  $('verseChapter').innerHTML=countList.map(c=>'<option value="'+c+'">'+c+u+'</option>').join('');
  let ch=preferCh!=null?+preferCh:selectedChapter;
  if(!countList.includes(ch)) ch=countList[0]||1;
  selectedChapter=ch;
  $('verseChapter').value=String(ch);
  if($('btnPrevCh')){$('btnPrevCh').textContent='이전 '+u;$('btnNextCh').textContent='다음 '+u;$('btnMarkCh').textContent='이 '+u+' 완료'}
}
function selectBook(index){
  const scope=booksInReadScope();
  let bi=+index;
  if(!scope.includes(bi)) bi=scope[0]??0;
  selectedBook=bi;
  if($('verseBook')) $('verseBook').value=String(bi);
  refreshReadChapterSelect(chaptersInReadScope(bi)[0]);
  loadChapter(false);
}
function selectChapter(ch){
  let c=+ch;
  if(!Number.isFinite(c)||c<1) c=1;
  const max=books[selectedBook]?books[selectedBook][2]:1;
  if(c>max) c=max;
  try{
    const scope=chaptersInReadScope(selectedBook);
    if(scope&&scope.length && scope.indexOf(c)<0){
      let best=scope[0], dist=Math.abs(best-c);
      for(const x of scope){ const d=Math.abs(x-c); if(d<dist){ best=x; dist=d; } }
      c=best;
    }
  }catch(e){}
  try{ saveReadScrollPos(); }catch(e){}
  selectedChapter=c;
  if($('verseChapter')) $('verseChapter').value=String(c);
  rememberLastRead(selectedBook,selectedChapter);
  const p=loadChapter(false);
  if(p&&p.then) p.then(function(){ try{ restoreReadScrollPos(); }catch(e){} }).catch(function(){});
  try{ updateChapterGridFoldMeta(); }catch(e){}
}
function moveChapter(delta){
  const seq=getActiveReadSeq();
  if(seq&&seq.length){
    let idx=seq.findIndex(it=>+it.book===+selectedBook&&+it.chapter===+selectedChapter);
    if(idx<0){
      // nearest
      idx=seq.findIndex(it=>+it.book===+selectedBook);
      if(idx<0) idx=0;
    }
    const next=idx+delta;
    if(next<0||next>=seq.length) return false;
    const it=seq[next];
    selectedBook=+it.book; selectedChapter=+it.chapter;
    refreshReadBookSelect(true);
    refreshReadChapterSelect(selectedChapter);
    rememberLastRead(selectedBook,selectedChapter);
    const p=loadChapter(false);
    if(p&&typeof p.then==='function') p.then(scrollToChapterTop);
    return true;
  }
  let c=selectedChapter+delta,b=selectedBook;
  if(c<1){if(b===0)return false;b--;c=books[b][2]}
  else if(c>books[b][2]){if(b===books.length-1)return false;b++;c=1}
  selectedBook=b;selectedChapter=c;
  refreshReadBookSelect(true);
  refreshReadChapterSelect(c);
  rememberLastRead(b,c);
  const p=loadChapter(false);
  if(p&&typeof p.then==='function') p.then(scrollToChapterTop);
  return true;
}
/* 7단계: 장을 옮긴 뒤에는 넘어간 본문의 맨 위로 이동한다. */
function scrollToChapterTop(){
  const host=$('chapterHeading');
  if(host&&host.scrollIntoView){
    try{ host.scrollIntoView({behavior:'smooth',block:'start'}); }catch(e){ try{host.scrollIntoView(true);}catch(_){} }
  }
}
function verseKey(b,c){return b+':'+c}
function saveVerseData(){store.verseRead_v1=JSON.stringify(verseRead);store.chapterRead_v1=JSON.stringify(chapterRead);if(periodChart||otChart||ntChart||bookChart)updateCharts()}
function htmlToText(root){let out='';const blocks=new Set(['ADDRESS','ARTICLE','ASIDE','BLOCKQUOTE','BR','DD','DIV','DL','DT','H1','H2','H3','H4','LI','OL','P','SECTION','SPAN','TABLE','TR','UL']);function walk(node){if(node.nodeType===3){out+=node.nodeValue;return}if(node.nodeType!==1)return;const tag=node.tagName;if(tag==='SCRIPT'||tag==='STYLE'||tag==='NOSCRIPT')return;if(blocks.has(tag))out+='\n';for(const child of node.childNodes)walk(child);if(blocks.has(tag))out+='\n'}walk(root);return out.replace(/\n{3,}/g,'\n\n')}
function extractVerses(html,bi=selectedBook,ch=selectedChapter){
  const doc=new DOMParser().parseFromString(html,'text/html');
  const text=htmlToText(doc.body).replace(/\r/g,'').replace(/\u00a0/g,' ');
  const headingMatch=LogosVerses.findHeading(text,books[bi][0],ch);
  // 본문 영역에서 절 번호와 절 내용을 함께 읽어 메뉴나 소제목이 섞이지 않도록 합니다.
  const content=doc.querySelector('#bibleContents');
  if(content){
    const parsed=Array.from(content.children).map(row=>{
      const number=row.querySelector('.col-1 .highlight');
      const words=row.querySelector('.col-11');
      const label=number&&number.textContent.trim();
      if(!words||!/^\d{1,3}$/.test(label||''))return null;
      const verseText=htmlToText(words).replace(/\s+/g,' ').trim();
      return verseText?{n:+label,text:verseText}:null;
    }).filter(Boolean);
    if(parsed.length)return parsed;
  }
  // 이전 구조의 공식 페이지: 공통 모듈(js/extract-verses.js)의 텍스트 폴백을 사용합니다.
  return LogosVerses.parseVersesFromText(text,books[bi][0],ch);
}
async function loadChapter(force){
  copySel.clear();selectSel.clear();updateSelectBar();
  const b=books[selectedBook], key=b[3]+'/'+selectedChapter;
  $('verseBook').value=String(selectedBook);
  $('verseChapter').value=String(selectedChapter);
  $('chapterHeading').textContent=chLabel(selectedBook,selectedChapter);
  renderChapterGrid();
  try{
    const result=await window.BibleContent.getChapter({
      bookCode:b[3],
      chapter:selectedChapter,
      forceRefresh:!!force,
      parseHtml:function(html){ return extractVerses(html); }
    });
    currentVerses=result.verses||[];
    renderChapter();
  }catch(e){
    // 10단계: 본문 확인 문구를 성경 본문 선택에서 지웠다.
    // 불러오기에 실패하면 본문 영역이 그대로 남는다.
  }
}
function renderChapter(){ try{updateMarkButtons()}catch(e){} let key=verseKey(selectedBook,selectedChapter),marked=activeReadPlanId?(planChapterDone(activeReadPlanId,key)?currentVerses.map(v=>v.n):planVerseMarks(activeReadPlanId,key)):(verseRead[key]||[]);let host=$('bibleText');host.innerHTML='';currentVerses.forEach(v=>{let row=document.createElement('div');row.className='bible-verse'+(marked.includes(v.n)?' read':'')+(selectMode&&selectSel.has(v.n)?' sel':'');row.title=selectMode?'본문을 눌러 구절을 선택/해제':'본문을 누르면 읽음 표시가 바뀝니다';let num=document.createElement('span');num.className='num';num.textContent=v.n;let words=document.createElement('span');words.className='words';words.innerHTML=fmtVerse(v.text);row.append(num,words);row.onclick=()=>selectMode?toggleSelectVerse(v.n):toggleVerse(v.n);host.appendChild(row)});let chapterDone=activeReadPlanId?planChapterDone(activeReadPlanId,key):!!chapterRead[key];if(currentVerses.length&&verseTotal[key]!==currentVerses.length){verseTotal[key]=currentVerses.length;saveTotals()}renderChapterGrid();applyTextStyle();dashboard();
  try{
    // 10단계: 장 목록 아래 절 읽음 표시와 진행 막대를 지웠다.
    // 장·절 읽음은 위쪽 요약(#readSelectSummaryMeta)에만 둔다.
    const meta=$('readSelectSummaryMeta');
    if(meta) meta.textContent=chLabel(selectedBook,selectedChapter)+(chapterDone?' · 완료':' · '+marked.length+'/'+currentVerses.length+'절');
  }catch(e){}
}
function saveTotals(){try{store.verseTotal_v1=JSON.stringify(verseTotal)}catch(e){}}
function chStatus(b,c){let k=verseKey(b,c),done=activeReadPlanId?planChapterDone(activeReadPlanId,k):chapterRead[k],marks=activeReadPlanId?planVerseMarks(activeReadPlanId,k):(verseRead[k]||[]);return done?'done':(marks.length?'part':'todo')}
function renderChapterGrid(){
  const el=$('chapterGrid'); if(!el) return;
  let list=[];
  try{ list=chaptersInReadScope(selectedBook)||[]; }catch(e){ list=[]; }
  if(!list.length){
    const n=books[selectedBook]?books[selectedBook][2]:0;
    list=Array.from({length:n},(_,i)=>i+1);
  }
  el.innerHTML=list.map(c=>{
    const st=chStatus(selectedBook,c);
    const state=st==='done'?'완료':(st==='part'?'일부 읽음':'미완료');
    const sel=(+c===+selectedChapter)?' selected':'';
    return '<button type="button" class="ch-btn '+st+sel+'" data-ch="'+c+'"'+
      ' data-action="openChapterDetail" data-chapter="'+c+'"'+
      ' aria-label="'+c+unit(selectedBook)+' · '+state+(+c===+selectedChapter?' · 선택됨':'')+'"'+
      ' title="'+c+unit(selectedBook)+' · '+state+' · 클릭하여 본문 보기">'+c+'</button>';
  }).join('');
  try{ updateChapterGridFoldMeta(); }catch(e){}
}
function readScrollKey(){
  return 'readScroll:'+selectedBook+':'+selectedChapter+(activeReadPlanId?':'+activeReadPlanId:'');
}
function saveReadScrollPos(){
  try{
    const host=$('bibleText');
    if(!host) return;
    const y=window.scrollY||document.documentElement.scrollTop||0;
    const map=JSON.parse(store.readScrollMap_v1||'{}');
    map[readScrollKey()]=y;
    // keep map small
    const keys=Object.keys(map);
    if(keys.length>40){
      keys.slice(0, keys.length-40).forEach(k=>delete map[k]);
    }
    store.readScrollMap_v1=JSON.stringify(map);
  }catch(e){}
}
function restoreReadScrollPos(){
  try{
    const map=JSON.parse(store.readScrollMap_v1||'{}');
    const y=map[readScrollKey()];
    if(typeof y==='number'&&y>=0){
      requestAnimationFrame(()=>{ window.scrollTo(0, y); });
    }
  }catch(e){}
}
function openChapterDetail(c, opts){
  opts=opts||{};
  c=+c;
  if(!Number.isFinite(c)||c<1) return;
  const max=books[selectedBook]?books[selectedBook][2]:0;
  if(c>max) return;
  try{ saveReadScrollPos(); }catch(e){}
  selectedChapter=c;
  if($('verseChapter')){
    const sel=$('verseChapter');
    const has=[...sel.options].some(o=>+o.value===c);
    if(has) sel.value=String(c);
  }
  rememberLastRead(selectedBook, selectedChapter);
  loadChapter(false).then(function(){
    const host=$('chapterHeading')||$('bibleText');
    if(opts.restoreScroll){
      restoreReadScrollPos();
    } else if(host&&host.scrollIntoView){
      try{ host.scrollIntoView({behavior:'smooth', block:'start'}); }catch(e){ try{host.scrollIntoView(true);}catch(_){}}
    }
  }).catch(function(){});
  const meta=$('readSelectSummaryMeta');
  if(meta) meta.textContent=chLabel(selectedBook,c);
  // 장 선택 후 목록은 접어 본문에 집중
  const fold=$('chapterGridFold');
  if(fold) fold.open=false;
  updateChapterGridFoldMeta();
}
function updateChapterGridFoldMeta(){
  const meta=$('chapterGridFoldMeta');
  if(!meta) return;
  try{
    let list=[];
    try{ list=chaptersInReadScope(selectedBook)||[]; }catch(e){ list=[]; }
    if(!list.length){
      const n=books[selectedBook]?books[selectedBook][2]:0;
      list=Array.from({length:n},(_,i)=>i+1);
    }
    let done=0;
    for(const c of list){ if(chStatus(selectedBook,c)==='done') done++; }
    meta.textContent=done+'/'+list.length+' 완료 · 현재 '+selectedChapter+unit(selectedBook);
  }catch(e){ meta.textContent='펼쳐서 선택'; }
}
function fmtVerse(t){let h=safe(t),hide=store.hideNotes==='1';return h.replace(/(\d{1,3})\)/g,(m,d,off,str)=>{let p=str[off-1];if(!p||/[\s(\d]/.test(p))return m;return hide?'':'<sup class="fn">'+d+')</sup>'})}
function updateMarkButtons(){
  const key=verseKey(selectedBook,selectedChapter);
  const done=activeReadPlanId?planChapterDone(activeReadPlanId,key):!!chapterRead[key];
  const label=done?'완료 취소':'이 장 완료';
  if($('btnMarkCh')) $('btnMarkCh').textContent=label;
}
function afterChapterMarked(done){
  // 장 완료 시 본문 사이 안내 창(구절 묵상·말씀의 길·닫기 등)은 표시하지 않고 토스트만 사용
  const bar=$('chapterCompleteBar');
  if(bar){
    bar.classList.add('hidden');
    bar.hidden=true;
    bar.innerHTML='';
  }
  if(!done) return;
  const seq=getActiveReadSeq&&getActiveReadSeq();
  let nextLabel='';
  if(seq&&seq.length){
    const idx=seq.findIndex(it=>+it.book===+selectedBook&&+it.chapter===+selectedChapter);
    if(idx>=0&&idx<seq.length-1){
      const n=seq[idx+1];
      nextLabel=chLabel(n.book,n.chapter);
    }
  } else {
    const max=books[selectedBook]?books[selectedBook][2]:0;
    if(selectedChapter<max){
      nextLabel=chLabel(selectedBook, selectedChapter+1);
    }
  }
  const msg='이 '+unit(selectedBook)+'을 완료했습니다.';
  if(typeof toast==='function') toast(msg+(nextLabel?' 다음: '+nextLabel:''));
}
function hideChapterCompleteBar(){
  const bar=$('chapterCompleteBar');
  if(!bar) return;
  bar.classList.add('hidden');
  bar.hidden=true;
  bar.innerHTML='';
}
function markChapter(){
  const key=verseKey(selectedBook,selectedChapter);
  if(activeReadPlanId){
    const done=!planChapterDone(activeReadPlanId,key);
    setPlanChapterDone(activeReadPlanId,key,done,done?currentVerses.map(v=>v.n):[]);if(done)setTimeout(()=>archivePlan(activeReadPlanId),0);
    rememberLastRead(selectedBook,selectedChapter,activeReadPlanId);
    // 누적·배지용 전역 장 기록도 함께 갱신
    if(done){ chapterRead[key]=true; if(currentVerses.length) verseRead[key]=currentVerses.map(v=>v.n); }
  } else {
    chapterRead[key]=!chapterRead[key];
    if(chapterRead[key]&&currentVerses.length) verseRead[key]=currentVerses.map(v=>v.n);
    rememberLastRead(selectedBook,selectedChapter);
  }
  saveVerseData();
  renderChapter();
  renderReadPlanPreview();
  updateMarkButtons();
  try{ checkBadgeAwards(); if($("badgeGrid")) renderBadges(); }catch(e){}
  try{
    const key=verseKey(selectedBook,selectedChapter);
    const nowDone=activeReadPlanId?planChapterDone(activeReadPlanId,key):!!chapterRead[key];
    afterChapterMarked(nowDone);
    // 7단계: 이 장 완료를 누르면 다음 장으로 바로 넘어간다(넘어간 본문 맨 위로 이동).
    // 마지막 장이면 moveChapter가 false를 돌려주고 제자리에 남는다.
    if(nowDone) moveChapter(1);
    if(activeReadPlanId){ const p=savedPlans.find(x=>x.id===activeReadPlanId); if(p&&planPaceMode(p)==='flexible'){ /* backlog checked on dashboard */ } }
  }catch(e){}
}
async function clearCurrentChapter(){let key=verseKey(selectedBook,selectedChapter);if(!(await appConfirm(chLabel(selectedBook,selectedChapter)+'의 읽음 기록을 지울까요?','읽음 기록 삭제')))return;if(activeReadPlanId)setPlanChapterDone(activeReadPlanId,key,false,[]);else{delete verseRead[key];delete chapterRead[key];saveVerseData()}renderChapter()}
/* Logos 설계 Step 3: 특정 장으로 들어가는 진입은 본문 우선(continue)이다.
 * entry를 명시하면 그 값을 쓴다. */
function openReading(bi, ch, planId, entry){
  if(planId){ setActivePlan(planId); activeReadPlanId=planId; }
  view('read',planId||'', entry || 'continue');
  refreshReadBookSelect(false);
  selectedBook=+bi;
  refreshReadBookSelect(true);
  refreshReadChapterSelect(+ch);
  rememberLastRead(selectedBook,selectedChapter);
  loadChapter(false);
  try{ renderReadPlanPreview(); }catch(e){}
}

/* 말씀의 길 2단계 읽기(C): 글꼴 바 가라앉기.
 * 읽는 동안(아래로 스크롤) 바는 투명하게 가라앉고, 화면을 손대거나 위로 올리면 다시 나타난다.
 * 통독 현황이 열리면 바가 나타나지 않는 동작(v113, body.read-books-open)은 CSS가 그대로 맡는다.
 * v170: 같은 스크롤 방향으로 폰 상단 헤더(말씀의 길 이미지·동기화 버튼)도
 * 함께 숨긴다. 아래로 내리면 숨기고, 위로 올리면 다시 보인다.
 * CSS는 모바일(760px 이하)·읽기 화면(body.read-mode)에서만 적용한다. */
let typebarLastScrollY=0;
function showReadTypebar(){
  document.body.classList.remove('typebar-sunk');
  document.body.classList.remove('read-nav-sunk');
}
function hideReadTypebar(){ document.body.classList.add('typebar-sunk'); }
function showReadHeader(){ document.body.classList.remove('aside-sunk'); }
function hideReadHeader(){ document.body.classList.add('aside-sunk'); }
function initReadTypebarSink(){
  if(!$('readTypeBar')) return;
  window.addEventListener('scroll', function(){
    const read=$('read');
    if(!read||read.classList.contains('hidden')) return;
    const y=window.scrollY||document.documentElement.scrollTop||0;
    if(y>typebarLastScrollY&&y>140){ hideReadTypebar(); hideReadHeader(); }
    if(y>typebarLastScrollY&&y>40) document.body.classList.add('read-nav-sunk');
    else if(y<typebarLastScrollY){ showReadTypebar(); showReadHeader(); }
    typebarLastScrollY=y;
    /* v202: 스크롤이 멈추면 장 이동 막대를 다시 보인다. */
    if(initReadTypebarSink.navTimer) clearTimeout(initReadTypebarSink.navTimer);
    initReadTypebarSink.navTimer=setTimeout(function(){
      const current=$('read');
      if(current&&!current.classList.contains('hidden')) document.body.classList.remove('read-nav-sunk');
    },700);
  }, {passive:true});
  document.addEventListener('pointerdown', function(){
    const read=$('read');
    if(!read||read.classList.contains('hidden')) return;
    showReadTypebar();
  }, {passive:true});
}
initReadTypebarSink();
