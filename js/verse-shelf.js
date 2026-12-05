/* verse-shelf.js — 구절 보관함(책갈피·밑줄·메모) 저장·표시 */

'use strict';

/* read-scroll-pos */

function addVerseShelf(type,nums,text=''){const now=new Date().toISOString(),ref=verseRefLabel(selectedBook,selectedChapter,nums);const existing=verseShelf.find(x=>x.type===type&&x.book===books[selectedBook][3]&&x.chapter===selectedChapter&&JSON.stringify(x.verses)===JSON.stringify(nums));if(existing){existing.updatedAt=now;if(text)existing.text=text}else verseShelf.unshift({id:'v'+Date.now()+Math.random().toString(36).slice(2,7),type,book:books[selectedBook][3],bookIndex:selectedBook,chapter:selectedChapter,verses:[...nums],reference:ref,text,createdAt:now,updatedAt:now});persistVerseShelf();renderVerseShelf();toast(type==='bookmark'?'책갈피를 저장했습니다.':type==='highlight'?'밑줄을 저장했습니다.':'메모를 저장했습니다.')}

function saveSelectedShelf(type){const nums=[...selectSel].sort((a,b)=>a-b);if(!nums.length){toast('먼저 절을 선택해 주세요.');return}let text='';if(type==='note'){text=prompt('이 구절에 남길 메모를 입력하세요.')||'';if(!text)return}addVerseShelf(type,nums,text);clearSelectMode()}

function renderVerseShelf(){const host=$('verseShelfList');if(!host)return;const q=($('verseShelfSearch')?.value||'').trim().toLowerCase(),type=$('verseShelfFilter')?.value||'all';const rows=verseShelf.filter(x=>(type==='all'||x.type===type)&&(!q||[x.reference,x.text,x.book].join(' ').toLowerCase().includes(q)));if($('verseShelfCount'))$('verseShelfCount').textContent='('+verseShelf.length+')';host.innerHTML=rows.length?rows.map(x=>'<article class="card"><b>'+safe(x.reference)+'</b><span class="small muted"> · '+({bookmark:'책갈피',highlight:'밑줄',note:'메모'}[x.type]||'기록')+'</span>'+(x.text?'<p class="small pre-wrap-m-6">'+safe(x.text)+'</p>':'')+'<div class="row"><button type="button" class="alt" data-action="openReading" data-book="'+Number(x.bookIndex)+'" data-chapter="'+Number(x.chapter)+'">본문 열기</button><button type="button" class="alt" data-action="deleteShelfRecord" data-arg="'+safe(x.id)+'">삭제</button></div></article>').join(''):'<p class="small muted">'+(verseShelf.length?'조건에 맞는 보관 기록이 없습니다.':'아직 저장한 구절이 없습니다. 성경 읽기에서 구절을 선택해 책갈피·밑줄·메모를 남겨 보세요.')+'</p>'}

function deleteShelfRecord(id){verseShelf=verseShelf.filter(x=>x.id!==id);persistVerseShelf();renderVerseShelf()}
