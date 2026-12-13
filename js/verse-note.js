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

function openSelectedVerseNote(){const nums=[...selectSel].sort((a,b)=>a-b);if(!nums.length){toast('구절을 먼저 선택해 주세요.');return}if(noteVerseTarget==='today'){const chosen=currentVerses.filter(v=>nums.includes(v.n));const ref=verseRefLabel(selectedBook,selectedChapter,nums);const body=chosen.map(v=>v.n+'. '+stripFootnotes(v.text)).join('\n');$('verse').value=ref;noteVerseText=body;if($('noteVersePreview'))$('noteVersePreview').textContent=ref+'\n'+body;noteVerseTarget='';const done=$('noteVerseDoneBtn');if(done)done.classList.add('hidden');clearSelectMode();view('notes');toast('순례 일기에 성경 구절을 적용했습니다.');return}noteVerseTarget='verse';openVerseNote(nums);}

function openSelectedVerseCard(){const nums=[...selectSel].sort((a,b)=>a-b);if(!nums.length){toast('구절을 먼저 선택해 주세요.');return}copySel.clear();nums.forEach(n=>copySel.add(n));openCard({type:'verse'});}

function chooseVerseForNote(){noteVerseTarget='today';view('read');if(typeof toggleSelectMode==='function')toggleSelectMode(true);const done=$('noteVerseDoneBtn');if(done)done.classList.remove('hidden');const bar=$('selectBar');if(bar)bar.classList.add('diary-mode');const t=$('bibleText');if(t&&typeof t.scrollIntoView==='function')t.scrollIntoView({block:'start'});toast('구절을 선택한 뒤 선택 완료를 눌러 주세요.');}

let noteVerseTarget='', noteVerseText='';
/* v190(1-A): 프로그램에서 일기 쓰기로 들어온 경우의 출처. 저장할 때
 * 기록에 함께 넣고 비운다. 화면 안내(noteContextHint)로 사용자에게 보인다. */
let pendingNoteContext=null;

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
  addNote({verse:ref, verseText:body, reflection:text, kind:'verse'});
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
  addNote({kind:'note',date:$('ndate').value, time:$('ntime').value, verse:$('verse').value.trim(),verseText:noteVerseText||'',reflection:refl,resolution:res,gratitude:grat,context:pendingNoteContext||undefined});
  pendingNoteContext=null;
  if($('noteContextHint')){ $('noteContextHint').textContent=''; $('noteContextHint').classList.add('hidden'); }
  noteVerseText=''; if($('noteVersePreview'))$('noteVersePreview').textContent='아직 선택한 성경 구절이 없습니다.';
  $('verse').value=$('reflection').value=$('resolution').value=$('gratitude').value=''; if($('ntime'))$('ntime').value='';
  renderNotes(); toast('묵상을 저장했습니다.');
}
