/* certificate-vault.js — 증표 모달·인증서함·삭제·다시 순례·상태 관리 */

'use strict';

function showBadgeModal(def,count,opts){ ensureBadgeState();
  const m=$('badgeModal'); if(!m) return;
  opts=opts||{};
  const mode=opts.mode==='certificate'?'certificate':'badge';
  const award=badgeAwards[def.id]||{};
  currentBadgeShare={def:def, count:count||0, award:Object.assign({},award), fresh:!!opts.fresh, mode:mode, certificateNo:opts.certificateNo||null};
  const badgePanel=$('badgeModalBadgePanel'), certPanel=$('badgeModalCertPanel');
  if(badgePanel) badgePanel.classList.toggle('hidden', mode!=='badge');
  if(certPanel) certPanel.classList.toggle('hidden', mode!=='certificate');
  if(mode==='badge'){
    if($('badgeModalIcon')){ const el=$('badgeModalIcon'); el.innerHTML=badgeIconHtml(def,true); el.style.color=def.accent||''; }
    if($('badgeModalTitle')) $('badgeModalTitle').textContent=def.name;
    if($('badgeModalSentence')) $('badgeModalSentence').innerHTML='「'+safe(def.sentence)+'」'+(def.ref?'<br><span class="small muted not-italic">— '+safe(def.ref)+'</span>':'');
    const prog=badgeProgress(def);
    const pil=pilgrimageLabel(count);
    const parts=[];
    if(opts.fresh) parts.push('증표를 받았습니다');
    if(pil) parts.push(pil);
    parts.push('진행 '+prog.pct+'%');
    const issued=certificateIssueCount(def.id);
    if(issued) parts.push('인증서 '+issued+'회 발급');
    if($('badgeModalMeta')) $('badgeModalMeta').textContent=parts.join(' · ');
    if($('badgeModalBar')) $('badgeModalBar').style.width=Math.min(100,prog.pct)+'%';
    const viewBtn=$('badgeViewCertBtn');
    if(viewBtn){ viewBtn.classList.toggle('hidden',!issued); viewBtn.setAttribute('data-arg',def.id); }
    // 다시 순례하기: 현재 완독의 인증서를 이미 발급받은 권(책)에만 보인다. 범위/전체/계획 증표에는 없다.
    // 발급 대기 상태(완독은 했는데 인증서를 아직 안 받은 경우)에는 다시 순례하면
    // 읽기 기록이 지워져 그 순례의 인증서를 발급할 수 없게 되므로 버튼을 숨긴다.
    const restartBtn=$('badgeRestartBtn');
    if(restartBtn){
      const canRestart=def.bookIndex!=null && isBadgeComplete(def) && !!(award&&award.count>0) && issued>0;
      restartBtn.classList.toggle('hidden',!canRestart);
      restartBtn.setAttribute('data-arg',def.id);
    }
    // 다시 순례 확인 박스 초기화 (모달을 열 때마다 숨긴 상태)
    const restartBox=$('badgeRestartConfirm'); if(restartBox) restartBox.classList.add('hidden');
    // 4단계 지도 문법: 인장 테두리는 증표별 색이 아니라 얇은 금선 하나로 통일한다.
    // CSS(.badge-seal)의 금색 2px 테두리를 그대로 쓴다. 글로우는 쓰지 않는다.
    const canIssue=!!(award&&award.count>0);
    const issueBtn=$('badgeIssueCertBtn');
    if(issueBtn){
      issueBtn.disabled=!canIssue;
      const kindLabel=def.bookIndex!=null?'권별 인증서':'범위 인증서';
      // 추가 발급 없음: 이미 발급된 경우 발급 버튼을 숨기고 '인증서 보기'를 쓴다.
      issueBtn.classList.toggle('hidden', !!issued);
      issueBtn.textContent=kindLabel+' 발급';
    }
    if($('badgeIssueHint')){
      // 발급 대기 상태에서는 다시 순례하기를 막고, 이미 다시 순례한 권은 복구를 안내한다.
      const kindWord=def.bookIndex!=null?'권':'범위';
      let hint;
      if(!canIssue) hint='이 증표를 아직 받지 않았습니다. 해당 범위를 모두 읽으면 증표가 발급됩니다.';
      else if(issued) hint='이미 발급된 인증서입니다. 인증서 보기에서 확인할 수 있습니다.';
      else if(!isBadgeComplete(def)) hint='다시 순례한 '+kindWord+'입니다. 끝까지 다시 읽으면 인증서를 발급할 수 있습니다.';
      else hint='완독 증표만 받은 상태입니다. 환경 설정의 나의 정보에 입력한 성명으로 인증서를 발급해 보관함에 저장할 수 있습니다. 인증서를 먼저 발급해 주세요. 발급한 뒤에 다시 순례할 수 있습니다.';
      $('badgeIssueHint').textContent=hint;
    }
  } else {
    renderBadgeCertificatePreview();
    // 삭제 확인 UI 초기화 (삭제 버튼 보이기, 확인 박스 숨기기)
    const delBtn=$('badgeDeleteCertBtn'); if(delBtn) delBtn.classList.remove('hidden');
    const confirmBox=$('badgeDeleteConfirm'); if(confirmBox) confirmBox.classList.add('hidden');
    if($('badgeCertPanelMeta')){
      const r=opts.certificateNo?certificateRecords[opts.certificateNo]:null;
      const parts=[badgeCertificateKind(def)];
      if(r&&r.seq!=null) parts.push('발급 순번 #'+r.seq);
      if(r&&r.count) parts.push(r.count+'회차');
      if(r&&r.certificateNo) parts.push(r.certificateNo);
      $('badgeCertPanelMeta').textContent=parts.join(' · ');
    }
  }
  m.classList.remove('hidden');
  m.setAttribute('aria-hidden','false');
  /* v169: 증표 창도 Esc·초점 이동/복원·Tab 순환을 갖춘다. */
  badgeModalReturnFocus=document.activeElement||null;
  if(typeof document.addEventListener==='function') document.addEventListener('keydown',badgeModalKeydown);
  const firstBtn=(typeof m.querySelector==='function')?m.querySelector('button:not([disabled]):not(.hidden)'):null;
  if(firstBtn&&typeof firstBtn.focus==='function') firstBtn.focus();
}

let badgeModalReturnFocus=null;
function badgeModalKeydown(e){
  const m=$('badgeModal');
  if(!m||m.classList.contains('hidden')) return;
  if(e.key==='Escape'){ e.preventDefault(); closeBadgeModal(); return; }
  if(e.key!=='Tab') return;
  const focusables=Array.from(m.querySelectorAll('button:not([disabled])')).filter(b=>!b.classList.contains('hidden')&&b.offsetParent!==null);
  if(!focusables.length) return;
  const first=focusables[0], last=focusables[focusables.length-1];
  if(e.shiftKey&&document.activeElement===first){ e.preventDefault(); last.focus(); }
  else if(!e.shiftKey&&document.activeElement===last){ e.preventDefault(); first.focus(); }
}

function viewBadgeFromCertificate(){
  const def=currentBadgeShare&&currentBadgeShare.def;
  if(def) openBadgeDetail(def.id);
}

function closeBadgeModal(){
  const m=$('badgeModal'); if(m){ m.classList.add('hidden'); m.setAttribute('aria-hidden','true'); }
  if(typeof document.removeEventListener==='function') document.removeEventListener('keydown',badgeModalKeydown);
  if(badgeModalReturnFocus&&typeof badgeModalReturnFocus.focus==='function'){ try{ badgeModalReturnFocus.focus(); }catch(e){} }
  badgeModalReturnFocus=null;
  const confirmBox=$('badgeDeleteConfirm'); if(confirmBox) confirmBox.classList.add('hidden');
  const restartBox=$('badgeRestartConfirm'); if(restartBox) restartBox.classList.add('hidden');
  currentBadgeShare=null;
  // 닫기는 모달만 닫는다. 화면 전환은 하지 않는다 (인증서함으로 자동 이동하지 않음).
}

/* 인증서 삭제: 바로 지우지 않고 모달 안에서 한 번 더 확인한다. */
function requestDeleteCertificateRecord(){
  const box=$('badgeDeleteConfirm');
  if(box) box.classList.remove('hidden');
  const delBtn=$('badgeDeleteCertBtn'); if(delBtn) delBtn.classList.add('hidden');
}

function cancelDeleteCertificateRecord(){
  const box=$('badgeDeleteConfirm');
  if(box) box.classList.add('hidden');
  const delBtn=$('badgeDeleteCertBtn'); if(delBtn) delBtn.classList.remove('hidden');
}

function confirmDeleteCertificateRecord(){
  ensureBadgeState();
  const no=currentBadgeShare&&currentBadgeShare.certificateNo;
  if(!no||!certificateRecords[no]){ cancelDeleteCertificateRecord(); return; }
  delete certificateRecords[no];
  saveBadgeState();
  if(typeof toast==='function') toast('인증서를 삭제했습니다.');
  cancelDeleteCertificateRecord();
  closeBadgeModal();
  renderCertificateVault();
}

/* 다시 순례하기: 바로 초기화하지 않고 모달 안에서 한 번 더 확인한다 (삭제 확인과 같은 패턴). */
function requestRestartPilgrimage(){
  const box=$('badgeRestartConfirm');
  if(box) box.classList.remove('hidden');
  const btn=$('badgeRestartBtn'); if(btn) btn.classList.add('hidden');
}

function cancelRestartPilgrimage(){
  const box=$('badgeRestartConfirm');
  if(box) box.classList.add('hidden');
  const btn=$('badgeRestartBtn'); if(btn) btn.classList.remove('hidden');
}

function confirmRestartPilgrimage(){
  const def=currentBadgeShare&&currentBadgeShare.def;
  if(!def||typeof def.bookIndex!=='number'){ cancelRestartPilgrimage(); return; }
  // 게이팅: 현재 완독의 인증서를 아직 발급받지 않았다면 다시 순례할 수 없다.
  // 발급 대기 상태에서 기록을 지우면 그 순례의 인증서를 발급할 수 없게 된다.
  if(certificateIssueCount(def.id)===0){
    if(typeof toast==='function') toast('인증서를 먼저 발급해 주세요. 발급한 뒤에 다시 순례할 수 있습니다.');
    cancelRestartPilgrimage(); return;
  }
  restartPilgrimage(def.id);
}

/* 완독한 권을 처음부터 다시 읽을 수 있게 읽기 기록을 초기화한다.
 * 왜 필요한가: 증표 수여는 badgeCompleteSnap[def.id]가 false→true로 바뀔 때만
 * awardBadge()로 횟수를 올리는데, isBadgeComplete()가 보는 전역 기록(chapterRead_v1)은
 * 완료되면 다시 미완료로 돌아가는 일이 없다. 계획을 해제해도 mirrorChapterDoneGlobal()은
 * 전역 기록에 더하기만 하고 지우지 않는다. 다시 순례할 방법이 없어서 횟수는 ×1에서 멈춘다.
 * 그래서 완독한 권에 한해 기록을 지우고, 다시 끝까지 읽으면 false→true 전이가 생겨
 * 횟수가 1 오른다. 증표 횟수(badgeAwards)와 발급된 인증서 기록은 그대로 둔다.
 * 참고: 책 한 권을 다시 걸으면 그 책이 속한 범위도 다시 완독 상태가 되어, 범위 증표
 * 횟수도 함께 오를 수 있다. 기존 스냅샷 로직의 자연스러운 결과다. */
function restartPilgrimage(defId){
  ensureBadgeState();
  const def=allBadgeDefs().find(b=>b.id===defId);
  if(!def||typeof def.bookIndex!=='number') return;
  const bi=def.bookIndex, total=(typeof books!=='undefined'&&books[bi])?books[bi][2]:0;
  const keyFor=c=>(typeof verseKey==='function')?verseKey(bi,c):(bi+':'+c);
  // 1) 해당 권의 전역 읽기 기록(장·구절)을 지우고 저장한다.
  for(let c=1;c<=total;c++){
    const key=keyFor(c);
    if(typeof chapterRead!=='undefined'&&chapterRead) delete chapterRead[key];
    if(typeof verseRead!=='undefined'&&verseRead) delete verseRead[key];
  }
  if(typeof saveVerseData==='function') saveVerseData();
  // 2) 저장된 모든 계획에서 이 권의 장 표시를 지우고, 누적 통계도 함께 지운다.
  let plansChanged=false;
  try{
    if(typeof savedPlans!=='undefined'&&Array.isArray(savedPlans)&&typeof planState==='function'){
      for(const p of savedPlans){
        const st=planState(p.id); if(!st) continue;
        for(let c=1;c<=total;c++){
          const key=keyFor(c);
          if(st.chapters&&st.chapters[key]){ delete st.chapters[key]; plansChanged=true; }
          if(st.verses&&st.verses[key]){ delete st.verses[key]; plansChanged=true; }
          if(typeof cumulativeReading!=='undefined'&&cumulativeReading){
            const uid=String(p.id)+'|'+key;
            if(cumulativeReading[uid]){ delete cumulativeReading[uid]; plansChanged=true; }
          }
        }
      }
      if(plansChanged){
        if(typeof savePlanReadingState==='function') savePlanReadingState();
        if(typeof persistCumulativeReading==='function') persistCumulativeReading();
      }
    }
  }catch(e){}
  // 3) 완독 스냅샷만 false로 되돌린다. 증표 횟수와 발급된 인증서는 건드리지 않는다.
  badgeCompleteSnap[def.id]=false;
  saveBadgeState();
  // 4) 모달을 닫고 증표함·읽기 화면을 다시 그린 뒤 안내한다.
  closeBadgeModal();
  try{ renderBadges(); }catch(e){}
  try{ if(typeof renderReadPlanPreview==='function') renderReadPlanPreview(); }catch(e){}
  if(typeof toast==='function') toast('다시 순례를 시작합니다. 처음부터 다시 읽어 주세요.');
}

/* ===== 인증서 상태 관리 (관리자용) =====
 * 상태는 pathCertificates_v1 기록에 저장한다. 무효화·재발급해도 기록 자체는 남는다.
 * valid(유효, 기본) / invalid(무효) / reissued(재발급으로 대체됨) */
function certificateStatus(r){ return (r&&r.status)||'valid'; }

function certificateStatusLabel(status){
  if(status==='invalid') return '무효';
  if(status==='reissued') return '재발급됨';
  return '유효';
}

function setCertificateStatus(no, status){
  ensureBadgeState();
  const r=certificateRecords[no]; if(!r) return false;
  r.status=status;
  saveBadgeState();
  renderCertificateVault();
  return true;
}

function reissueCertificateRecord(no){
  ensureBadgeState();
  const old=certificateRecords[no]; if(!old) return null;
  const def=allBadgeDefs().find(d=>d.id===old.defId); if(!def) return null;
  const now=new Date().toISOString();
  const issued=makeBadgeCertificateNo(def.id,now,def);
  const newNo=issued.certificateNo||issued;
  const seqNum=typeof issued==='object'&&issued.seq!=null?issued.seq:null;
  const stats=badgeReadStats(def);
  const extra=certificateExtraInfo(def,badgeAwards[def.id]||{});
  certificateRecords[newNo]={
    certificateNo:newNo,
    defId:def.id,
    count:certificateIssueCount(def.id)+1,
    seq:seqNum,
    issuedAt:now,
    completedAt:old.completedAt||now,
    kind:badgeCertificateKind(def),
    category:certificateVaultCategory(def),
    title:certificateDisplayTitle(def),
    memberName:old.memberName||'',
    baptismName:old.baptismName||'',
    chaptersDone:stats.chaptersDone,
    chaptersTotal:stats.chaptersTotal,
    versesDone:stats.versesDone,
    versesTotal:stats.versesTotal,
    planName:old.planName||extra.planName||'',
    periodStart:old.periodStart||extra.periodStart||'',
    programs:Array.isArray(old.programs)?old.programs.slice():[],
    legacyCommon:!!old.legacyCommon,
    immutable:true,
    status:'valid',
    reissuedFrom:no
  };
  old.status='reissued';
  saveBadgeState();
  renderCertificateVault();
  return newNo;
}

function getCertificateRecords(){ ensureBadgeState(); return certificateRecords; }

/* 통독 화면 '나의 성경 통독 현황' 행의 인증서 상태.
 * 미완료 권은 빈 문자열(버튼 없음). 완료 권은 인증서 발급 대기/
 * 인증서 발급 완료를 보여준다. */
function readBookCertHtml(defId, done, total){
  if(!(total>0)||done<total) return '';
  const rec=latestCertificateRecord(defId);
  if(rec){
    return '<div class="read-book-cert"><span class="badge-cert-chip read-cert-done">인증서 발급 완료</span>'+
      '<button type="button" class="badge-cert-chip read-cert-done" data-action="openLatestCertificate" data-arg="'+safe(defId)+'">인증서 보기</button></div>';
  }
  return '<div class="read-book-cert">' +
    '<button type="button" class="badge-cert-chip read-cert-ready" data-action="issueCertificateFromRead" data-arg="'+safe(defId)+'">인증서 발급 대기</button></div>';
}

function setBadgeEra(era){ ensureBadgeState();
  badgeEra=CERT_ERAS.some(e=>e.id===era)?era:'all';
  try{ store.badgeEra=badgeEra; }catch(e){}
  renderBadges();
}

/* 9단계: 증표함 보기 — 범위만 / 전체 / 권별만. 시대 탭으로 바뀌면서
 * 범위 증표만 모아 보는 자리가 사라져 범위 항목이 안 보이는 것처럼 느껴졌다.
 * 보기만 바꾸고, 발급 조건·수여 로직은 건드리지 않는다. */
function setBadgeView(view){ ensureBadgeState();
  badgeView=(view==='range'||view==='book')?view:'all';
  try{ store.badgeView=badgeView; }catch(e){}
  renderBadges();
}

/* 10단계: 증표함 필터 한 줄의 '전체' 칩 — 보기와 시대를 함께 전체로 되돌린다.
 * 보기 탭의 '전체'와 시대 '전체' 칩을 하나로 합쳤기 때문에, 이 칩 하나가
 * 두 상태를 함께 초기화한다. */
function resetBadgeFilters(){ ensureBadgeState();
  badgeEra='all'; badgeView='all';
  try{ store.badgeEra='all'; store.badgeView='all'; }catch(e){}
  renderBadges();
}

function setBadgeTab(tab){ ensureBadgeState();
  // 구버전 호환: 범위/권별 탭은 이제 보기(범위/전체/권별)로 되돌렸다.
  setBadgeView(tab==='book'?'book':'range');
}

/* v184: 성경통독 40주간 전용 묶음 — 주간 마스터·완주 두 카드를 대표 카드
 * 하나로 묶는다. v185: 카드를 누르면 프로그램 화면의 증표·인증서 항목으로
 * 이동한다. 데이터·발급 방식은 바꾸지 않는다. */
function program40VaultPieces(issued){
  try{
    if(typeof Program40!=='undefined'&&Program40&&typeof Program40.puzzlePieces==='function'){
      return Program40.puzzlePieces(issued);
    }
  }catch(e){}
  return {open:issued.filter(w=>w>=1&&w<=40).map(w=>w-1), final:issued.length>=41};
}
function program40VaultCardHtml(){
  const issued=program40IssuedWeeks();
  const pieces=program40VaultPieces(issued);
  const pct=Math.round(100*issued.length/41);
  const complete=issued.length>=41;
  const line=complete?'완주 · 퍼즐 완성':(issued.length+'/41주 · 퍼즐 '+pieces.open.length+'/40조각');
  return '<button type="button" class="badge-card program40-vault-card '+(issued.length?'unlocked':'locked')+'" data-badge="program40-vault" data-action="openProgram40Certs" aria-label="성경통독 40주간 증표 묶음 · '+safe(line)+' · 눌러서 증표·인증서 보기">' +
    '<img class="program40-vault-puzzle" src="/icons/program-40weeks-puzzle.webp" alt="" loading="lazy">' +
    '<span class="badge-name">성경통독 40주간</span>' +
    '<span class="badge-line">'+safe(line)+'</span>' +
    '<span class="badge-mini-bar" aria-hidden="true"><span data-pct="'+pct+'" class="progress-fill"></span></span>' +
    '<span class="small muted">'+pct+'% · 눌러서 증표·인증서 보기</span></button>';
}
function renderBadges(){ ensureBadgeState();
  setRecognitionTab(recognitionTab);
  const grid=$('badgeGrid'); if(!grid) return;
  const fullList=badgesForEra(badgeEra);
  // 증표함 검색·상태 필터는 삭제됐다 (2026-12-04 직전 패키지의 되돌림). 범위·권별 모두 항상 보인다.
  // 9단계: 보기(범위/전체/권별)로 목록을 좁힌다. 기본 전체는 지금까지와 같다.
  // v177: 성경통독 40주간 증표는 범위 보기에 넣지 않는다 (범위 보기 = 범위 증표 13개).
  const viewList=badgeView==='range'?fullList.filter(d=>d.bookIndex==null && !d.program40)
    :badgeView==='book'?fullList.filter(d=>d.bookIndex!=null)
    :fullList;
  const scopedList=albumProgramScope==='all'?viewList:viewList.filter(d=>badgeAwardVisible(d,albumProgramScope));
  const rangeList=scopedList.filter(d=>d.bookIndex==null);
  const bookFull=scopedList.filter(d=>d.bookIndex!=null);
  const bookList=bookFull;
  const list=rangeList.concat(bookList);
  const hasProgram40Bundle=list.some(d=>d.program40Weekly)&&list.some(d=>d.program40Complete);
  let unlocked=0, total=list.length-(hasProgram40Bundle?1:0), shownUnlocked=0;
  const near=[];
  // 시대 탭 UI 상태
  document.querySelectorAll('[data-badge-era]').forEach(btn=>{
    btn.classList.toggle('on', btn.getAttribute('data-badge-era')===badgeEra);
  });
  // 보기 탭 UI 상태
  document.querySelectorAll('[data-badge-view]').forEach(btn=>{
    btn.classList.toggle('on', btn.getAttribute('data-badge-view')===badgeView);
  });
  // 보이는 목록 기준으로 획득 수를 집계한다 (전체 보기면 시대 탭 전체와 같다).
  list.forEach(def=>{
    if(def.program40Complete) return; // v184: 전용 묶음 대표 카드로 함께 센다
    if(def.program40Weekly){ if(program40IssuedWeeks().length) unlocked++; return; }
    const award=badgeAwards[def.id];
    if(award&&award.count>0) unlocked++;
  });
  const eraLabel=(CERT_ERAS.find(e=>e.id===badgeEra)||{}).label||'전체';
  const viewLabel=badgeView==='range'?' · 범위':badgeView==='book'?' · 권별':'';
  let pilgrimTitle=albumProgramScope==='chrono'?'연대순 통독':'말씀의 길';
  if(albumProgramScope==='all'){
    try{ if(typeof pilgrimCurrentProgramId==='function'&&pilgrimCurrentProgramId()==='chrono') pilgrimTitle='연대순 통독'; }catch(e){}
  }
  const html=list.map(def=>{
    if(def.program40Complete) return ''; // v184: 전용 묶음 안에 함께 보인다
    if(def.program40Weekly) return program40VaultCardHtml();
    const prog=badgeProgress(def);
    const award=badgeAwards[def.id];
    const has=award&&award.count>0;
    if(has) shownUnlocked++;
    const complete=isBadgeComplete(def);
    const inProgress=!complete && prog.done>0;
    const isNear=!has && prog.pct>=80 && prog.pct<100;
    if(isNear) near.push({def,prog});
    const countLabel=has?pilgrimageLabel(award.count):'';
    // 상태 문구: 미시작 / 순례 중 / 완료(유지) / 재순례 — 인증서 문장(sentence)과 별도로 상태만 표시
    let line;
    if(has && complete) line=pilgrimageLabel(award.count)+' · 유지';
    else if(has && !complete) line='이전 완주 · 다시 걷는 중';
    else if(inProgress) line=isNear?'곧 받을 수 있습니다 · '+pilgrimTitle+' 순례 중':pilgrimTitle+' 순례 중';
    else line='아직 걸어보지 않은 길';
    const cls='badge-card '+(has?'unlocked':'locked')+(inProgress&&!has?' pilgrim':'')+(isNear?' near':'')+(def.bookIndex!=null?' badge-book':'');
    // 인증서와 동일한 sentence를 카드에도 노출(권별·범위 공통)
    const verseSnippet=def.sentence
      ? ('<span class="badge-verse small muted">「'+safe(def.sentence.length>28?def.sentence.slice(0,28)+'…':def.sentence)+'」</span>')
      : '';
    return '<button type="button" class="'+cls+'" data-badge="'+def.id+'" data-action="openBadgeDetail" data-arg="'+def.id+'" aria-label="'+safe(def.name)+' · '+safe(line)+' · '+prog.pct+'%">'+
      (has?'<span class="badge-count">'+countLabel+'</span>':'')+
      '<span class="badge-ico" aria-hidden="true">'+(has||inProgress?badgeIconHtml(def,true):badgeIconHtml(def,false))+'</span>'+
      '<span class="badge-name">'+safe(def.name)+'</span>'+
      verseSnippet+
      '<span class="badge-line">'+line+'</span>'+
      '<span class="badge-mini-bar" aria-hidden="true"><span data-pct="'+prog.pct+'" class="progress-fill"></span></span>'+
      '<span class="small muted">'+prog.pct+'%</span>'+
      '</button>';
  }).join('');
  grid.innerHTML=(html||'<p class="muted small">'+(albumProgramScope==='all'?'표시할 증표가 없습니다.':'이 프로그램에서 받은 증표가 아직 없습니다.')+'</p>');
  const scopeTitle=albumScopeLabel(albumProgramScope);
  if($('albumTitle')) $('albumTitle').textContent=(!albumOutside&&scopeTitle)?scopeTitle+' 증표·인증서 앨범':'증표·인증서 앨범';
  if($('albumDesc')) $('albumDesc').textContent=scopeTitle
    ? scopeTitle+'에서 받은 증표와 인증서'+(albumProgramScope==='program40'?'만 보여줍니다.':', 출처가 없는 기존 공통 기록만 보여줍니다.')
    : '모든 프로그램에서 받은 증표와 인증서를 한곳에서 돌아봅니다.';
  renderAlbumScopeActions('badges');
  if($('myBadgesTitle')) $('myBadgesTitle').textContent=scopeTitle?scopeTitle+' 증표함':'나의 증표함';
  if($('badgeSummary')){
    $('badgeSummary').textContent=albumProgramScope==='all'
      ? '획득 '+unlocked+' · 전체 '+total+' ('+eraLabel+viewLabel+')'
      : '획득 '+unlocked+'개 ('+eraLabel+viewLabel+')';
  }
  const nearBox=$('badgeNear');
  if(nearBox){
    if(near.length){
      nearBox.classList.remove('hidden');
      const show=near.slice(0,5).map(n=>safe(n.def.name)+' '+n.prog.pct+'%').join(' · ');
      nearBox.innerHTML='<b>거의 다 왔습니다</b> · '+show+(near.length>5?' 외 '+(near.length-5)+'개':'');
    } else {
      nearBox.classList.add('hidden');
      nearBox.innerHTML='';
    }
  }
}

function openBadgeDetail(id){ ensureBadgeState();
  const def=allBadgeDefs().find(b=>b.id===id); if(!def) return;
  const award=badgeAwards[id];
  const prog=badgeProgress(def);
  const complete=isBadgeComplete(def);
  const inProgress=!complete && prog.done>0;
  let pilgrimTitle=albumProgramScope==='chrono'?'연대순 통독':'말씀의 길';
  if(albumProgramScope==='all'){
    try{ if(typeof pilgrimCurrentProgramId==='function'&&pilgrimCurrentProgramId()==='chrono') pilgrimTitle='연대순 통독'; }catch(e){}
  }
  if(award&&award.count){
    showBadgeModal(def, award.count, {fresh:false, mode:'badge'});
    if($('badgeModalMeta')){
      const d=award.lastAt?new Date(award.lastAt).toLocaleDateString('ko-KR'):'';
      const parts=[];
      if(d) parts.push(d+' 기록');
      parts.push(pilgrimageLabel(award.count));
      if(complete) parts.push('진행 '+prog.pct+'% · 유지 중');
      else parts.push('진행 '+prog.pct+'% · '+pilgrimTitle+' 순례 중');
      const issued=certificateIssueCount(def.id);
      if(issued) parts.push('인증서 '+issued+'회');
      $('badgeModalMeta').textContent=parts.join(' · ');
    }
  } else {
    showBadgeModal(def, 0, {fresh:false, mode:'badge'});
    if($('badgeModalMeta')){
      const status=complete?'완료 · 증표 발급 가능'
        : (inProgress?pilgrimTitle+' 순례 중':'아직 걸어보지 않은 길');
      $('badgeModalMeta').textContent='진행 '+prog.done+' / '+prog.total+' ('+prog.pct+'%) · '+status;
    }
    if($('badgeModalSentence')) $('badgeModalSentence').innerHTML='「'+safe(def.sentence)+'」'+(def.ref?'<br><span class="small muted not-italic">— '+safe(def.ref)+'</span>':'');
  }
}

/* ===== 말씀의 길 인증서 보관함 ===== */
/* 두 보관함은 '나의 증표함'과 '나의 인증서함' 두 영역이다.
 * 구버전 값('certificates-range'/'certificates-book')은 'certificates'로 통합한다. */
function normalizeRecognitionTab(tab){
  if(tab==='certificates'||tab==='certificates-book'||tab==='certificates-range'||tab==='range'||tab==='book') return 'certificates';
  return 'badges';
}

function isCertificateRecognitionTab(tab){
  return tab==='certificates';
}

function setRecognitionTab(tab){
  // renderBadges()가 이 함수를 부르고, 이 함수가 다시 renderBadges()를 부르므로
  // 탭이 바뀌지 않았는데 다시 그리면 무한 재귀(RangeError)가 된다.
  // 탭 전환이 아닐 때는 패널·버튼 상태만 맞추고 다시 그리지 않는다.
  const next=normalizeRecognitionTab(tab);
  const changed=next!==recognitionTab;
  recognitionTab=next;
  try{store.recognitionTab=recognitionTab;}catch(e){}
  const badgePanel=$('myBadgesPanel'), certPanel=$('certificateVaultPanel');
  const showCert=isCertificateRecognitionTab(recognitionTab);
  if(badgePanel) badgePanel.classList.toggle('hidden',showCert);
  if(certPanel) certPanel.classList.toggle('hidden',!showCert);
  document.querySelectorAll('[data-recognition-tab]').forEach(b=>{
    b.classList.toggle('on', b.getAttribute('data-recognition-tab')===recognitionTab);
  });
  if(!changed) return;
  if(showCert) renderCertificateVault();
  else renderBadges();
}

function setCertEra(era){ ensureBadgeState();
  certEra=CERT_ERAS.some(e=>e.id===era)?era:'all';
  try{ store.certEra=certEra; }catch(e){}
  document.querySelectorAll('[data-cert-era]').forEach(b=>{
    b.classList.toggle('on', b.getAttribute('data-cert-era')===certEra);
  });
  renderCertificateVault();
}

function setCertificateFilter(tab){
  // 구버전 호환: 범위/권별 필터는 시대 탭으로 통합되어 전체 탭을 보여준다.
  setCertEra('all');
}
/** 범위/권별 증표 → 해당 시대의 인증서함으로 이동 */

function openCertificateVaultForDef(def){
  const era=defEraId(def)||'all';
  if(typeof setAlbumProgramScope==='function') setAlbumProgramScope('all',true);
  if(typeof view==='function') view('badges');
  setCertEra(era);
  setRecognitionTab('certificates');
}

/* 9단계: 아직 발급받지 않은 범위 인증서 자리.
 * 인증서함은 발급된 기록만 보여줘서, 미발급 범위 인증서(11종: 8개 범위 +
 * 구약성경·신약성경·연대기)는 항목 자체가 안 보이는 것처럼 느껴졌다.
 * 발급 조건·발급 로직·인증서 번호는 건드리지 않고, 미발급 범위 인증서를
 * 잠긴 자리로 함께 보여준다. 누르면 증표 상세로 가서 발급할 수 있다.
 * 권별 인증서는 지금까지처럼 발급된 것만 보인다. */
function rangeCertificatePlaceholders(){
  ensureBadgeState();
  const issuedIds=new Set(Object.values(certificateRecords)
    .filter(r=>certificateVisibleInScope(r,albumProgramScope)).map(r=>r&&r.defId));
  // v177: 성경통독 40주간 증서는 자동 발급이라 사용자가 눌러 발급하는 자리에는 넣지 않는다.
  return allBadgeDefs().filter(d=>d.bookIndex==null && !d.program40 && !issuedIds.has(d.id) &&
    (albumProgramScope==='all'||badgeAwardVisible(d,albumProgramScope)));
}
/* 10단계: 미발급 범위 인증서 자리는 증표 카드가 아니라 인증서 형태로 보인다.
 * 증표 아이콘·증표 카드 모양을 쓰지 않고, 발급된 인증서 카드와 같은 틀에
 * 인증서 이미지 자리(테두리만 있는 빈 틀) + 인증서 정보(종류·미발급·진도)를
 * 둔다. 인증서함에는 인증서만 보관된다. 누르면 증표 상세로 가서 발급할 수 있다. */
function rangeCertificatePlaceholderHtml(def){
  const prog=badgeProgress(def);
  const award=badgeAwards[def.id];
  const has=award&&award.count>0;
  let pilgrimTitle=albumProgramScope==='chrono'?'연대순 통독':'말씀의 길';
  if(albumProgramScope==='all'){
    try{ if(typeof pilgrimCurrentProgramId==='function'&&pilgrimCurrentProgramId()==='chrono') pilgrimTitle='연대순 통독'; }catch(e){}
  }
  const state=has?'증표 획득 · 인증서 발급 가능':(prog.done>0?pilgrimTitle+' 순례 중':'아직 걸어보지 않은 길');
  return '<button type="button" class="badge-card unlocked certificate-vault-card cert-placeholder" data-action="openBadgeDetail" data-arg="'+def.id+'" aria-label="'+safe(def.name)+' · '+safe(state)+' · '+prog.pct+'%">'+
    '<span class="cert-placeholder-frame" aria-hidden="true"><span class="cert-placeholder-frame-title">'+safe(badgeCertificateKind(def))+'</span><span class="cert-placeholder-frame-note">아직 발급받지 않았습니다</span></span>'+
    '<span class="badge-name">'+safe(def.name)+'</span>'+
    '<span class="badge-line">'+safe(badgeCertificateKind(def))+'</span>'+
    '<span class="badge-cert-chip">미발급</span>'+
    '<span class="badge-mini-bar" aria-hidden="true"><span data-pct="'+prog.pct+'" class="progress-fill"></span></span>'+
    '<span class="small muted">'+prog.pct+'% · '+safe(state)+'</span>'+
    '</button>';
}

/* 인증서함 검색·상태 필터는 삭제됐다 (2026-12-04 직전 패키지의 되돌림). 시대 탭 필터만 남는다. */
function renderCertificateVault(){
  ensureBadgeState();
  const grid=$('certificateVaultGrid'); if(!grid) return;
  const eraLabel=(CERT_ERAS.find(e=>e.id===certEra)||{}).label||'전체';
  const scopeTitle=albumScopeLabel(albumProgramScope);
  if($('albumTitle')) $('albumTitle').textContent=(!albumOutside&&scopeTitle)?scopeTitle+' 증표·인증서 앨범':'증표·인증서 앨범';
  if($('albumDesc')) $('albumDesc').textContent=scopeTitle
    ? scopeTitle+'에서 받은 증표와 인증서'+(albumProgramScope==='program40'?'만 보여줍니다.':', 출처가 없는 기존 공통 기록만 보여줍니다.')
    : '모든 프로그램에서 받은 증표와 인증서를 한곳에서 돌아봅니다.';
  renderAlbumScopeActions('certificates');
  if($('certificateVaultTitle')) $('certificateVaultTitle').textContent=(scopeTitle?scopeTitle+' 인증서함':'나의 인증서함')+(certEra==='all'?'':' · '+eraLabel);
  if($('certificateVaultDesc')) $('certificateVaultDesc').textContent=certEra==='all'
    ? (scopeTitle?scopeTitle+'에서 발급된 인증서'+(albumProgramScope==='program40'?'를':'와 기존 공통 기록을')+' 모아보고 저장·공유할 수 있습니다.':'발급된 인증서를 모아보고 저장·공유할 수 있습니다.')
    : eraLabel+' 범위의 인증서를 모아보고 저장·공유할 수 있습니다.';
  // 시대 탭 UI 상태
  document.querySelectorAll('[data-cert-era]').forEach(b=>{
    b.classList.toggle('on', b.getAttribute('data-cert-era')===certEra);
  });
  let rows=Object.values(certificateRecords).filter(r=>certificateVisibleInScope(r,albumProgramScope)).sort((a,b)=>new Date(b.issuedAt)-new Date(a.issuedAt));
  // 시대 필터: 해당 시대의 증표로 발급한 인증서만 보인다. 전체 탭은 전부 보인다.
  if(certEra!=='all'){
    rows=rows.filter(r=>{
      const def=allBadgeDefs().find(d=>d.id===r.defId);
      return def&&defEraId(def)===certEra;
    });
  }
  const totalRecords=rows.length;
  // 범위 인증서가 먼저, 권별 인증서가 그 다음이다. 각 그룹 안에서는 최신 발급 순.
  const isRangeRow=r=>{ const def=allBadgeDefs().find(d=>d.id===r.defId); return def&&def.bookIndex==null; };
  rows.sort((a,b)=>{
    const ra=isRangeRow(a)?0:1, rb=isRangeRow(b)?0:1;
    if(ra!==rb) return ra-rb;
    return new Date(b.issuedAt)-new Date(a.issuedAt);
  });
  if($('certificateVaultSummary')) $('certificateVaultSummary').textContent='보관 '+totalRecords+'개';
  // 9단계: 미발급 범위 인증서 자리를 함께 보인다. 보관 개수는 발급된 기록만 센다.
  const placeholders=rangeCertificatePlaceholders().filter(d=>certEra==='all'||defEraId(d)===certEra);
  const placeholderHtml=placeholders.length
    ? '<p class="small muted cert-placeholder-note">아직 발급받지 않은 범위 인증서 — 카드를 누르면 발급할 수 있습니다.</p>'+placeholders.map(rangeCertificatePlaceholderHtml).join('')
    : '';
  if(!rows.length){
    grid.innerHTML='<p class="small muted">아직 발급된 '+(certEra==='all'?'':'('+eraLabel+') ')+'인증서가 없습니다. 해당 증표를 받은 뒤 「인증서 발급」을 누르면 이곳에 보관됩니다.</p>'+placeholderHtml;
    return;
  }
  grid.innerHTML=rows.map(r=>{
    const def=allBadgeDefs().find(d=>d.id===r.defId); if(!def) return '';
    const date=r.issuedAt?new Date(r.issuedAt).toLocaleDateString('ko-KR'):'';
    const kind=r.kind||badgeCertificateKind(def);
    const round=r.count?(r.count+'회차'):'';
    const seqLine=r.seq!=null?('발급 순번 #'+r.seq):'';
    // v177: 성경통독 40주간 증서는 주와 범위를 함께 보여준다.
    const programLine=(r.program40&&r.week)?('제'+r.week+'주'+(r.range?' · '+r.range:'')):'';
    const mid=[kind, seqLine, round, programLine].filter(Boolean).join(' · ');
    // 관리자 무효화·재발급 상태는 인증서함에서도 칩으로 표시한다(기록은 그대로 남는다).
    const status=certificateStatus(r);
    const statusChip=status!=='valid'?('<span class="badge-cert-chip cert-status-'+status+'">'+safe(certificateStatusLabel(status))+'</span>'):'';
    // 증표 아이콘·디자인 썸네일은 표시하지 않고, 발급된 인증서 이미지 전체를 보여 준다.
    // 먼저 기본 캔버스를 넣어두고, 아래에서 이미지 합성으로 교체한다.
    const award=Object.assign({},badgeAwards[r.defId]||{},{count:r.count,lastAt:r.completedAt||r.issuedAt,certificateNo:r.certificateNo});
    const meta=certificateMetaForRecord(r,def,award);
    let baseSrc='';
    try{ baseSrc=renderBadgeShareCanvas(def,r.count||1,meta).toDataURL('image/png'); }catch(e){ baseSrc=''; }
    return '<button type="button" class="badge-card unlocked certificate-vault-card'+(status!=='valid'?' cert-invalid':'')+'" data-action="openCertificateRecord" data-arg="'+safe(r.certificateNo)+'">'+
      '<img class="cert-vault-full" loading="lazy" decoding="async" alt="'+safe(def.name)+' 인증서"'+(baseSrc?' src="'+baseSrc+'"':'')+'>'+
      '<span class="badge-name">'+safe(def.name)+'</span>'+
      '<span class="badge-line">'+safe(mid)+'</span>'+
      '<span class="small muted">'+safe(date)+' · '+safe(r.certificateNo)+'</span>'+
      '<span class="badge-line">열어서 공유·저장</span>'+statusChip+'</button>';
  }).join('')+placeholderHtml;
  // 카드마다 해당 발급 기록의 실제 인증서 이미지(합성)로 교체한다. 합성 실패 시 기본 캔버스를 유지한다.
  grid.querySelectorAll('.cert-vault-full').forEach(im=>{
    const card=im.closest('button'); const no=card?card.getAttribute('data-arg'):'';
    const r=no?certificateRecords[no]:null; if(!r) return;
    const def=allBadgeDefs().find(d=>d.id===r.defId); if(!def) return;
    const award=Object.assign({},badgeAwards[r.defId]||{},{count:r.count,lastAt:r.completedAt||r.issuedAt,certificateNo:r.certificateNo});
    const meta=certificateMetaForRecord(r,def,award);
    renderCertificateCanvas(def,r.count||1,meta,{size:480}).then(cv=>{
      if(!cv||!im.isConnected) return;
      try{ im.src=cv.toDataURL('image/png'); }catch(e){}
    }).catch(e=>console.warn('certificate vault image',e));
  });
}

function openCertificateRecord(no){
  ensureBadgeState(); const r=certificateRecords[no]; if(!r) return;
  const def=allBadgeDefs().find(d=>d.id===r.defId); if(!def) return;
  const award=Object.assign({},badgeAwards[r.defId]||{},{count:r.count,lastAt:r.completedAt||r.issuedAt,certificateNo:r.certificateNo});
  currentBadgeShare={def:def,count:r.count||1,award:award,fresh:false,mode:'certificate',certificateNo:no};
  showBadgeModal(def,r.count||1,{mode:'certificate',certificateNo:no});
}

try{
  window.openBadgeDetail = openBadgeDetail;
  window.closeBadgeModal = closeBadgeModal;
  window.setBadgeTab = setBadgeTab;
  window.setBadgeView = setBadgeView;
  window.resetBadgeFilters = resetBadgeFilters;
  window.setBadgeEra = setBadgeEra;
  window.setCertEra = setCertEra;
  window.renderBadges = renderBadges;
  window.readBookCertHtml = readBookCertHtml;
  window.setCertificateFilter = setCertificateFilter;
  window.setRecognitionTab = setRecognitionTab;
  window.openCertificateVaultForDef = openCertificateVaultForDef;
  window.openCertificateRecord = openCertificateRecord;
  window.viewBadgeFromCertificate = viewBadgeFromCertificate;
  window.requestDeleteCertificateRecord = requestDeleteCertificateRecord;
  window.confirmDeleteCertificateRecord = confirmDeleteCertificateRecord;
  window.cancelDeleteCertificateRecord = cancelDeleteCertificateRecord;
  window.requestRestartPilgrimage = requestRestartPilgrimage;
  window.confirmRestartPilgrimage = confirmRestartPilgrimage;
  window.cancelRestartPilgrimage = cancelRestartPilgrimage;
  window.restartPilgrimage = restartPilgrimage;
  window.certificateStatus = certificateStatus;
  window.certificateStatusLabel = certificateStatusLabel;
  window.setCertificateStatus = setCertificateStatus;
  window.reissueCertificateRecord = reissueCertificateRecord;
  window.getCertificateRecords = getCertificateRecords;
  window.renderCertificateVault = renderCertificateVault;
}catch(e){}

if(!window.__badgeClickBound){
  window.__badgeClickBound = true;
  document.addEventListener('click', function(e){
    const el = e.target && e.target.closest && e.target.closest('[data-action="openBadgeDetail"]');
    if(!el) return;
    const id = el.getAttribute('data-arg') || el.getAttribute('data-badge') || '';
    if(!id) return;
    try{ openBadgeDetail(id); }catch(err){ console.warn('openBadgeDetail', err); }
  });
}
