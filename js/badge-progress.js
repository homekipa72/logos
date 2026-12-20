/* badge-progress.js — 증표 상태·완독 판정·수여 */

'use strict';

let badgeTab='range';
let badgeView='all';
let badgeEra='all';
let certEra='all';
let badgeAwards={};
let badgeCompleteSnap={};
let certificateRecords={};
let recognitionTab='badges';
let albumProgramScope='all';
let albumOutside=true;
let currentBadgeShare=null;
let badgesStateReady=false;

function ensureBadgeState(){
  if(badgesStateReady) return;
  try{ badgeTab=store.badgeTab||'range'; }catch(e){ badgeTab='range'; }
  // 9단계: 증표함 보기(범위/전체/권별). 기본은 전체(지금까지 동작 그대로).
  // v152: '범위' 칩 삭제 — 저장된 범위 보기는 전체로 되돌린다.
  try{ badgeView=(store.badgeView==='book')?'book':'all'; }catch(e){ badgeView='all'; }
  try{ recognitionTab=normalizeRecognitionTab(store.recognitionTab||'badges'); }catch(e){ recognitionTab='badges'; }
  try{ badgeEra=(store.badgeEra&&CERT_ERAS.some(e=>e.id===store.badgeEra))?store.badgeEra:'all'; }catch(e){ badgeEra='all'; }
  try{ certEra=(store.certEra&&CERT_ERAS.some(e=>e.id===store.certEra))?store.certEra:'all'; }catch(e){ certEra='all'; }
  try{ badgeAwards=jget('badgeAwards_v1',{},isPlainObj); }catch(e){ badgeAwards={}; }
  try{ badgeCompleteSnap=jget('badgeCompleteSnap_v1',{},isPlainObj); }catch(e){ badgeCompleteSnap={}; }
  try{ certificateRecords=jget('pathCertificates_v1',{},isPlainObj); }catch(e){ certificateRecords={}; }
  let certificateCategoriesMigrated=false;
  Object.values(certificateRecords).forEach(r=>{ if(r&&r.defId){ const expected=certificateRecordCategory(r); if(r.category!==expected){ r.category=expected; certificateCategoriesMigrated=true; } } });
  // 인증서는 사용자가 「인증서 발급」을 누를 때만 생성한다.
  // 예전에 자동 이관된 pathCertificates_v1 기록은 그대로 유지한다.
  badgesStateReady=true;
  if(certificateCategoriesMigrated) saveBadgeState();
}

function isChapterDoneForBadge(bi,ch){
  return !!chapterRead[bi+':'+ch];
}

function booksFullyRead(from,to){
  for(let bi=from;bi<=to;bi++){
    const total=books[bi][2];
    for(let c=1;c<=total;c++) if(!isChapterDoneForBadge(bi,c)) return false;
  }
  return true;
}

function chronoFullyRead(){
  if(typeof chronoRanges==='undefined'||!chronoRanges||!chronoRanges.length) return false;
  for(const r of chronoRanges){
    const bi=r[0], from=r[1], to=r[2];
    for(let c=from;c<=to;c++) if(!isChapterDoneForBadge(bi,c)) return false;
  }
  return true;
}

function program40IssuedWeeks(){
  try{
    if(typeof Program40!=='undefined'&&Program40&&typeof Program40.loadProgramState==='function'
      && typeof Program40.masteredWeeksFromState==='function'){
      return Program40.masteredWeeksFromState(Program40.loadProgramState());
    }
  }catch(e){}
  return [];
}

function isBadgeComplete(def){
  /* v177: 성경통독 40주간 증표는 프로그램 코드가 수여한다.
   * 주간 마스터는 주마다 한 번씩 수여하므로 여기서 완독 판정을 하지 않는다.
   * 완주는 발급된 주가 41주가 되면 완료이다. */
  if(def.program40Weekly) return false;
  if(def.program40Complete) return program40IssuedWeeks().length>=41;
  if(def.planComplete){
    if(typeof savedPlans==='undefined'||!savedPlans||!savedPlans.length) return !!(badgeAwards.plans&&badgeAwards.plans.count);
    try{
      return savedPlans.some(p=>{
        if(typeof planProgress!=='function') return false;
        const pr=planProgress(p);
        return pr&&pr.total>0&&pr.done>=pr.total;
      }) || !!(badgeAwards.plans&&badgeAwards.plans.count);
    }catch(e){ return !!(badgeAwards.plans&&badgeAwards.plans.count); }
  }
  if(def.books==='all') return booksFullyRead(0,books.length-1);
  if(def.chrono) return chronoFullyRead();
  if(typeof def.bookIndex==='number') return booksFullyRead(def.bookIndex, def.bookIndex);
  if(def.range) return booksFullyRead(def.range[0],def.range[1]);
  return false;
}

function badgeProgress(def){
  /* v177: 성경통독 40주간 증표의 진행률은 발급된 주 수 / 41주이다. */
  if(def.program40){
    const done=program40IssuedWeeks().length;
    return {done:done,total:41,pct:Math.round(100*done/41)};
  }
  if(def.planComplete){
    let done=0, total=0;
    try{
      if(typeof savedPlans!=='undefined'&&savedPlans&&savedPlans.length&&typeof planProgress==='function'){
        total=savedPlans.length;
        for(const p of savedPlans){
          const pr=planProgress(p);
          if(pr&&pr.total>0&&pr.done>=pr.total) done++;
        }
      }
    }catch(e){}
    const awardCount=(badgeAwards.plans&&badgeAwards.plans.count)||0;
    // 표시: 현재 완료 계획 수 / 보유 계획 수, 누적 수여는 awardCount
    if(!total){ return {done:awardCount, total:Math.max(1,awardCount), pct:awardCount?100:0}; }
    return {done:done, total:total, pct:Math.round(100*done/total)};
  }
  if(def.books==='all'){
    let d=0,t=0;
    for(let bi=0;bi<books.length;bi++){ const n=books[bi][2]; t+=n; for(let c=1;c<=n;c++) if(isChapterDoneForBadge(bi,c)) d++; }
    return {done:d,total:t,pct:t?Math.round(100*d/t):0};
  }
  if(def.chrono){
    if(typeof chronoRanges==='undefined'||!chronoRanges) return {done:0,total:1,pct:0};
    let d=0,t=0;
    for(const r of chronoRanges){ for(let c=r[1];c<=r[2];c++){ t++; if(isChapterDoneForBadge(r[0],c)) d++; } }
    return {done:d,total:t,pct:t?Math.round(100*d/t):0};
  }
  if(typeof def.bookIndex==='number'){
    const bi=def.bookIndex, n=books[bi][2]; let d=0;
    for(let c=1;c<=n;c++) if(isChapterDoneForBadge(bi,c)) d++;
    return {done:d,total:n,pct:n?Math.round(100*d/n):0};
  }
  if(def.range){
    let d=0,t=0;
    for(let bi=def.range[0];bi<=def.range[1];bi++){ const n=books[bi][2]; t+=n; for(let c=1;c<=n;c++) if(isChapterDoneForBadge(bi,c)) d++; }
    return {done:d,total:t,pct:t?Math.round(100*d/t):0};
  }
  return {done:0,total:1,pct:0};
}

function saveBadgeState(){ ensureBadgeState();
  store.badgeAwards_v1=JSON.stringify(badgeAwards);
  store.badgeCompleteSnap_v1=JSON.stringify(badgeCompleteSnap);
  store.pathCertificates_v1=JSON.stringify(certificateRecords);
}

function badgeOriginProgramId(def, explicit){
  if(explicit==='malssumgil'||explicit==='chrono') return explicit;
  if(def&&def.chrono) return 'chrono';
  try{
    const plan=(typeof getActivePlan==='function')?getActivePlan():null;
    if(plan) return (typeof planProgramId==='function')?planProgramId(plan):'malssumgil';
  }catch(e){}
  return 'malssumgil';
}
function originVisibleInScope(record, scope){
  if(!scope||scope==='all') return true;
  if(scope==='program40') return !!(record&&record.program40);
  if(!record||record.program40) return false;
  if(record.legacyCommon) return true;
  const programs=Array.isArray(record.programs)?record.programs:[];
  if(!programs.length) return true; /* v199 이전 기록은 공통 기록(B안) */
  return programs.includes(scope);
}
function badgeAwardVisible(def, scope){
  if(!scope||scope==='all') return true;
  if(scope==='program40') return !!(def&&def.program40);
  if(!def||def.program40) return false;
  const award=badgeAwards[def.id];
  return !!(award&&award.count>0&&originVisibleInScope(award,scope));
}
function certificateVisibleInScope(record, scope){
  if(!scope||scope==='all') return true;
  return originVisibleInScope(record,scope);
}
function albumScopeLabel(scope){
  return {malssumgil:'말씀의 길',chrono:'연대순 통독',program40:'성경통독 40주간'}[scope]||'';
}
/* v202: 앨범·순례 묵상 노트 프로그램 메뉴는 주차 목록·순례 계획/통독 계획·순례 지도와
 * 같은 밑줄 탭으로 통일하고, 순서는 전체/말씀의 길/연대순 통독/40주간이다. */
function programScopeMenuHtml(current,action){
  const item=function(scope,label){
    const on=current===scope;
    return '<button type="button" class="program40-top-item'+(on?' on':'')+
      '" data-action="'+action+'" data-arg="'+scope+'"'+
      (on?' aria-current="page"':'')+'>'+label+'</button>';
  };
  const label=(action==='openNoteProgramScope'||action==='openAlbumProgramScope')
    ? '<p class="small muted program-scope-label">다른 기록 보기</p>' : '';
  return label+'<nav class="program40-top-menu program-scope-menu" aria-label="프로그램 선택">'+
    item('all','전체')+item('malssumgil','말씀의 길')+
    item('chrono','연대순 통독')+item('program40','성경통독 40주간')+'</nav>';
}
function renderAlbumScopeActions(tab){
  const host=(typeof $==='function')?$('albumScopeActions'):null;
  if(!host) return;
  host.innerHTML=programScopeMenuHtml(
    albumProgramScope,
    albumOutside?'setAlbumFilter':'openAlbumProgramScope'
  );
}
function setAlbumFilter(scope){
  albumProgramScope=['malssumgil','chrono','program40'].includes(scope)?scope:'all';
  if(albumProgramScope==='all') albumOutside=true;
  try{ renderPilgrimProgramChrome(); }catch(e){}
  try{ renderBadges(); }catch(e){}
  try{ if(recognitionTab==='certificates') renderCertificateVault(); }catch(e){}
}
function albumCountsForProgram(id){
  ensureBadgeState();
  if(id==='program40'){
    let runId='legacy-program40';
    try{ runId=program40State().runId||runId; }catch(e){}
    const certs=Object.values(certificateRecords).filter(r=>r&&r.program40&&((r.runId||'legacy-program40')===runId)).length;
    return {badges:program40IssuedWeeks().length,certificates:certs};
  }
  const badges=Object.entries(badgeAwards).filter(function(entry){
    const def=(typeof allBadgeDefs==='function')?allBadgeDefs().find(d=>d.id===entry[0]):null;
    return def&&badgeAwardVisible(def,id);
  }).length;
  const certs=Object.values(certificateRecords).filter(r=>certificateVisibleInScope(r,id)).length;
  return {badges:badges,certificates:certs};
}
function setAlbumProgramScope(scope,outside){
  albumProgramScope=['malssumgil','chrono','program40'].includes(scope)?scope:'all';
  albumOutside=outside!==false;
  if(!albumOutside&&(albumProgramScope==='malssumgil'||albumProgramScope==='chrono')){
    try{ pilgrimMenuProgramId=albumProgramScope; }catch(e){}
  }
  try{ renderPilgrimProgramChrome(); }catch(e){}
}
function openProgramAlbum(id){
  if(id==='program40'){
    if(typeof openProgram40Certs==='function') openProgram40Certs();
    return;
  }
  setAlbumProgramScope(id,false);
  if(typeof view==='function') view('badges');
  try{ renderBadges(); }catch(e){}
  try{ if(recognitionTab==='certificates') renderCertificateVault(); }catch(e){}
}
function openAllAlbum(tab){
  setAlbumProgramScope('all',true);
  if(typeof view==='function') view('badges');
  try{ setRecognitionTab(tab==='certificates'?'certificates':'badges'); }catch(e){}
  try{ renderBadges(); }catch(e){}
  try{ if(recognitionTab==='certificates') renderCertificateVault(); }catch(e){}
}
function linkCertificateOrigin(defId, programId){
  Object.values(certificateRecords).forEach(function(r){
    if(!r||r.defId!==defId||r.program40) return;
    const programs=Array.isArray(r.programs)?r.programs.slice():[];
    if(!programs.length&&!r.legacyCommon) r.legacyCommon=true;
    if(programId&&!programs.includes(programId)) programs.push(programId);
    r.programs=programs;
  });
}
function awardBadge(def, programId){ ensureBadgeState();
  const prev=badgeAwards[def.id]||{count:0};
  const count=(prev.count||0)+1;
  const now=new Date().toISOString();
  const origin=badgeOriginProgramId(def,programId);
  const programs=Array.isArray(prev.programs)?prev.programs.slice():[];
  if(origin&&!programs.includes(origin)) programs.push(origin);
  // 완독 시 증표만 자동 발급. 인증서는 사용자가 「인증서 발급」을 누를 때 생성한다.
  badgeAwards[def.id]=Object.assign({},prev,{
    count:count,lastAt:now,firstAt:prev.firstAt||now,programs:programs,
    legacyCommon:!!(prev.legacyCommon||((prev.count||0)>0&&!Array.isArray(prev.programs)))
  });
  linkCertificateOrigin(def.id,origin);
  saveBadgeState();
  showBadgeModal(def,count,{fresh:true, mode:'badge'});
}

function checkBadgeAwards(){
  ensureBadgeState();
  const newly=[];
  // 계획 완료: 계획별로 처음 100%가 될 때 plans 배지 수여 횟수 증가
  try{
    if(typeof savedPlans!=='undefined'&&savedPlans&&typeof planProgress==='function'){
      for(const p of savedPlans){
        const pr=planProgress(p);
        const complete=pr&&pr.total>0&&pr.done>=pr.total;
        const key='planDone_'+p.id;
        const was=!!badgeCompleteSnap[key];
        if(complete&&!was){
          badgeCompleteSnap[key]=true;
          const def=BADGE_DEFS.find(b=>b.id==='plans');
          if(def){ awardBadge(def,(typeof planProgramId==='function')?planProgramId(p):'malssumgil'); try{ badgeAwards.plans.lastPlan={id:p.id,name:p.name||'',start:p.start||''}; }catch(e){} newly.push('plans'); }
        } else if(!complete){
          badgeCompleteSnap[key]=false;
        }
      }
    }
  }catch(e){}
  for(const def of allBadgeDefs()){
    if(def.planComplete) continue; // 위에서 처리
    if(def.program40) continue; // v177: 성경통독 40주간은 프로그램 코드가 수여한다
    const complete=isBadgeComplete(def);
    const was=!!badgeCompleteSnap[def.id];
    if(complete && !was){
      awardBadge(def);
      newly.push(def.id);
    }
    badgeCompleteSnap[def.id]=complete;
  }
  if(newly.length) saveBadgeState();
  return newly;
}

function certificateIssueCount(defId){
  return Object.values(certificateRecords).filter(r=>r&&r.defId===defId).length;
}

function badgeReadStats(def){
  const prog=badgeProgress(def);
  let versesDone=0, versesTotal=0;
  try{
    const vt=(typeof verseTotal!=='undefined'&&verseTotal)||{};
    const vr=(typeof verseRead!=='undefined'&&verseRead)||{};
    const addBook=function(bi){
      if(typeof books==='undefined'||!books[bi]) return;
      const n=books[bi][2]||0;
      for(let c=1;c<=n;c++){
        const key=(typeof verseKey==='function')?verseKey(bi,c):(bi+'/'+c);
        const total=Number(vt[key])||0;
        versesTotal+=total;
        const marked=vr[key];
        if(Array.isArray(marked)) versesDone+=marked.length;
        else if(total && typeof isChapterDoneForBadge==='function' && isChapterDoneForBadge(bi,c)) versesDone+=total;
      }
    };
    if(def.books==='all'){ for(let bi=0;bi<books.length;bi++) addBook(bi); }
    else if(typeof def.bookIndex==='number') addBook(def.bookIndex);
    else if(def.range){ for(let bi=def.range[0];bi<=def.range[1];bi++) addBook(bi); }
    else if(def.chrono && typeof chronoRanges!=='undefined' && chronoRanges){
      for(const r of chronoRanges){
        const bi=r[0];
        for(let c=r[1];c<=r[2];c++){
          const key=(typeof verseKey==='function')?verseKey(bi,c):(bi+'/'+c);
          const total=Number(vt[key])||0;
          versesTotal+=total;
          const marked=vr[key];
          if(Array.isArray(marked)) versesDone+=marked.length;
          else if(total && isChapterDoneForBadge(bi,c)) versesDone+=total;
        }
      }
    }
  }catch(e){}
  return {
    chaptersDone:prog.done||0,
    chaptersTotal:prog.total||0,
    versesDone:versesDone,
    versesTotal:versesTotal,
    pct:prog.pct||0
  };
}

try{
  window.checkBadgeAwards = checkBadgeAwards;
}catch(e){}
