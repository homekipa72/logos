/* verse-shelf.js — 구절 보관함(책갈피·밑줄·메모) 저장·표시 */

'use strict';

/* read-scroll-pos */

function addVerseShelf(type,nums,text=''){const now=new Date().toISOString(),ref=verseRefLabel(selectedBook,selectedChapter,nums);const existing=verseShelf.find(x=>x.type===type&&x.book===books[selectedBook][3]&&x.chapter===selectedChapter&&JSON.stringify(x.verses)===JSON.stringify(nums));if(existing){existing.updatedAt=now;if(text)existing.text=text}else verseShelf.unshift({id:'v'+Date.now()+Math.random().toString(36).slice(2,7),type,book:books[selectedBook][3],bookIndex:selectedBook,chapter:selectedChapter,verses:[...nums],reference:ref,text,createdAt:now,updatedAt:now});persistVerseShelf();renderVerseShelf();toast(type==='bookmark'?'책갈피를 저장했습니다.':type==='highlight'?'밑줄을 저장했습니다.':'메모를 저장했습니다.')}

function saveSelectedShelf(type){const nums=[...selectSel].sort((a,b)=>a-b);if(!nums.length){toast('먼저 절을 선택해 주세요.');return}let text='';if(type==='note'){text=prompt('이 구절에 남길 메모를 입력하세요.')||'';if(!text)return}addVerseShelf(type,nums,text);clearSelectMode()}

/* 6단계: 구절 보관함 화면을 정리한다. 보관함 목록을 그리던 이 함수는
 * 그릴 화면이 없어졌으므로 아무것도 하지 않는다. 저장 함수(addVerseShelf·
 * saveSelectedShelf·deleteShelfRecord·persistVerseShelf)와 보관 기록 데이터
 * (verseShelf_v1)는 그대로 둔다. navigation.js와 app.js가 이름으로 부르므로
 * 함수 자체는 남긴다. */
function renderVerseShelf(){}

function deleteShelfRecord(id){verseShelf=verseShelf.filter(x=>x.id!==id);persistVerseShelf();renderVerseShelf()}
