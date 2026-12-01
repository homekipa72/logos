/* notes.js — 구절 선택·복사 · 묵상 노트 */
'use strict';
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
async function doCopyVerses(){
  copySel.clear();selectSel.forEach(n=>copySel.add(n));
  if(!selectSel.size){ toast('복사할 절을 먼저 선택해 주세요.'); return; }
  const withNums=!$('copyNums')||$('copyNums').checked;
  const text=buildVerseCopyText(withNums);
  const ok=await copyText(text);
  toast(ok?(selectSel.size+'절을 복사했습니다.'):'복사에 실패했습니다. 브라우저 설정을 확인해 주세요.');
}


// ===== [확장 3] 한 줄 기록 · 묵상 노트 편집/검색/정렬 =====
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
function addNote(o){
  const nowIso=new Date().toISOString();
  const kind=(o.kind==='line'?'verse':(o.kind || (o.resolution ? 'note' : 'verse')));
  const n={
    id:newNoteId(), date:o.date||ymdLocal(new Date()), verse:o.verse||'',
    verseText:o.verseText||'',
    reflection:o.reflection||'', resolution:o.resolution||'',
    kind:kind,
    created:nowIso, updated:nowIso
  };
  notes.unshift(n); persistNotes();
  try{ renderVerseMeditations(); }catch(e){}
  try{renderCompletedPlans()}catch(e){}
  return n;
}
function isVerseMeditation(n){
  if(n&&(n.kind==='line'||n.kind==='verse')) return true; // 기존 line 기록도 구절 묵상으로 표시
  if(n&&n.kind==='note') return false;
  return !n.resolution && String(n.reflection||'').length<=140 && !/\n/.test(n.reflection||'');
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
function renderVerseMeditations(){
  const box=$('verseMeditationList'); if(!box) return;
  const entries=notes.filter(isVerseMeditation).slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||String(b.created||'').localeCompare(String(a.created||''))).slice(0,8);
  if(!entries.length){
    box.innerHTML='<p class="small muted" style="margin:0">아직 구절 묵상이 없습니다. 성경 읽기에서 구절을 선택하고 「구절 묵상」을 남겨 보세요.</p>';
    return;
  }
  box.innerHTML=entries.map(n=>'<article class="one-line-item" style="padding:10px 0;border-top:1px solid var(--line)">'+
    (n.verse?'<b class="one-line-ref">'+safe(n.verse)+'</b>':'')+
    (n.verseText&&n.verseText!==n.verse?'<div class="small" style="white-space:pre-wrap;margin-top:5px">'+safe(n.verseText)+'</div>':'')+
    '<div class="small muted" style="margin-top:7px">메모</div><div class="one-line-body" style="white-space:pre-wrap">'+safe(n.reflection||'')+'</div>'+
    '<div class="small muted" style="margin-top:5px">'+safe(n.date||'')+'</div></article>').join('');
}
let noteFilter='all', noteEditId=null;
function setNoteFilter(f){
  noteFilter=f;
  document.querySelectorAll('#noteChips .chip').forEach(b=>b.classList.toggle('on',b.dataset.f===f));
  renderNotes();
}
function noteViewHtml(n){
  return '<div class="card" style="margin:0 0 8px"><div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start"><div style="flex:1;min-width:0">'+
    (n.verse?'<b>'+safe(n.verse)+'</b>':'<span class="muted small">구절 없음</span>')+
    (n.verseText&&n.verseText!==n.verse?'<div class="notice small" style="white-space:pre-wrap;margin-top:6px"><b>성경 본문</b><div style="margin-top:4px">'+safe(n.verseText)+'</div></div>':'')+
    '<div class="small muted" style="margin-top:7px">'+(isVerseMeditation(n)?'메모 · 구절 묵상':'묵상')+'</div><p style="white-space:pre-wrap;margin:4px 0 6px">'+safe(n.reflection)+'</p>'+
    (n.resolution?'<div class="small" style="white-space:pre-wrap;color:#5b6570"><b>실천 다짐</b><div style="margin-top:3px">'+safe(n.resolution)+'</div></div>':'')+
    '</div><div class="note-actions" style="display:flex;flex-direction:column;gap:6px;flex-shrink:0">'+
    '<button type="button" class="alt note-btn" data-action="startEditNote" data-arg="'+n.id+'">수정</button>'+
    '<button type="button" class="alt note-btn" data-action="openCard" data-card-type="note" data-arg="'+n.id+'">카드</button>'+
    '<button type="button" class="alt note-btn note-btn-danger" data-action="deleteNote" data-arg="'+n.id+'">삭제</button>'+
    '</div></div></div>';
}
function noteEditHtml(n){
  return '<div class="card" style="margin:0 0 8px;border-color:var(--gold)">'+
    '<label class="small">날짜 <input type="date" id="ne_date" value="'+safe(n.date)+'"></label>'+
    '<p style="margin:8px 0"><input id="ne_verse" value="'+safe(n.verse)+'" placeholder="성경 구절" style="width:100%"></p>'+
    '<textarea id="ne_ref" placeholder="말씀과 묵상">'+safe(n.reflection)+'</textarea>'+
    '<textarea id="ne_res" placeholder="실천 다짐" style="margin-top:8px">'+safe(n.resolution)+'</textarea>'+
    '<div class="row" style="margin-top:8px"><button type="button" data-action="saveEditNote" data-arg="'+n.id+'">저장</button><button type="button" class="alt" data-action="cancelEditNote">취소</button></div></div>';
}
function renderNotes(){
  const host=$('noteList'); if(!host) return;
  const q=(($('noteSearch')&&$('noteSearch').value)||'').trim().toLowerCase();
  const sort=$('noteSort')?$('noteSort').value:'new';
  let list=notes.filter(n=>{
    if(noteFilter==='verse'&&!isVerseMeditation(n)) return false;
    if(noteFilter==='note'&&isVerseMeditation(n)) return false;
    if(!q) return true;
    return [n.verse,n.verseText,n.reflection,n.resolution,n.date].join(' ').toLowerCase().includes(q);
  });
  const byDate=(a,b)=>String(b.date||'').localeCompare(String(a.date||''))||String(b.created||'').localeCompare(String(a.created||''));
  if(sort==='upd') list.sort((a,b)=>String(b.updated||'').localeCompare(String(a.updated||'')));
  else if(sort==='old') list.sort((a,b)=>-byDate(a,b));
  else list.sort(byDate);
  const shelfMatches=noteFilter==='all'?verseShelf.filter(x=>!q||[x.reference,x.text,x.book].join(' ').toLowerCase().includes(q)):[];
  if($('noteCount')) $('noteCount').textContent='('+(list.length+shelfMatches.length)+')';
  if(!notes.length&&!shelfMatches.length){ host.innerHTML='<p class="muted">저장된 기록이 없습니다.</p>'; return; }
  if(!list.length&&!shelfMatches.length){ host.innerHTML='<p class="muted">조건에 맞는 기록이 없습니다.</p>'; return; }
  let html='', lastDay=null;
  for(const n of list){
    if(sort!=='upd'&&n.date!==lastDay){ html+='<div class="noteday">'+safe(fmtDay(n.date))+'</div>'; lastDay=n.date; }
    html+=(noteEditId===n.id)?noteEditHtml(n):noteViewHtml(n);
  }
  if(noteFilter==='all'&&shelfMatches.length){
    html+='<div class="noteday">이전 구절 보관함에서 가져온 기록</div>';
    html+=shelfMatches.map(x=>'<article class="card" style="margin:0 0 8px"><b>'+safe(x.reference)+'</b><span class="small muted"> · '+safe(({bookmark:'책갈피',highlight:'밑줄',note:'메모'}[x.type]||'구절 기록'))+'</span>'+(x.text?'<p style="white-space:pre-wrap;margin:6px 0">'+safe(x.text)+'</p>':'')+'<div class="row"><button type="button" class="alt" data-action="openReading" data-book="'+Number(x.bookIndex)+'" data-chapter="'+Number(x.chapter)+'">본문 열기</button><button type="button" class="alt" data-action="deleteShelfRecord" data-arg="'+safe(x.id)+'">삭제</button></div></article>').join('');
  }
  host.innerHTML=html;
}
function startEditNote(id){ noteEditId=id; renderNotes(); }
function cancelEditNote(){ noteEditId=null; renderNotes(); }
function saveEditNote(id){
  const n=notes.find(x=>x.id===id); if(!n) return;
  const refl=$('ne_ref').value.trim(), res=$('ne_res').value.trim();
  if(!refl&&!res){ toast('내용을 입력해 주세요.'); return; }
  n.date=$('ne_date').value||n.date; n.verse=$('ne_verse').value.trim();
  n.reflection=refl; n.resolution=res; n.updated=new Date().toISOString();
  noteEditId=null; persistNotes(); renderNotes(); renderVerseMeditations();
  toast('수정했습니다.');
}
async function deleteNote(id){
  const i=notes.findIndex(x=>x.id===id);
  if(i<0) return;
  const n=notes[i];
  if(!(await appConfirm((n.date||'')+' 묵상을 삭제할까요?','묵상 삭제'))) return;
  notes.splice(i,1);
  persistNotes(); renderNotes(); renderVerseMeditations();
  if(typeof stats==='function') try{stats()}catch(e){}
}
