/* reader.js — 성경 본문 읽기·장 이동·완료 */
'use strict';
let notes=jget('notes',[],Array.isArray),days=+(store.days||365),start=store.start||new Date().toISOString().slice(0,10);
let verseTotal=jget('verseTotal_v1',{},isPlainObj);let verseRead=jget('verseRead_v1',{},isPlainObj),chapterRead=jget('chapterRead_v1',{},isPlainObj),selectedBook=0,selectedChapter=1,currentVerses=[],chapterCache={};
if(store.planReadingMigrated_v1!=='1'){const legacyPlan=savedPlans.find(p=>p.id===activePlanId)||savedPlans[0];if(legacyPlan&&Object.keys(chapterRead).length){planReadingState[legacyPlan.id]={chapters:{...chapterRead},verses:{...verseRead}};savePlanReadingState()}store.planReadingMigrated_v1='1'}
backfillCumulative();
recoverCompletedPlans();

function db(){return new Promise((ok,no)=>{let r=indexedDB.open('logos-bible',1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('chapters'))r.result.createObjectStore('chapters')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
async function cacheGet(key){try{let d=await db();return await new Promise((ok,no)=>{let r=d.transaction('chapters').objectStore('chapters').get(key);r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}catch(e){return null}}
async function cachePut(key,value){try{let d=await db();return await new Promise((ok,no)=>{let t=d.transaction('chapters','readwrite');t.objectStore('chapters').put(value,key);t.oncomplete=ok;t.onerror=()=>no(t.error);t.onabort=()=>no(t.error)})}catch(e){return null}}
function applyTextStyle(){
  const el=$('bibleText'); if(!el) return;
  const ff=$('fontFamily');
  const fs=$('fontSize');
  const lh=$('lineHeight');
  // 설정 셀렉트가 없으면 store 값 사용
  const family=(ff&&ff.value)||store.fontFamily||'Georgia, "Noto Serif KR", serif';
  const size=(fs&&fs.value)||store.fontSize||'18';
  const height=(lh&&lh.value)||store.lineHeight||'1.7';
  el.style.fontFamily=family;
  el.style.fontSize=size+'px';
  el.style.lineHeight=height;
  if(ff) store.fontFamily=ff.value;
  if(fs) store.fontSize=fs.value;
  if(lh) store.lineHeight=lh.value;
  // 툴바 표시 동기화
  const tip=$('readTypeBar');
  if(tip) tip.setAttribute('data-font', size+'px');
}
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
    hint.textContent=p
      ?('「'+p.name+'」 계획 범위의 책·장만 선택할 수 있습니다.')
      :'통독 계획에서 성경 읽기를 시작하면 해당 계획 범위만 표시됩니다.';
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
    if(next<0||next>=seq.length) return;
    const it=seq[next];
    selectedBook=+it.book; selectedChapter=+it.chapter;
    refreshReadBookSelect(true);
    refreshReadChapterSelect(selectedChapter);
    rememberLastRead(selectedBook,selectedChapter);
    loadChapter(false);
    return;
  }
  let c=selectedChapter+delta,b=selectedBook;
  if(c<1){if(b===0)return;b--;c=books[b][2]}
  else if(c>books[b][2]){if(b===books.length-1)return;b++;c=1}
  selectedBook=b;selectedChapter=c;
  refreshReadBookSelect(true);
  refreshReadChapterSelect(c);
  rememberLastRead(b,c);loadChapter(false);
}
function verseKey(b,c){return b+':'+c}
function saveVerseData(){store.verseRead_v1=JSON.stringify(verseRead);store.chapterRead_v1=JSON.stringify(chapterRead);if(periodChart||otChart||ntChart||bookChart)updateCharts();if($('todayList'))renderTodayList()}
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
async function loadChapter(force){copySel.clear();selectSel.clear();updateSelectBar();const b=books[selectedBook],key=b[3]+'/'+selectedChapter;$('verseBook').value=String(selectedBook);$('verseChapter').value=String(selectedChapter);$('chapterHeading').textContent=chLabel(selectedBook,selectedChapter);$('readerTitle').textContent=chLabel(selectedBook,selectedChapter);$('chapterStatus').textContent='본문 확인 중…';renderChapterGrid();try{let verses=!force?await cacheGet(key):null;if(!verses){const r=await fetch('/api/bible?book='+encodeURIComponent(b[3])+'&chapter='+selectedChapter);if(!r.ok)throw new Error('성경 본문 서버 응답 오류 ('+r.status+')');const html=await r.text();verses=extractVerses(html);await cachePut(key,verses)}currentVerses=verses;renderChapter();$('chapterStatus').textContent='본문 '+verses.length+'절 · '+(force?'공식 사이트에서 새로 가져와 저장했습니다.':'기기 저장본을 사용했습니다.')}catch(e){$('chapterStatus').textContent='본문을 불러오지 못했습니다: '+e.message;let cached=await cacheGet(key).catch(()=>null);if(cached){currentVerses=cached;renderChapter();$('chapterStatus').textContent='온라인 연결 실패 · 기기에 저장된 본문 '+cached.length+'절을 표시합니다.'}}}
function renderChapter(){ try{updateMarkButtons()}catch(e){} let key=verseKey(selectedBook,selectedChapter),marked=activeReadPlanId?(planChapterDone(activeReadPlanId,key)?currentVerses.map(v=>v.n):planVerseMarks(activeReadPlanId,key)):(verseRead[key]||[]);let host=$('bibleText');host.innerHTML='';currentVerses.forEach(v=>{let row=document.createElement('div');row.className='bible-verse'+(marked.includes(v.n)?' read':'')+(selectMode&&selectSel.has(v.n)?' sel':'');row.title=selectMode?'본문을 눌러 구절을 선택/해제':'본문을 누르면 읽음 표시가 바뀝니다';let num=document.createElement('span');num.className='num';num.textContent=v.n;let words=document.createElement('span');words.className='words';words.innerHTML=fmtVerse(v.text);row.append(num,words);row.onclick=()=>selectMode?toggleSelectVerse(v.n):toggleVerse(v.n);host.appendChild(row)});let chapterDone=activeReadPlanId?planChapterDone(activeReadPlanId,key):!!chapterRead[key];$('chapterProgress').textContent=chLabel(selectedBook,selectedChapter)+' · '+marked.length+'/'+currentVerses.length+'절 읽음'+(chapterDone?' · 완료':'');if(currentVerses.length&&verseTotal[key]!==currentVerses.length){verseTotal[key]=currentVerses.length;saveTotals()}renderChapterGrid();applyTextStyle();dashboard();
  try{
    const pct=currentVerses.length?Math.round(100*marked.length/currentVerses.length):0;
    const bar=$('readChProgressBar');
    if(bar){
      bar.setAttribute('aria-valuenow',String(pct));
      bar.setAttribute('aria-label','이 장 읽음 '+pct+'%');
      const span=bar.querySelector('span'); if(span) span.style.width=pct+'%';
      bar.classList.toggle('is-done', !!chapterDone);
    }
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
function jumpToFirstUnread(){
  const n=books[selectedBook][2];
  let target=null;
  for(let c=1;c<=n;c++){
    if(chStatus(selectedBook,c)!=='done'){ target=c; break; }
  }
  if(target==null){
    if(typeof toast==='function') toast('이 책은 모두 완료했습니다.');
    return;
  }
  openChapterDetail(target);
  if(typeof toast==='function') toast(chLabel(selectedBook,target)+'로 이동합니다.');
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
  if($('chapterStatus')){
    const st=chStatus(selectedBook,c);
    const state=st==='done'?'완료':(st==='part'?'일부 읽음':'미완료');
    $('chapterStatus').textContent=chLabel(selectedBook,c)+' · '+state+' · 본문을 표시합니다.';
  }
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
async function prefetchBook(){let bi=selectedBook,b=books[bi],btn=$('prefetchBtn'),fail=0;btn.disabled=true;for(let c=1;c<=b[2];c++){$('chapterStatus').textContent=b[0]+' 내려받는 중… '+c+' / '+b[2]+unit(selectedBook);let key=b[3]+'/'+c;try{let v=await cacheGet(key);if(!v){let r=await fetch('/api/bible?book='+encodeURIComponent(b[3])+'&chapter='+c);if(!r.ok)throw new Error(r.status);v=extractVerses(await r.text(),bi,c);await cachePut(key,v);await new Promise(o=>setTimeout(o,300))}verseTotal[verseKey(bi,c)]=v.length}catch(e){fail++}}saveTotals();btn.disabled=false;$('chapterStatus').textContent=b[0]+' 내려받기 완료'+(fail?' · 실패 '+fail+unit(selectedBook)+' (다시 누르면 이어서 받습니다)':' · 오프라인에서도 읽을 수 있습니다.');renderChapter()}
function updateMarkButtons(){
  const key=verseKey(selectedBook,selectedChapter);
  const done=activeReadPlanId?planChapterDone(activeReadPlanId,key):!!chapterRead[key];
  const label=done?'완료 취소':'이 장 완료';
  const short=done?'취소':'완료';
  if($('btnMarkCh')) $('btnMarkCh').textContent=label;
  if($('btnMarkChDock')) $('btnMarkChDock').textContent=short;
}
function toggleFocusMode(force){
  focusMode=typeof force==='boolean'?force:!focusMode;
  document.body.classList.toggle('focus-read', focusMode);
  const read=$('read');
  if(read) read.classList.toggle('is-focus', focusMode);
  const btn=$('focusModeBtn');
  if(btn){
    btn.textContent=focusMode?'선택 보이기':'본문 집중';
    btn.classList.toggle('on', focusMode);
  }
  const exitBtn=$('exitFocusBtn');
  if(exitBtn) exitBtn.classList.toggle('hidden', !focusMode);
  if(focusMode){
    const host=$('bibleText');
    if(host&&host.scrollIntoView){ try{ host.scrollIntoView({block:'start'}); }catch(e){} }
  }
}
function nudgeFont(dir){
  const sel=$('fontSize'); if(!sel) return;
  const opts=[...sel.options].map(o=>+o.value);
  let i=opts.indexOf(+sel.value);
  if(i<0) i=opts.indexOf(18);
  i=Math.max(0, Math.min(opts.length-1, i+dir));
  sel.value=String(opts[i]);
  applyTextStyle();
  if(typeof toast==='function') toast('글자 '+opts[i]+'px');
}
function cycleLineHeight(){
  const sel=$('lineHeight'); if(!sel) return;
  const opts=[...sel.options].map(o=>o.value);
  let i=opts.indexOf(sel.value);
  i=(i+1)%opts.length;
  sel.value=opts[i];
  applyTextStyle();
  if(typeof toast==='function') toast('줄 간격: '+sel.selectedOptions[0].textContent);
}
function afterChapterMarked(done){
  // 장 완료 시 본문 사이 안내 창(구절 묵상·오늘의 통독·닫기 등)은 표시하지 않고 토스트만 사용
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
  if($("homePlanList")) renderHomePlans();
  try{ checkBadgeAwards(); if($("badgeGrid")) renderBadges(); }catch(e){}
  try{
    const key=verseKey(selectedBook,selectedChapter);
    const nowDone=activeReadPlanId?planChapterDone(activeReadPlanId,key):!!chapterRead[key];
    afterChapterMarked(nowDone);
    if(activeReadPlanId){ const p=savedPlans.find(x=>x.id===activeReadPlanId); if(p&&planPaceMode(p)==='flexible'){ /* backlog checked on dashboard */ } }
  }catch(e){}
}
async function clearCurrentChapter(){let key=verseKey(selectedBook,selectedChapter);if(!(await appConfirm(chLabel(selectedBook,selectedChapter)+'의 읽음 기록을 지울까요?','읽음 기록 삭제')))return;if(activeReadPlanId)setPlanChapterDone(activeReadPlanId,key,false,[]);else{delete verseRead[key];delete chapterRead[key];saveVerseData()}renderChapter()}
function openReading(bi, ch, planId){
  if(planId){ setActivePlan(planId); activeReadPlanId=planId; }
  view('read',planId||'');
  refreshReadBookSelect(false);
  selectedBook=+bi;
  refreshReadBookSelect(true);
  refreshReadChapterSelect(+ch);
  rememberLastRead(selectedBook,selectedChapter);
  loadChapter(false);
  try{ renderReadPlanPreview(); }catch(e){}
}
