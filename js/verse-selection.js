/* verse-selection.js — 성경 구절 선택 모드·선택 바
 * 7단계: 구절 선택 진입 버튼(도구줄)은 없앴다. toggleSelectMode 함수는
 * E2E(test/ui-smoke.spec.js)가 복사 기능을 직접 구동할 때 쓰므로 둔다. */
'use strict';

function clearSelectMode(){selectSel.clear();selectMode=false;noteVerseTarget='';if($('noteVerseDoneBtn'))$('noteVerseDoneBtn').classList.add('hidden');if($('selectBar')){$('selectBar').classList.add('hidden');$('selectBar').classList.remove('diary-mode');}if($('selectHint'))$('selectHint').classList.add('hidden');document.body.classList.remove('verse-select-mode');renderChapter()}

function toggleSelectMode(force){
  selectMode=typeof force==='boolean'?force:!selectMode;selectSel.clear();
  copySel.clear();
  document.body.classList.toggle('verse-select-mode',selectMode);
  $('selectBar')?.classList.toggle('hidden',!selectMode);
  $('selectHint')?.classList.toggle('hidden',!selectMode);
  updateSelectBar();renderChapter();
}

function toggleSelectVerse(n){if(selectSel.has(n))selectSel.delete(n);else selectSel.add(n);updateSelectBar();renderChapter()}

function updateSelectBar(){if($('selectCount'))$('selectCount').textContent=selectSel.size+'절 선택';}

function toggleVerse(v){const key=verseKey(selectedBook,selectedChapter);if(activeReadPlanId)togglePlanVerse(activeReadPlanId,key,v);else{const arr=verseRead[key]||[];verseRead[key]=arr.includes(v)?arr.filter(x=>x!==v):[...arr,v].sort((a,b)=>a-b);if(currentVerses.length&&verseRead[key].length===currentVerses.length)chapterRead[key]=true;else if(verseRead[key].length<currentVerses.length)chapterRead[key]=false;saveVerseData()}renderChapter()}
