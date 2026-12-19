/* notes.js — 구절 선택·복사 · 말씀의 길 노트 */
'use strict';
const notesDomain = window.LogosNotesDomain;
// ===== 구절 선택 및 복사 =====
const copySel=new Set();
let selectMode=false;const selectSel=new Set();
function toast(msg,ms){
  let el=$('toast');
  if(!el){ el=document.createElement('div'); el.id='toast'; el.className='toast'; document.body.appendChild(el); }
  el.textContent=msg; el.classList.add('show');
  clearTimeout(toast._t); toast._t=setTimeout(()=>el.classList.remove('show'),ms||2200);
}
function selectAllVerses(){
  if(selectSel.size===currentVerses.length) selectSel.clear();
  else currentVerses.forEach(v=>selectSel.add(v.n));
  copySel.clear();selectSel.forEach(n=>copySel.add(n));updateSelectBar();renderChapter();
}
/** [1,2,3,5] -> "1-3.5" */
function verseRuns(nums){
  const a=[...nums].sort((x,y)=>x-y), out=[];
  let s0=a[0], p0=a[0];
  for(let i=1;i<=a.length;i++){
    if(a[i]===p0+1){ p0=a[i]; continue; }
    out.push(s0===p0?String(s0):s0+'-'+p0);
    s0=a[i]; p0=a[i];
  }
  return out.join('.');
}
function verseRefLabel(bi,ch,nums){
  return books[bi][0]+' '+ch+(nums&&nums.length?','+verseRuns(nums):'');
}
function stripFootnotes(t){
  return String(t||'').replace(/(\d{1,3})\)/g,(m,d,off,str)=>{
    const p=str[off-1];
    if(!p||/[\s(\d]/.test(p)) return m;
    return '';
  }).replace(/\s{2,}/g,' ').trim();
}
function selectedVerseList(){
  const chosen=selectMode?selectSel:copySel;return currentVerses.filter(v=>chosen.has(v.n));
}
function buildVerseCopyText(withNums){
  const list=selectedVerseList();
  if(!list.length) return '';
  const nums=list.map(v=>v.n);
  const lines=list.map(v=>(withNums?v.n+' ':'')+stripFootnotes(v.text));
  return verseRefLabel(selectedBook,selectedChapter,nums)+'\n'+
    (withNums?lines.join('\n'):lines.join(' '))+'\n(한국천주교주교회의 성경)';
}
async function copyText(text){
  try{
    if(navigator.clipboard&&window.isSecureContext){ await navigator.clipboard.writeText(text); return true; }
  }catch(e){}
  try{
    const ta=document.createElement('textarea');
    ta.value=text; ta.style.cssText='position:fixed;left:-9999px;top:0';
    document.body.appendChild(ta); ta.select();
    const ok=document.execCommand('copy'); ta.remove(); return ok;
  }catch(e){ return false; }
}
/* v161: 복사 버튼을 공유로 바꿨다. 기기 공유 창을 먼저 열고, 공유가
 * 안 되는 환경에서는 클립보드에 복사해 저장할 수 있게 한다. */
async function doCopyVerses(){
  copySel.clear();selectSel.forEach(n=>copySel.add(n));
  if(!selectSel.size){ toast('공유할 절을 먼저 선택해 주세요.'); return; }
  const withNums=!$('copyNums')||$('copyNums').checked;
  const text=buildVerseCopyText(withNums);
  if(navigator.share){
    try{ await navigator.share({text:text}); return; }
    catch(e){ if(e&&e.name==='AbortError') return; }
  }
  const ok=await copyText(text);
  toast(ok?(selectSel.size+'절을 복사했습니다. 붙여 넣어 저장·공유해 주세요.'):'공유에 실패했습니다. 브라우저 설정을 확인해 주세요.');
}


// ===== [확장 3] 한 줄 기록 · 말씀의 길 노트 편집/검색/정렬 =====
function newNoteId(){ return 'n'+Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
function persistNotes(){ store.notes=JSON.stringify(notes); }
function normalizeNotes(){
  let changed=false;
  const used=new Set();
  notes.forEach((n,i)=>{
    if(!n||typeof n!=='object') return;
    if(!n.id||used.has(n.id)){ n.id=newNoteId()+i.toString(36); changed=true; }
    used.add(n.id);
    if(!n.created){ n.created=(n.date||ymdLocal(new Date()))+'T00:00:00'; changed=true; }
    if(!n.updated){ n.updated=n.created; changed=true; }
  });
  if(changed) persistNotes();
}
/* v190(1-A): 프로그램 출처 메타정보. 기존 기록에는 없고, 새 기록에만
 * context로 더한다. 기록 ID와 기존 필드는 그대로 둔다. */
function noteContextLabel(n){
  const pid=notesDomain.noteProgramId(n);
  const type=notesDomain.noteRecordType(n);
  const parts=[notesDomain.PROGRAM_LABELS[pid],notesDomain.TYPE_LABELS[type]];
  const c=n&&n.context;
  if(c&&c.programId==='program40'&&c.week&&c.day){
    const dayName=(typeof Program40!=='undefined'&&Program40.dayNameOf)?Program40.dayNameOf(c.day):'';
    parts.push('제'+c.week+'주 '+(dayName||(c.day+'일차')));
    if(c.range) parts.push(c.range);
  }else if(c&&c.week&&c.day){
    parts.push('제'+c.week+'주 '+(c.dayName||(c.day+'일차')));
    if(c.range) parts.push(c.range);
  }else if(c&&c.range){
    parts.push(c.range);
  }
  return parts.filter(Boolean).join(' · ');
}
function generalNoteContext(recordType){
  return {programId:'general',recordType:recordType||'meditation-note'};
}
function todayNoteContext(recordType){
  return {programId:'today',recordType:recordType||'verse-meditation'};
}
function planNoteContext(plan,recordType){
  if(!plan) return generalNoteContext(recordType);
  return {
    programId:(typeof planProgramId==='function'?planProgramId(plan):'malssumgil'),
    recordType:recordType||'pilgrim-diary',
    planId:plan.id,
    runId:plan.id
  };
}
function currentPlanNoteContext(recordType){
  let plan=null;
  try{
    if(typeof activeReadPlanId!=='undefined'&&activeReadPlanId&&typeof savedPlans!=='undefined'){
      plan=savedPlans.find(function(p){return p.id===activeReadPlanId;})||null;
    }
    if(!plan&&typeof getActivePlan==='function') plan=getActivePlan();
  }catch(e){}
  return plan?planNoteContext(plan,recordType):null;
}
function assignNoteSource(id,programId){
  const n=notes.find(function(x){return x.id===id;});
  if(!n||!programId) return;
  const type=notesDomain.noteRecordType(n);
  const context={programId:programId,recordType:type};
  try{
    if(programId==='malssumgil'||programId==='chrono'){
      const plan=(typeof getSavedPlan==='function')?getSavedPlan(programId):null;
      if(plan&&(typeof planProgramId!=='function'||planProgramId(plan)===programId)){
        context.planId=plan.id; context.runId=plan.id;
      }
    }else if(programId==='program40'&&typeof program40State==='function'){
      context.runId=program40State().runId||'legacy-program40';
    }
  }catch(e){}
  n.context=context;
  n.updated=new Date().toISOString();
  persistNotes(); renderNotes();
  try{ toast('기록 출처를 지정했습니다.'); }catch(e){}
}
function addNote(o){
  const nowIso=new Date().toISOString();
  const kind=(o.kind==='line'?'verse':(o.kind || (o.resolution ? 'note' : 'verse')));
  const n={
    id:newNoteId(), date:o.date||ymdLocal(new Date()), time:o.time||'', verse:o.verse||'',
    verseText:o.verseText||'',
    reflection:o.reflection||'', resolution:o.resolution||'', gratitude:o.gratitude||'',
    kind:kind,
    created:nowIso, updated:nowIso
  };
  if(o.context&&typeof o.context==='object'&&!Array.isArray(o.context)) n.context=o.context;
  notes.unshift(n); persistNotes();
  
  try{renderCompletedPlans()}catch(e){}
  return n;
}
function fmtDay(ds){
  const d=new Date((ds||'')+'T00:00:00');
  if(isNaN(d.getTime())) return '날짜 없음';
  return d.getFullYear()+'.'+(d.getMonth()+1)+'.'+d.getDate()+' ('+'일월화수목금토'[d.getDay()]+')';
}
function lastReadLabel(){
  const p=getActivePlan();
  const lr=p&&lastReadByPlan[p.id];
  return lr?chLabel(lr.book,lr.chapter):'';
}
function noteStreak(){
  const days=new Set(notes.map(n=>n.date).filter(Boolean));
  const d=new Date(); d.setHours(0,0,0,0);
  if(!days.has(ymdLocal(d))) d.setDate(d.getDate()-1);
  let count=0;
  while(days.has(ymdLocal(d))){ count++; d.setDate(d.getDate()-1); }
  return count;
}
/* v163: 구절 묵상 별도 카드는 기록 확인 탭으로 합쳤다. */
/* v163: 기록 확인은 종류별 탭으로 각각 본다. 기본은 순례 일기.
 * v193: 40주간 묵상 탭을 따로 두어 순례 일기와 섞이지 않게 한다. */
let noteFilter='all', noteProgramFilter='all', noteTypeFilter='all', noteEditId=null;
function setNoteFilters(program,type){
  noteProgramFilter=['malssumgil','chrono','program40'].includes(program)?program:'all';
  noteTypeFilter='all';
  noteFilter='all';
  document.querySelectorAll('#noteProgramChips .program40-top-item').forEach(b=>{
    const on=b.dataset.f===noteProgramFilter;
    b.classList.toggle('on',on);
    if(on) b.setAttribute('aria-current','page');
    else b.removeAttribute('aria-current');
  });
  renderNotes();
}
function setNoteFilter(f){ setNoteFilters(f||'all','all'); }
function setNoteProgramFilter(f){ setNoteFilters(f||'all','all'); }
function programRecordsList(id,type){
  let runId='';
  try{
    if(id==='malssumgil'||id==='chrono'){
      const plan=(typeof getSavedPlan==='function')?getSavedPlan(id):null;
      if(plan&&(typeof planProgramId!=='function'||planProgramId(plan)===id)) runId=plan.id;
      else{
        const done=(typeof completedPlans!=='undefined'&&Array.isArray(completedPlans))
          ? completedPlans.filter(function(p){return (typeof planProgramId==='function'?planProgramId(p):'malssumgil')===id;}) : [];
        if(done.length) runId=done[done.length-1].id;
      }
      if(!runId) return [];
    }else if(id==='program40'&&typeof program40State==='function'){
      runId=program40State().runId||'legacy-program40';
    }
  }catch(e){}
  return notesDomain.filterAndSortNotes(notes,{program:id,type:type||'all',runId:runId,sort:'new'});
}
function noteIsEditing(id){ return noteEditId===id; }
function programRecordCardHtml(n){ return noteIsEditing(n.id)?noteEditHtml(n):noteViewHtml(n,true); }
function noteViewHtml(n,showActions){
  return '<div class="card mb-8"><div class="row-between-start"><div class="min-w-0">'+
    (n.verse?'<b>'+safe(n.verse)+'</b>':'<span class="muted small">구절 없음</span>')+
    (n.verseText&&n.verseText!==n.verse?'<div class="notice small pre-wrap-mt-6"><b>성경 본문</b><div class="mt-4">'+safe(n.verseText)+'</div></div>':'')+
    (noteContextLabel(n)?'<div class="small muted mt-7">'+safe(noteContextLabel(n))+'</div>':'')+
    (n.time?'<div class="small muted mt-7">'+safe(n.time)+'</div>':'')+'<p class="pre-wrap-m-4-6">'+safe(n.reflection)+'</p>'+
    (n.resolution?'<div class="small pre-wrap-muted"><b>말씀 살기</b><div class="mt-3">'+safe(n.resolution)+'</div></div>':'')+
    (n.gratitude?'<div class="small pre-wrap-muted"><b>오늘의 감사</b><div class="mt-3">'+safe(n.gratitude)+'</div></div>':'')+
    '</div>'+(showActions===false?'':'<div class="note-actions stack-gap-6">'+
    (notesDomain.noteProgramId(n)==='legacy'
      ? '<label class="small">출처 지정 <select data-change="assignNoteSource" data-arg="'+n.id+'" aria-label="기존 기록 출처 지정"><option value="">선택</option><option value="malssumgil">말씀의 길</option><option value="chrono">연대순 통독</option><option value="program40">성경통독 40주간</option><option value="today">오늘의 말씀</option><option value="general">일반 기록</option></select></label>'
      : '')+
    '<button type="button" class="alt note-btn" data-action="startEditNote" data-arg="'+n.id+'">수정</button>'+
    '<button type="button" class="alt note-btn" data-action="openCard" data-card-type="note" data-arg="'+n.id+'">카드</button>'+
    '<button type="button" class="alt note-btn note-btn-danger" data-action="deleteNote" data-arg="'+n.id+'">삭제</button></div>')+'</div></div>';
}
function noteEditHtml(n){
  return '<div class="card border-gold-mb-8">'+
    '<label class="small">날짜 <input type="date" id="ne_date" value="'+safe(n.date)+'"></label>'+
    '<label class="small ml-8">시간 <input type="time" id="ne_time" value="'+safe(n.time||'')+'"></label>'+
    '<p class="mt-8"><input id="ne_verse" aria-label="성경 구절" value="'+safe(n.verse)+'" placeholder="성경 구절" class="w-full"></p>'+
    '<textarea id="ne_ref" aria-label="이유와 느낌 · 기도와 묵상" placeholder="이유와 느낌 · 기도와 묵상">'+safe(n.reflection)+'</textarea>'+
    '<textarea id="ne_res" aria-label="말씀 살기" placeholder="말씀 살기" class="mt-8">'+safe(n.resolution)+'</textarea>'+
    '<textarea id="ne_grat" aria-label="오늘의 감사" placeholder="오늘의 감사" class="mt-8">'+safe(n.gratitude||'')+'</textarea>'+
    '<div class="row mt-8"><button type="button" data-action="saveEditNote" data-arg="'+n.id+'">저장</button><button type="button" class="alt" data-action="cancelEditNote">취소</button></div></div>';
}
function refreshNoteViews(){
  try{ renderNotes(); }catch(e){}
  try{
    if(typeof currentViewId!=='undefined'&&currentViewId==='programEntry'&&
       typeof currentProgramRecordsId!=='undefined'&&currentProgramRecordsId&&
       typeof renderProgramRecordsBody==='function'){
      renderProgramRecordsBody(currentProgramRecordsId,
        (typeof programRecordTypeFilter!=='undefined'?programRecordTypeFilter:'all'));
    }
  }catch(e){}
  try{
    if(typeof currentViewId!=='undefined'&&currentViewId==='programEntry'&&
       typeof navCurrentSub!=='undefined'&&navCurrentSub&&navCurrentSub.kind==='week'&&
       typeof renderPilgrimWeekBody==='function'){
      renderPilgrimWeekBody(navCurrentSub.program,navCurrentSub.week||1);
    }
  }catch(e){}
  try{
    if(typeof currentViewId!=='undefined'&&currentViewId==='program40'&&
       typeof program40View!=='undefined'&&(program40View.mode==='notes'||program40View.mode==='week')&&
       typeof renderProgram40==='function') renderProgram40();
  }catch(e){}
}
function renderNotes(){
  const host=$('noteList'); if(!host) return;
  const q=(($('noteSearch')&&$('noteSearch').value)||'').trim().toLowerCase();
  const sort=$('noteSort')?$('noteSort').value:'new';
  const list=notesDomain.filterAndSortNotes(notes,{program:noteProgramFilter,type:noteTypeFilter,query:q,sort});
  if($('noteCount')) $('noteCount').textContent='('+list.length+')';
  if(!notes.length){ host.innerHTML='<p class="muted">저장된 기록이 없습니다.</p>'; return; }
  if(!list.length){ host.innerHTML='<p class="muted">조건에 맞는 기록이 없습니다.</p>'; return; }
  let html='', lastDay=null;
  for(const n of list){
    if(sort!=='upd'&&n.date!==lastDay){ html+='<div class="noteday">'+safe(fmtDay(n.date))+'</div>'; lastDay=n.date; }
    html+=(noteEditId===n.id)?noteEditHtml(n):noteViewHtml(n);
  }
  host.innerHTML=html;
}
function startEditNote(id){ noteEditId=id; refreshNoteViews(); }
function cancelEditNote(){ noteEditId=null; refreshNoteViews(); }
function saveEditNote(id){
  const n=notes.find(x=>x.id===id); if(!n) return;
  const refl=$('ne_ref').value.trim(), res=$('ne_res').value.trim(), grat=$('ne_grat').value.trim();
  if(!refl&&!res&&!grat){ toast('내용을 입력해 주세요.'); return; }
  n.date=$('ne_date').value||n.date; n.time=$('ne_time').value||''; n.verse=$('ne_verse').value.trim();
  n.reflection=refl; n.resolution=res; n.gratitude=grat; n.updated=new Date().toISOString();
  noteEditId=null; persistNotes(); refreshNoteViews();
  toast('수정했습니다.');
}
async function deleteNote(id){
  const i=notes.findIndex(x=>x.id===id);
  if(i<0) return;
  const n=notes[i];
  if(!(await appConfirm((n.date||'')+' 묵상을 삭제할까요?','묵상 삭제'))) return;
  notes.splice(i,1);
  if(noteEditId===id) noteEditId=null;
  persistNotes(); refreshNoteViews();
  if(typeof stats==='function') try{stats()}catch(e){}
}
