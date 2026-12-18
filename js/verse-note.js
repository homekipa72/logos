/* verse-note.js — 구절 묵상 입력·저장(오늘의 묵상·구절 묵상) */

'use strict';

let verseNoteTrigger=null, verseNotePreviousOverflow='', verseNoteText='';

function openVerseNote(verseNo,trigger){
  const nums=Array.isArray(verseNo)?verseNo:[verseNo];
  const verses=currentVerses.filter(item=>nums.includes(item.n));
  if(!verses.length){toast('먼저 성경 본문을 불러와 주세요.');return}
  const modal=$('verseNoteModal'),input=$('verseNoteInput');
  verseNoteTrigger=trigger||null;
  $('verseNoteRef').textContent=verseRefLabel(selectedBook,selectedChapter,verses.map(v=>v.n));
  $('verseNoteText').textContent=verses.map(v=>v.n+'. '+stripFootnotes(v.text)).join('\n');
  input.value='';updateVerseNoteCount();
  verseNotePreviousOverflow=document.body.style.overflow;
  document.body.style.overflow='hidden';
  modal.classList.remove('hidden');modal.setAttribute('aria-hidden','false');
  modal._keyHandler=event=>{if(event.key==='Escape'){event.preventDefault();closeVerseNote()}else if(event.key==='Enter'&&(event.ctrlKey||event.metaKey)){event.preventDefault();saveVerseNote()}};
  document.addEventListener('keydown',modal._keyHandler);input.focus();
}

function openSelectedVerseNote(){const nums=[...selectSel].sort((a,b)=>a-b);if(!nums.length){toast('구절을 먼저 선택해 주세요.');return}if(noteVerseTarget==='today'){const chosen=currentVerses.filter(v=>nums.includes(v.n));const ref=verseRefLabel(selectedBook,selectedChapter,nums);const body=chosen.map(v=>v.n+'. '+stripFootnotes(v.text)).join('\n');$('verse').value=ref;noteVerseText=body;if($('noteVersePreview'))$('noteVersePreview').textContent=ref+'\n'+body;noteVerseTarget='';const done=$('noteVerseDoneBtn');if(done)done.classList.add('hidden');clearSelectMode();view('notes');const hintEl=$('noteContextHint');if(hintEl){hintEl.textContent=noteContextHintText(pendingNoteContext);hintEl.classList.toggle('hidden',!pendingNoteContext);}try{saveNoteDraftFromForm();}catch(e){}toast('묵상 기록에 성경 구절을 적용했습니다.');return}noteVerseTarget='verse';openVerseNote(nums);}

function openSelectedVerseCard(){const nums=[...selectSel].sort((a,b)=>a-b);if(!nums.length){toast('구절을 먼저 선택해 주세요.');return}copySel.clear();nums.forEach(n=>copySel.add(n));openCard({type:'verse'});}

function chooseVerseForNote(){noteVerseTarget='today';pendingNoteContext=(typeof generalNoteContext==='function'?generalNoteContext('meditation-note'):{programId:'general',recordType:'meditation-note'});const h=$('noteContextHint');if(h){h.textContent='';h.classList.add('hidden');}view('read');if(typeof toggleSelectMode==='function')toggleSelectMode(true);const done=$('noteVerseDoneBtn');if(done)done.classList.remove('hidden');const bar=$('selectBar');if(bar)bar.classList.add('diary-mode');const t=$('bibleText');if(t&&typeof t.scrollIntoView==='function')t.scrollIntoView({block:'start'});toast('구절을 선택한 뒤 선택 완료를 눌러 주세요.');}

let noteVerseTarget='', noteVerseText='';
/* v190(1-A): 프로그램에서 일기 쓰기로 들어온 경우의 출처. 저장할 때
 * 기록에 함께 넣고 비운다. 화면 안내(noteContextHint)로 사용자에게 보인다. */
let pendingNoteContext=null;
/* v193: 40주간 읽기를 거쳐 본문에서 구절을 골라 쓸 때의 출처.
 * 고른 구절이 그날 범위 안에 있을 때만 40주간 묵상으로 저장한다. */
let noteReadingContext=null;
function setNoteReadingContext(ctx){ noteReadingContext=ctx||null; }
function noteContextHintText(ctx){
  if(!ctx) return '';
  if(ctx.programId==='program40'){
    const dayName=(typeof Program40!=='undefined'&&Program40.dayNameOf)?Program40.dayNameOf(ctx.day):(ctx.day+'일차');
    return '성경통독 40주간 제'+ctx.week+'주 '+dayName+(ctx.range?' · '+ctx.range:'')+' 묵상노트로 저장됩니다.';
  }
  const program=(typeof notesDomain!=='undefined'&&notesDomain.PROGRAM_LABELS[ctx.programId])||'일반 기록';
  const type=(typeof notesDomain!=='undefined'&&notesDomain.TYPE_LABELS[ctx.recordType])||'묵상노트';
  const place=(ctx.week&&ctx.day)?(' 제'+ctx.week+'주 '+(ctx.dayName||(ctx.day+'일차'))+(ctx.range?' · '+ctx.range:'')):'';
  return program+place+' · '+type+'로 저장됩니다.';
}
function noteContextInRange(ctx){
  return !!(ctx&&Array.isArray(ctx.passage)&&ctx.passage.some(function(seg){
    return (seg[0]===selectedBook&&selectedChapter>=seg[1]&&(seg[3]!==seg[0]||selectedChapter<=seg[4]))||
      (seg[3]===selectedBook&&seg[3]!==seg[0]&&selectedChapter<=seg[4]);
  }));
}
function verseNoteContext(){
  if(noteReadingContext&&noteContextInRange(noteReadingContext)){
    return {...noteReadingContext,recordType:'verse-meditation'};
  }
  if(typeof currentViewId!=='undefined'&&currentViewId==='missa'&&typeof todayNoteContext==='function'){
    return todayNoteContext('verse-meditation');
  }
  if(typeof currentPlanNoteContext==='function'){
    const ctx=currentPlanNoteContext('verse-meditation');
    if(ctx) return ctx;
  }
  return (typeof generalNoteContext==='function')
    ? generalNoteContext('verse-meditation')
    : {programId:'general',recordType:'verse-meditation'};
}
function noteSaveToast(ctx){
  if(!ctx) return '묵상을 저장했습니다.';
  const program=(typeof notesDomain!=='undefined'&&notesDomain.PROGRAM_LABELS[ctx.programId])||'일반 기록';
  const type=(typeof notesDomain!=='undefined'&&notesDomain.TYPE_LABELS[ctx.recordType])||'묵상노트';
  return program+' '+type+'를 저장했습니다.';
}

function chooseVerseForVerseMeditation(){noteVerseTarget='verse';view('read');}

function updateVerseNoteCount(){
  const input=$('verseNoteInput'),counter=$('verseNoteCount');
  if(input&&counter)counter.textContent=input.value.length+'/200';
}

function closeVerseNote(){
  const modal=$('verseNoteModal');
  if(!modal)return;
  modal.classList.add('hidden');modal.setAttribute('aria-hidden','true');
  document.body.style.overflow=verseNotePreviousOverflow;
  if(modal._keyHandler){document.removeEventListener('keydown',modal._keyHandler);delete modal._keyHandler}
  if(verseNoteTrigger&&document.contains(verseNoteTrigger))verseNoteTrigger.focus();
  verseNoteTrigger=null;
}

function saveVerseNote(){
  const text=$('verseNoteInput').value.trim();
  if(!text){toast('마음에 남은 한 줄을 입력해 주세요.');$('verseNoteInput').focus();return}
  const ref=$('verseNoteRef').textContent;
  const body=($('verseNoteText')&&$('verseNoteText').textContent||'').replace(/^[“"]|[”"]$/g,'').trim();
  addNote({verse:ref, verseText:body, reflection:text, kind:'verse', context:verseNoteContext()});
  closeVerseNote();
  if(noteVerseTarget==='today'){ $('verse').value=ref; noteVerseText=body; if($('noteVersePreview'))$('noteVersePreview').textContent=ref+'\n'+body; noteVerseTarget=''; }
  else if(noteVerseTarget==='verse'){ noteVerseTarget=''; }
  clearSelectMode();
  try{ renderNotes(); }catch(e){}
  toast('구절 묵상을 저장했습니다.');
}

function saveNote(){
  const refl=$('reflection').value.trim(), res=$('resolution').value.trim(), grat=$('gratitude').value.trim();
  if(!refl&&!res&&!grat){ toast('묵상 내용을 입력해 주세요.'); return; }
  const savedCtx=pendingNoteContext||(typeof generalNoteContext==='function'?generalNoteContext('meditation-note'):{programId:'general',recordType:'meditation-note'});
  addNote({kind:'note',date:$('ndate').value, time:$('ntime').value, verse:$('verse').value.trim(),verseText:noteVerseText||'',reflection:refl,resolution:res,gratitude:grat,context:savedCtx});
  pendingNoteContext=null;
  if($('noteContextHint')){ $('noteContextHint').textContent=''; $('noteContextHint').classList.add('hidden'); }
  noteVerseText=''; if($('noteVersePreview'))$('noteVersePreview').textContent='아직 선택한 성경 구절이 없습니다.';
  $('verse').value=$('reflection').value=$('resolution').value=$('gratitude').value=''; if($('ntime'))$('ntime').value='';
  clearNoteDraft();
  renderNotes(); toast(noteSaveToast(savedCtx));
}

/* v192(1-B): 읽는 자리 기록 — 하단 시트와 임시 저장.
 * 임시 저장은 이 기기에만 둔다(noteDraft_v1). 동기화 키를 만들지
 * 않으므로 동기화·백업 범위는 바뀌지 않는다. 시트와 순례 일기
 * 양식은 같은 임시 저장을 나눠 쓴다. */
const NOTE_DRAFT_KEY='noteDraft_v1';
let noteSheetContext=null, noteSheetVerseText='', noteSheetPreviousOverflow='';
function loadNoteDraft(){
  try{ const d=JSON.parse(localStorage.getItem(NOTE_DRAFT_KEY)||'null');
    return (d&&typeof d==='object'&&!Array.isArray(d))?d:null; }catch(e){ return null; }
}
function storeNoteDraft(d){
  try{
    const has=[d.verse,d.reflection,d.resolution,d.gratitude].some(function(v){return String(v||'').trim();});
    if(has) localStorage.setItem(NOTE_DRAFT_KEY,JSON.stringify(d));
    else localStorage.removeItem(NOTE_DRAFT_KEY);
  }catch(e){}
}
function clearNoteDraft(){ try{ localStorage.removeItem(NOTE_DRAFT_KEY); }catch(e){} }
function saveNoteDraftFromForm(){
  storeNoteDraft({verse:$('verse')?$('verse').value:'',verseText:noteVerseText||'',
    reflection:$('reflection')?$('reflection').value:'',
    resolution:$('resolution')?$('resolution').value:'',
    gratitude:$('gratitude')?$('gratitude').value:'',
    context:pendingNoteContext||undefined});
}
function saveNoteDraftFromSheet(){
  storeNoteDraft({verse:$('sheetVerse')?$('sheetVerse').value:'',verseText:noteSheetVerseText||'',
    reflection:$('sheetReflection')?$('sheetReflection').value:'',
    resolution:$('sheetResolution')?$('sheetResolution').value:'',
    gratitude:$('sheetGratitude')?$('sheetGratitude').value:'',
    context:noteSheetContext||undefined});
  const el=$('noteSheetDraft');
  if(el) el.textContent='작성 내용이 이 기기에 임시 저장됐습니다.';
}
function noteDraftInput(el){
  if(el&&el.id&&el.id.indexOf('sheet')===0) saveNoteDraftFromSheet();
  else saveNoteDraftFromForm();
}
function restoreNoteDraft(){
  const d=loadNoteDraft(); if(!d) return;
  const has=[d.reflection,d.resolution,d.gratitude].some(function(v){return String(v||'').trim();});
  if(!has&&!String(d.verse||'').trim()) return;
  if($('verse')&&d.verse) $('verse').value=d.verse;
  noteVerseText=d.verseText||'';
  if(noteVerseText&&$('noteVersePreview')) $('noteVersePreview').textContent=(d.verse?d.verse+'\n':'')+noteVerseText;
  if($('reflection')) $('reflection').value=d.reflection||'';
  if($('resolution')) $('resolution').value=d.resolution||'';
  if($('gratitude')) $('gratitude').value=d.gratitude||'';
  if(d.context&&typeof d.context==='object') pendingNoteContext=d.context;
  const hint=$('noteDraftHint');
  if(hint){ hint.textContent='작성 중이던 내용을 불러왔습니다. 저장하면 임시 저장은 지워집니다.'; hint.classList.remove('hidden'); }
}
function openNoteSheet(opts){
  opts=opts||{};
  const d=loadNoteDraft()||{};
  noteSheetContext=opts.context||d.context||null;
  noteSheetVerseText=opts.verseText||d.verseText||'';
  if($('sheetVerse')) $('sheetVerse').value=opts.verse||d.verse||'';
  if($('sheetReflection')) $('sheetReflection').value=d.reflection||'';
  if($('sheetResolution')) $('sheetResolution').value=d.resolution||'';
  if($('sheetGratitude')) $('sheetGratitude').value=d.gratitude||'';
  const prev=$('sheetVersePreview');
  if(prev){
    if(noteSheetVerseText){ prev.textContent=noteSheetVerseText; prev.classList.remove('hidden'); }
    else { prev.textContent=''; prev.classList.add('hidden'); }
  }
  const hint=$('noteSheetHint');
  const hintText=opts.hint||noteContextHintText(noteSheetContext);
  if(hint){
    if(hintText){ hint.textContent=hintText; hint.classList.remove('hidden'); }
    else { hint.textContent=''; hint.classList.add('hidden'); }
  }
  const title=$('noteSheetTitle');
  if(title) title.textContent=noteSheetContext?(((typeof notesDomain!=='undefined'&&notesDomain.PROGRAM_LABELS[noteSheetContext.programId])||'일반 기록')+' '+((typeof notesDomain!=='undefined'&&notesDomain.TYPE_LABELS[noteSheetContext.recordType])||'묵상노트')):'묵상노트';
  const bd=$('noteSheetBackdrop'); if(!bd) return;
  noteSheetPreviousOverflow=document.body.style.overflow;
  document.body.style.overflow='hidden';
  bd.classList.remove('hidden'); bd.setAttribute('aria-hidden','false');
  fitNoteSheetToViewport();
  const first=$('sheetReflection'); if(first) first.focus();
}
function openSelectedNoteSheet(){
  const nums=[...selectSel].sort((a,b)=>a-b);
  if(!nums.length){ toast('구절을 먼저 선택해 주세요.'); return; }
  const chosen=currentVerses.filter(function(v){return nums.includes(v.n);});
  const ref=verseRefLabel(selectedBook,selectedChapter,nums);
  const body=chosen.map(function(v){return v.n+'. '+stripFootnotes(v.text);}).join('\n');
  clearSelectMode();
  const ctx=noteReadingContext;
  const inRange=noteContextInRange(ctx);
  const planCtx=(typeof currentPlanNoteContext==='function')?currentPlanNoteContext('pilgrim-diary'):null;
  const sheetCtx=inRange?{...ctx,recordType:'meditation-note'}:
    (planCtx||(typeof generalNoteContext==='function'?generalNoteContext('meditation-note'):{programId:'general',recordType:'meditation-note'}));
  openNoteSheet({verse:ref,verseText:body,context:sheetCtx});
}
function closeNoteSheet(){
  const bd=$('noteSheetBackdrop'); if(!bd||bd.classList.contains('hidden')) return;
  saveNoteDraftFromSheet();
  bd.classList.add('hidden'); bd.setAttribute('aria-hidden','true');
  bd.style.height=''; bd.style.top=''; bd.style.bottom='';
  document.body.style.overflow=noteSheetPreviousOverflow;
}
function saveNoteSheet(){
  const refl=$('sheetReflection').value.trim(), res=$('sheetResolution').value.trim(), grat=$('sheetGratitude').value.trim();
  if(!refl&&!res&&!grat){ toast('묵상 내용을 입력해 주세요.'); $('sheetReflection').focus(); return; }
  const ctx=noteSheetContext||(typeof generalNoteContext==='function'?generalNoteContext('meditation-note'):{programId:'general',recordType:'meditation-note'});
  addNote({kind:'note',verse:$('sheetVerse').value.trim(),verseText:noteSheetVerseText||'',
    reflection:refl,resolution:res,gratitude:grat,context:ctx});
  noteSheetContext=null; noteSheetVerseText='';
  clearNoteDraft();
  ['sheetVerse','sheetReflection','sheetResolution','sheetGratitude','verse','reflection','resolution','gratitude']
    .forEach(function(id){ if($(id)) $(id).value=''; });
  noteVerseText=''; pendingNoteContext=null;
  if($('noteVersePreview')) $('noteVersePreview').textContent='아직 선택한 성경 구절이 없습니다.';
  if($('noteDraftHint')) $('noteDraftHint').classList.add('hidden');
  if($('noteContextHint')){ $('noteContextHint').textContent=''; $('noteContextHint').classList.add('hidden'); }
  const bd=$('noteSheetBackdrop');
  if(bd){ bd.classList.add('hidden'); bd.setAttribute('aria-hidden','true'); bd.style.height=''; bd.style.top=''; bd.style.bottom=''; }
  document.body.style.overflow=noteSheetPreviousOverflow;
  try{ if(typeof refreshNoteViews==='function') refreshNoteViews(); else renderNotes(); }catch(e){}
  if(ctx&&ctx.programId==='program40'&&typeof renderProgram40==='function'){
    try{ renderProgram40(); }catch(e){}
  }
  try{
    if(ctx&&(ctx.programId==='malssumgil'||ctx.programId==='chrono')&&
       typeof currentViewId!=='undefined'&&currentViewId==='programEntry'&&
       typeof navCurrentSub!=='undefined'&&navCurrentSub&&navCurrentSub.kind==='week'&&
       typeof renderPilgrimWeekBody==='function'){
      renderPilgrimWeekBody(navCurrentSub.program,navCurrentSub.week||1);
    }
  }catch(e){}
  toast(noteSaveToast(ctx));
}
/* v193: 키보드가 올라오면 보이는 화면(visualViewport)에 맞춰
 * 시트 바탕 높이를 줄여 입력칸과 저장 버튼이 키보드 위에 남게 한다. */
function fitNoteSheetToViewport(){
  const bd=$('noteSheetBackdrop');
  if(!bd||bd.classList.contains('hidden')) return;
  const vv=window.visualViewport;
  if(vv){ bd.style.height=vv.height+'px'; bd.style.top=vv.offsetTop+'px'; bd.style.bottom='auto'; }
  else { bd.style.height=''; bd.style.top=''; bd.style.bottom=''; }
}
try{
  if(window.visualViewport){
    window.visualViewport.addEventListener('resize',fitNoteSheetToViewport);
    window.visualViewport.addEventListener('scroll',fitNoteSheetToViewport);
  }
  const sheetBd=$('noteSheetBackdrop');
  if(sheetBd) sheetBd.addEventListener('focusin',function(e){
    const t=e.target;
    setTimeout(function(){ try{ t.scrollIntoView({block:'center'}); }catch(err){} },250);
  });
}catch(e){}
try{ restoreNoteDraft(); }catch(e){}

function writeTodayNote(){
  const context=(typeof todayNoteContext==='function')
    ? todayNoteContext('verse-meditation')
    : {programId:'today',recordType:'verse-meditation'};
  pendingNoteContext=context;
  openNoteSheet({context:context,hint:'오늘의 말씀 · 구절 묵상으로 저장됩니다.'});
}
