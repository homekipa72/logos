/* certificate-issue.js — 인증번호·발급·미리보기·기본 인증서 캔버스 */

'use strict';

function nextCertificateSeq(){
  let n=0;
  try{ n=parseInt(store.certificateSeq_v1||'0',10)||0; }catch(e){ n=0; }
  n+=1;
  try{ store.certificateSeq_v1=String(n); }catch(e){}
  return n;
}

function randomCertToken(len){
  len=len||4;
  try{
    const arr=new Uint8Array(Math.ceil(len/2)+2);
    crypto.getRandomValues(arr);
    return Array.from(arr).map(b=>b.toString(16).toUpperCase().padStart(2,'0')).join('').slice(0,len);
  }catch(e){
    return Math.random().toString(16).slice(2,2+len).toUpperCase().padEnd(len,'0');
  }
}
/** 체크 문자: 번호 본문 문자 합의 모듈로 위조·오타 간단 검증용 */

function certificateCheckChar(body){
  const s=String(body||'');
  let sum=0;
  for(let i=0;i<s.length;i++) sum+=(s.charCodeAt(i)*(i+1))%97;
  const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 혼동 문자 제외
  return alphabet[sum%alphabet.length];
}
/**
 * 고유 인증번호 (2026-12-04 개정 — 간단한 형식)

 * 형식: LOGOS-{YYYY}-{NNNN}
 * 예: LOGOS-2026-0001
 * - YYYY: 발급 연도(로컬)
 * - NNNN: 전역 순번 0 채움 4자리 (certificateSeq_v1, 기기 단조 증가)
 * - 기존 긴 형식(LOG-B-GN-20261203-0007-A3F2-K)은 새로 만들지 않는다.
 *   기존 기록의 번호는 그대로 두고, parseCertificateNo는 두 형식 모두 인정한다.
 * - 기기 내 certificateRecords 키와 충돌 시 재생성
 */
function makeBadgeCertificateNo(defId, issuedAt, def){
  ensureBadgeState();
  const date=new Date(issuedAt||Date.now());
  const year=String(date.getFullYear());
  for(let attempt=0; attempt<24; attempt++){
    const seqNum=nextCertificateSeq();
    const no='LOGOS-'+year+'-'+String(seqNum).padStart(4,'0');
    if(!certificateRecords[no]) return { certificateNo:no, seq:seqNum };
  }
  // 극히 드문 충돌: 타임스탬프 기반 폴백 (새 형식에 접미사만 붙인다)
  const seqNum=nextCertificateSeq();
  const fallback='LOGOS-'+year+'-'+String(seqNum).padStart(4,'0')+'-'+Date.now().toString(36).toUpperCase().slice(-4);
  return { certificateNo:fallback, seq:seqNum };
}

function parseCertificateNo(no){
  const s=String(no||'');
  // 새 형식: LOGOS-{YYYY}-{NNNN} (2026-12-04~). 접미사는 충돌 폴백용이다.
  let m=s.match(/^LOGOS-(\d{4})-(\d{4,})(?:-([A-Z0-9]+))?$/i);
  if(m) return { raw:s, valid:true, format:'new', year:m[1], seq:m[2] };
  // 구 형식: LOG-{CAT}-{SCOPE}-{YYYYMMDD}-{SEQ4}-{RAND4}-{CHK} (기존 기록용)
  m=s.match(/^LOG-([BRGPX])-([A-Z0-9]+)-(\d{8})-(\d{4})-([A-F0-9]{4})-([A-Z0-9])$/i);
  if(!m) return { raw:s, valid:false };
  const body=[m[1],m[2],m[3],m[4],m[5]].join('-').toUpperCase();
  const chk=m[6].toUpperCase();
  return {
    raw:s,
    valid:certificateCheckChar(body)===chk,
    format:'legacy',
    category:m[1].toUpperCase(),
    scope:m[2].toUpperCase(),
    ymd:m[3],
    seq:m[4],
    token:m[5].toUpperCase(),
    check:chk
  };
}

function saveCertificateRecord(def, award){
  let no=award.certificateNo;
  let seqNum=null;
  if(!no){
    const issued=makeBadgeCertificateNo(def.id,award.lastAt||Date.now(),def);
    no=issued.certificateNo||issued;
    seqNum=typeof issued==='object'?issued.seq:null;
  }
  certificateRecords[no]={certificateNo:no,defId:def.id,count:award.count||1,seq:seqNum,issuedAt:award.lastAt||new Date().toISOString(),kind:badgeCertificateKind(def),category:certificateVaultCategory(def),programs:Array.isArray(award.programs)?award.programs.slice():[],legacyCommon:!!award.legacyCommon};
  saveBadgeState();
}

/* v177 성경통독 40주간: 주간 마스터·완주 증서 기록.
 * 주간 마스터는 7일이 모두 완료되면 설계대로 자동 발급한다
 * (일반 인증서의 '사용자가 「인증서 발급」을 누를 때만 생성' 규칙과 달리,
 *  주간 마스터는 완료 시점에 발급하고 증표함에 저장하는 것이 설계이다).
 * 같은 주에 두 번 발급하지 않는다. 완주는 week=41로 한 번만 발급한다. */
function saveProgramCertificateRecord(def, week, range, runId){
  ensureBadgeState();
  const existing=Object.values(certificateRecords).find(r=>r&&r.defId===def.id&&r.program40&&r.week===week&&((r.runId||'legacy-program40')===(runId||'legacy-program40')));
  if(existing) return existing;
  const now=new Date().toISOString();
  const issued=makeBadgeCertificateNo(def.id,now,def);
  const no=issued.certificateNo||issued;
  const seqNum=typeof issued==='object'?issued.seq:null;
  const rec={certificateNo:no,defId:def.id,count:1,seq:seqNum,issuedAt:now,completedAt:now,
    kind:badgeCertificateKind(def),category:certificateVaultCategory(def),
    program40:true,week:week,range:range||'',runId:runId||'legacy-program40'};
  certificateRecords[no]=rec;
  saveBadgeState();
  return rec;
}

function storedCertificateIdentity(){
  const settingsName=$('settingsMemberName'), settingsBaptism=$('settingsMemberBaptism');
  let memberName=String(store.badgeCertificateName||'').trim();
  let baptismName=String(store.badgeCertificateBaptismName||'').trim();
  if(settingsName&&settingsName.value) memberName=String(settingsName.value).trim();
  if(settingsBaptism&&settingsBaptism.value) baptismName=String(settingsBaptism.value).trim();
  return { memberName:memberName, baptismName:baptismName };
}

/* 환경 설정 '나의 정보' 입력란에 저장된 이름을 채운다. */
function syncSettingsIdentity(){
  const n=$('settingsMemberName'), b=$('settingsMemberBaptism');
  if(n&&document.activeElement!==n) n.value=String(store.badgeCertificateName||'');
  if(b&&document.activeElement!==b) b.value=String(store.badgeCertificateBaptismName||'');
}

function badgeCertificateMeta(){
  const id=storedCertificateIdentity();
  const settingsName=$('settingsMemberName'), settingsBaptism=$('settingsMemberBaptism');
  const rec=currentBadgeShare&&currentBadgeShare.certificateNo?certificateRecords[currentBadgeShare.certificateNo]:null;
  // 이미 발급된 인증서는 발급 당시 성명 고정(수정 발급 없음, 재발급만)
  let memberName=id.memberName, baptismName=id.baptismName;
  if(rec&&rec.immutable){
    memberName=rec.memberName||memberName;
    baptismName=rec.baptismName||baptismName;
  } else {
    if(settingsName) memberName=String(settingsName.value||'').trim()||memberName;
    if(settingsBaptism) baptismName=String(settingsBaptism.value||'').trim()||baptismName;
  }
  return {
    memberName:memberName,
    baptismName:baptismName,
    award:currentBadgeShare&&currentBadgeShare.award||{},
    stats:rec?{
      chaptersDone:rec.chaptersDone,
      chaptersTotal:rec.chaptersTotal,
      versesDone:rec.versesDone,
      versesTotal:rec.versesTotal
    }:(currentBadgeShare&&currentBadgeShare.def?badgeReadStats(currentBadgeShare.def):null),
    planName:rec?rec.planName:'',
    periodStart:rec?rec.periodStart:'',
    certificateRecord:rec
  };
}

function updateVaultCertificateIdentity(){
  const settingsName=$('settingsMemberName');
  const settingsBaptism=$('settingsMemberBaptism');
  // 빈 입력란은 저장된 성명을 지우지 않는다. 이름 입력은 환경 설정 '나의 정보'뿐이다
  // (증표 상세 모달과 인증서함에는 입력란이 없다). 값이 있으면 쓰고, 비어 있으면 저장값을 유지한다.
  const active=document.activeElement;
  const pick=(input,stored)=>{
    if(input&&input.value) return String(input.value).trim();
    return String(stored||'').trim();
  };
  const n=pick(settingsName,store.badgeCertificateName);
  const b=pick(settingsBaptism,store.badgeCertificateBaptismName);
  store.badgeCertificateName=n;
  store.badgeCertificateBaptismName=b;
  // 입력란 동기화
  if(settingsName&&active!==settingsName) settingsName.value=n;
  if(settingsBaptism&&active!==settingsBaptism) settingsBaptism.value=b;
}

function updateBadgeCertificateIdentity(){ updateVaultCertificateIdentity(); renderBadgeCertificatePreview(); }

let certificatePreviewSeq=0;
let issuingCertificate=false; // 발급 중 재진입 방지 (중복 발급 잠금)

function renderBadgeCertificatePreview(){
  if(!currentBadgeShare) return;
  const img=$('badgeCertificatePreview');
  if(!img) return;
  const share=currentBadgeShare, def=share.def;
  let meta=null;
  // 1) 코드로 그린 기본 인증서를 먼저 넣어 src가 항상 채워지게 합니다.
  try{
    meta=badgeCertificateMeta();
    const cv=renderBadgeShareCanvas(def,share.count,meta);
    img.src=cv.toDataURL('image/png');
    img.alt=badgeCertificateKind(def)+' 미리보기';
    img.removeAttribute('data-source');
  }catch(e){ console.warn('certificate preview',e); img.removeAttribute('src'); }
  // 2) 디자인 이미지 규격이 있는 증표는 이미지 인증서로 교체합니다(실패하면 1)을 유지).
  if(!meta||typeof renderCertificateImageCanvas!=='function'||!certificateImageLayout(def.id)) return;
  const seq=++certificatePreviewSeq;
  renderCertificateImageCanvas(def,share.count,meta,{size:800}).then(cv=>{
    if(!cv||seq!==certificatePreviewSeq||currentBadgeShare!==share) return;
    img.src=cv.toDataURL('image/png');
    img.setAttribute('data-source','image');
  }).catch(e=>console.warn('certificate image preview',e));
}

/** 저장·공유용 캔버스: 디자인 이미지 인증서를 우선하고, 규격이 없거나 실패하면 기본 인증서로 대체 */
async function renderCertificateCanvas(def,count,meta,opts){
  try{
    if(typeof renderCertificateImageCanvas==='function'){
      const cv=await renderCertificateImageCanvas(def,count,meta,opts);
      if(cv) return cv;
    }
  }catch(e){ console.warn('certificate image render',e); }
  return renderBadgeShareCanvas(def,count,meta);
}

/** 발급 기록(r) 기반 표시값. badgeCertificateMeta()와 같은 모양이지만 currentBadgeShare에 의존하지 않고,
 * 발급 당시 기록에 고정된 성명·기간을 그대로 쓴다(기록은 immutable). */
function certificateMetaForRecord(r,def,award){
  const id=storedCertificateIdentity();
  return {
    memberName:(r&&r.memberName)||id.memberName,
    baptismName:(r&&r.baptismName)||id.baptismName,
    award:award||{},
    stats:r?{
      chaptersDone:r.chaptersDone,
      chaptersTotal:r.chaptersTotal,
      versesDone:r.versesDone,
      versesTotal:r.versesTotal
    }:(def?badgeReadStats(def):null),
    planName:r?r.planName:'',
    periodStart:r?r.periodStart:'',
    certificateRecord:r||null
  };
}

/** 발급 시점에 인증서 기록에 함께 남기는 부가 정보(계획 이름·기간 시작) */
function certificateExtraInfo(def,award){
  const out={};
  if(!def) return out;
  if(def.planComplete){
    let p=award&&award.lastPlan;
    if(!p){
      try{
        const list=(typeof completedPlans!=='undefined'&&Array.isArray(completedPlans))?completedPlans:[];
        const done=list.filter(x=>x&&x.completedAt).sort((a,b)=>new Date(b.completedAt)-new Date(a.completedAt))[0];
        if(done) p={name:done.name,start:done.start};
      }catch(e){}
    }
    if(p){ out.planName=p.name||''; out.periodStart=p.start||''; }
  } else if(def.books==='all'){
    // 앱에 기록된 첫 권별 증표 수여일부터를 통독 기간의 시작으로 봅니다.
    let first=null;
    BOOK_BADGE_DEFS.forEach(d=>{ const a=badgeAwards[d.id]; if(a&&a.firstAt&&(!first||new Date(a.firstAt)<new Date(first))) first=a.firstAt; });
    if(first) out.periodStart=first;
  }
  return out;
}
/** 발급된 인증서가 있으면 가장 최근 것을 엽니다(증표 → 인증서). */

/* 해당 증표로 발급된 인증서 중 가장 최근 기록. 없으면 null. */
function latestCertificateRecord(defId){
  const rows=Object.values(certificateRecords).filter(r=>r&&r.defId===defId).sort((a,b)=>new Date(b.issuedAt)-new Date(a.issuedAt));
  return rows[0]||null;
}

function openLatestCertificate(defId){
  ensureBadgeState();
  const row=latestCertificateRecord(defId);
  if(!row){ if(typeof toast==='function') toast('아직 발급된 인증서가 없습니다.'); return; }
  openCertificateRecord(row.certificateNo);
}
/** 인증서 화면에서 같은 증표의 상세로 돌아갑니다(인증서 → 증표). */

/* 통독 화면 '나의 성경 통독 현황'에서 바로 발급한다.
 * 이름이 없으면 발급하지 않고 환경 설정의 나의 정보로 안내한다. */
function issueCertificateFromRead(defId){
  ensureBadgeState();
  try{ checkBadgeAwards(); }catch(e){}
  const def=allBadgeDefs().find(b=>b.id===defId); if(!def) return;
  const id=storedCertificateIdentity();
  if(!id.memberName){
    if(typeof toast==='function') toast('인증서 발급 전 환경 설정의 나의 정보에 성명을 입력해 주세요.');
    try{ view('settings'); }catch(e){}
    return;
  }
  currentBadgeShare={def:def, count:(badgeAwards[def.id]&&badgeAwards[def.id].count)||0, award:Object.assign({},badgeAwards[def.id]||{}), fresh:false, mode:'badge', certificateNo:null};
  issueCertificateFromBadge();
}

function issueCertificateFromBadge(){
  ensureBadgeState();
  if(!currentBadgeShare||!currentBadgeShare.def) return;
  const def=currentBadgeShare.def;
  const award=badgeAwards[def.id];
  if(!award||!award.count){ if(typeof toast==='function') toast('먼저 해당 범위의 증표를 받아야 합니다.'); return; }
  // 발급 직전 성명 필수(세례명은 선택). 환경 설정 '나의 정보'에 입력한 값을 사용.
  const id=storedCertificateIdentity();
  if(!id.memberName){
    if(typeof toast==='function') toast('인증서 발급 전 환경 설정의 나의 정보에 성명을 입력해 주세요.');
    try{ closeBadgeModal(); }catch(e){}
    try{ view('settings'); }catch(e){}
    return;
  }
  // 실제 범위 완독 재확인 (권별·범위 독립 판정) — 통독 기록 기준. 증표만으로는 안 된다.
  // (plans는 isBadgeComplete 안에서 계획 완료 기록이 없을 때 증표로 떨어진다.)
  if(!isBadgeComplete(def)){
    if(typeof toast==='function') toast('해당 범위의 본문을 모두 읽은 뒤에 인증서를 발급할 수 있습니다.');
    return;
  }
  // 추가 발급 없음: 이미 발급된 인증서가 있으면 새로 만들지 않고 기존 인증서를 연다.
  const existing=latestCertificateRecord(def.id);
  if(existing){
    try{ linkCertificateOrigin(def.id,badgeOriginProgramId(def)); saveBadgeState(); }catch(e){}
    if(typeof toast==='function') toast('이미 발급된 인증서입니다.');
    currentBadgeShare={def:def, count:existing.count||1, award:Object.assign({},award,{certificateNo:existing.certificateNo,lastAt:existing.issuedAt}), fresh:false, mode:'certificate', certificateNo:existing.certificateNo};
    showBadgeModal(def, existing.count||1, {mode:'certificate', certificateNo:existing.certificateNo});
    try{
      certEra=defEraId(def)||'all';
      try{ store.certEra=certEra; }catch(e){}
      renderCertificateVault();
    }catch(e){}
    return;
  }
  // 중복 발급 방지: 발급 중에 다시 들어오면 무시한다.
  if(issuingCertificate) return;
  issuingCertificate=true;
  let no=null, issueIndex=0, seqNum=null, now='';
  try{
  issueIndex=certificateIssueCount(def.id)+1;
  now=new Date().toISOString();
  const issued=makeBadgeCertificateNo(def.id,now,def);
  no=issued.certificateNo||issued;
  seqNum=typeof issued==='object'&&issued.seq!=null?issued.seq:null;
  const stats=badgeReadStats(def);
  const extra=certificateExtraInfo(def,award);
  const kind=badgeCertificateKind(def);
  const category=certificateVaultCategory(def);
  // 로그인 계정이 있으면 기록에 남긴다 (관리자 상세 보기에서 확인). 로컬 발급은 비워 둔다.
  const account=(typeof window!=='undefined'&&window.cloudAccount&&window.cloudAccount.user)||null;
  // 첫 발급만 여기에 온다. 이미 발급된 기록이 있으면 위 가드에서 기존 인증서를 연다.
  certificateRecords[no]={
    certificateNo:no,
    defId:def.id,
    count:issueIndex,
    seq:seqNum,
    issuedAt:now,
    completedAt:award.lastAt||now,
    kind:kind,
    category:category,
    title:certificateDisplayTitle(def),
    memberName:id.memberName,
    baptismName:id.baptismName||'',
    memberId:account&&account.id?String(account.id):'',
    memberEmail:account&&account.email?String(account.email):'',
    chaptersDone:stats.chaptersDone,
    chaptersTotal:stats.chaptersTotal,
    versesDone:stats.versesDone,
    versesTotal:stats.versesTotal,
    planName:extra.planName||'',
    periodStart:extra.periodStart||'',
    programs:Array.isArray(award.programs)&&award.programs.length?award.programs.slice():[badgeOriginProgramId(def)],
    legacyCommon:!!award.legacyCommon,
    immutable:true
  };
  saveBadgeState();
  }finally{
    issuingCertificate=false;
  }
  if(typeof toast==='function'){
    const seqHint=seqNum!=null?(' · 발급 순번 #'+seqNum):'';
    toast(certificateDisplayTitle(def)+seqHint);
  }
  currentBadgeShare={def:def, count:issueIndex, award:Object.assign({},award,{certificateNo:no,lastAt:now}), fresh:false, mode:'certificate', certificateNo:no};
  showBadgeModal(def, issueIndex, {mode:'certificate', certificateNo:no});
  // 발급 후 해당 시대 인증서함에 보관되도록 시대 탭 맞춤 (모달은 유지해 공유·저장 가능)
  try{
    certEra=defEraId(def)||'all';
    try{ store.certEra=certEra; }catch(e){}
    renderCertificateVault();
  }catch(e){}
}

function wrapBadgeText(ctx, text, maxW){
  const chars=String(text||'').split('');
  let line='', lines=[];
  for(const ch of chars){
    const test=line+ch;
    if(ctx.measureText(test).width>maxW && line){
      lines.push(line);
      line=ch;
    } else line=test;
  }
  if(line) lines.push(line);
  return lines;
}

/** Logos 인증서 Canvas — 아이보리·골드 가톨릭 클래식 정사각형 공유 카드 */
function renderBadgeShareCanvas(def, count, meta){
  const W=1080, H=1080;
  const cv=document.createElement('canvas'); cv.width=W; cv.height=H;
  const ctx=cv.getContext('2d');
  const isGrand=!!(def&&def.books==='all');
  const isBook=!!(def&&def.bookIndex!=null);
  const isProgramWeekly=!!(def&&def.program40Weekly);
  const isProgramComplete=!!(def&&def.program40Complete);
  const programWeek=rec&&rec.week;
  const navy='#182d49', gold='#b88b35', paleGold='#e7d4a5', ink='#30271d';
  meta=meta||{};
  const rec=meta.certificateRecord||null, award=meta.award||{};
  const memberName=meta.memberName||'', baptismName=meta.baptismName||'';
  const certTitle=certificateDisplayTitle(def), kind=badgeCertificateKind(def);
  const completedAt=rec&&rec.completedAt||award.lastAt;
  const issuedAt=rec&&rec.issuedAt||award.lastAt;
  const certNo=(rec&&rec.certificateNo)||award.certificateNo||'';
  const issueCount=rec&&rec.count||count||0, seqNum=rec&&rec.seq;
  const dateText=d=>d?new Date(d).toLocaleDateString('ko-KR'):'—';
  const center=(txt,y,font,color)=>{ctx.textAlign='center';ctx.fillStyle=color;ctx.font=font;ctx.fillText(txt,W/2,y);};
  const fitLines=(txt,x,y,maxW,lineH,font,color,maxLines=2)=>{
    ctx.font=font;ctx.fillStyle=color;ctx.textAlign='center';
    const lines=wrapBadgeText(ctx,String(txt||''),maxW).slice(0,maxLines);
    lines.forEach((line,i)=>ctx.fillText(line,x,y+i*lineH));
    return y+lines.length*lineH;
  };
  // Warm ivory paper with a subtle center glow.
  const bg=ctx.createRadialGradient(W*.48,H*.38,30,W*.5,H*.5,H*.82);
  bg.addColorStop(0,'#fffef9'); bg.addColorStop(.68,'#f7f0e2'); bg.addColorStop(1,'#e9dcc2');
  ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  // Fine paper grain-like lines, restrained so text remains legible.
  ctx.strokeStyle='rgba(166,126,55,.055)';ctx.lineWidth=1;
  for(let y=90;y<H-70;y+=22){ctx.beginPath();ctx.moveTo(70,y);ctx.lineTo(W-70,y);ctx.stroke();}
  // Double frame and corner ornaments.
  ctx.strokeStyle=gold;ctx.lineWidth=7;ctx.strokeRect(28,28,W-56,H-56);
  ctx.strokeStyle='rgba(184,139,53,.65)';ctx.lineWidth=2;ctx.strokeRect(48,48,W-96,H-96);
  ctx.strokeStyle=gold;ctx.lineWidth=3;
  [[68,68,1,1],[W-68,68,-1,1],[68,H-68,1,-1],[W-68,H-68,-1,-1]].forEach(([x,y,sx,sy])=>{
    ctx.beginPath();ctx.moveTo(x,y+sy*42);ctx.quadraticCurveTo(x,y,x+sx*42,y);ctx.stroke();
    ctx.beginPath();ctx.arc(x+sx*13,y+sy*13,5,0,Math.PI*2);ctx.stroke();
  });
  // Cross and LOGOS wordmark.
  ctx.save();ctx.strokeStyle=navy;ctx.lineWidth=7;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(W/2,78);ctx.lineTo(W/2,116);ctx.moveTo(W/2-17,91);ctx.lineTo(W/2+17,91);ctx.stroke();ctx.restore();
  center('LOGOS',151,'700 34px Georgia, "Noto Serif KR", serif',navy);
  center('말씀의 길 · 가톨릭 성경 통독',180,'500 17px "Noto Sans KR", sans-serif','#85704b');
  // Gold ribbon label.
  const ribbonY=205;
  ctx.fillStyle=isGrand?navy:(isBook?'#a77b2e':'#243b59');
  ctx.beginPath();ctx.moveTo(235,ribbonY);ctx.lineTo(845,ribbonY);ctx.lineTo(820,ribbonY+66);ctx.lineTo(260,ribbonY+66);ctx.closePath();ctx.fill();
  ctx.strokeStyle=paleGold;ctx.lineWidth=2;ctx.stroke();
  center(isProgramComplete?'성경통독 40주간 완주 인증':(isProgramWeekly?'성경통독 40주간 주간 마스터':(isGrand?'성경 전체 완독 인증':(isBook?'성경 권별 완독 인증':'성경 범위 완독 인증'))),ribbonY+43,'600 29px "Noto Serif KR", serif','#fff8e8');
  // Seal medallion.
  const mx=W/2,my=370;ctx.save();ctx.shadowColor='rgba(80,55,18,.18)';ctx.shadowBlur=14;ctx.shadowOffsetY=5;
  ctx.beginPath();ctx.arc(mx,my,66,0,Math.PI*2);ctx.fillStyle='#fdf8e9';ctx.fill();ctx.restore();
  ctx.beginPath();ctx.arc(mx,my,65,0,Math.PI*2);ctx.strokeStyle=gold;ctx.lineWidth=6;ctx.stroke();
  ctx.beginPath();ctx.arc(mx,my,54,0,Math.PI*2);ctx.strokeStyle=paleGold;ctx.lineWidth=2;ctx.stroke();
  ctx.strokeStyle=navy;ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(mx,my-25);ctx.lineTo(mx,my+20);ctx.moveTo(mx-19,my-10);ctx.lineTo(mx+19,my-10);ctx.stroke();
  center('✦',my+48,'18px Georgia, serif',gold);
  // Award title and completion statement.
  const titleY=480;
  fitLines(certTitle,W/2,titleY,850,54,'700 43px "Noto Serif KR", serif',ink,2);
  center(isProgramComplete?'가톨릭 성경 73권 전체를 완독하였습니다':(isProgramWeekly?(programWeek?('제'+programWeek+'주 과정을 마쳤습니다'):'한 주 과정을 마쳤습니다'):(isGrand?'성경 73권의 통독 여정을 완주하였습니다':(isBook?'성경 한 권을 처음부터 끝까지 읽었습니다':'성경의 해당 범위를 모두 읽었습니다'))),titleY+58,'500 20px "Noto Sans KR", sans-serif','#79694f');
  // Recipient name on a clear certificate line.
  center('이 인증서는',590,'400 18px "Noto Sans KR", sans-serif','#8a795d');
  const identity=memberName?(memberName+(baptismName?' · '+baptismName+' 세례명':'')):'말씀을 읽고 마음에 새긴 이';
  fitLines(identity,W/2,642,820,46,'700 34px "Noto Serif KR", serif',navy,2);
  ctx.strokeStyle='rgba(184,139,53,.7)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(300,665);ctx.lineTo(780,665);ctx.stroke();
  // Dates and reading scope.
  center('완독일  '+dateText(completedAt)+'     ·     발급일  '+dateText(issuedAt),710,'500 18px "Noto Sans KR", sans-serif','#6f624e');
  let detail='';
  if(isProgramWeekly&&rec&&rec.range) detail='제'+rec.week+'주 · '+rec.range;
  else if(isProgramWeekly) detail='성경통독 40주간 · 주간 마스터';
  else if(isProgramComplete) detail='성경통독 40주간 · 41주';
  else if(isBook&&def&&def.name) detail=def.name+' 전체';
  else if(isGrand) detail='구약성경 · 신약성경 전체';
  else detail=(def&&def.name)||'성경 통독 범위';
  center(detail,748,'600 19px "Noto Sans KR", sans-serif',navy);
  if(meta.stats&&(meta.stats.chaptersDone||meta.stats.versesDone)){
    const st=meta.stats;center('읽은 장 '+(st.chaptersDone||0)+(st.chaptersTotal?' / '+st.chaptersTotal:'')+'장',778,'400 15px "Noto Sans KR", sans-serif','#88785e');
  }
  // Scripture motto panel.
  const qx=130,qy=808,qw=820,qh=116;
  ctx.fillStyle='rgba(255,253,247,.88)';roundRect(ctx,qx,qy,qw,qh,13);ctx.fill();
  ctx.strokeStyle='rgba(184,139,53,.48)';ctx.lineWidth=1.5;roundRect(ctx,qx,qy,qw,qh,13);ctx.stroke();
  const quote=def&&def.sentence?('「'+def.sentence+'」'):'“주님의 말씀은 내 발에 등불이요, 내 길에 빛이니이다.”';
  fitLines(quote,W/2,qy+43,qw-70,27,'500 18px "Noto Serif KR", serif',ink,2);
  if(def&&def.ref) center('— '+def.ref,qy+94,'400 14px "Noto Sans KR", sans-serif','#88785e');
  // Footer signature, issue number.
  center('LOGOS 성경 통독 인증 드림',963,'600 20px "Noto Serif KR", serif','#9b742f');
  const footer=[seqNum!=null?'발급 순번 #'+seqNum:'',issueCount?issueCount+'회차':'',certNo].filter(Boolean).join('  ·  ');
  center(footer||kind,994,'400 12px "Noto Sans KR", sans-serif','#8b7b62');
  return cv;
}

function roundRect(ctx,x,y,w,h,r){
  const rr=Math.min(r,w/2,h/2);
  ctx.beginPath();
  ctx.moveTo(x+rr,y);
  ctx.arcTo(x+w,y,x+w,y+h,rr);
  ctx.arcTo(x+w,y+h,x,y+h,rr);
  ctx.arcTo(x,y+h,x,y,rr);
  ctx.arcTo(x,y,x+w,y,rr);
  ctx.closePath();
}

try{
  window.makeBadgeCertificateNo = makeBadgeCertificateNo;
  window.parseCertificateNo = parseCertificateNo;
  window.updateBadgeCertificateIdentity = updateBadgeCertificateIdentity;
  window.updateVaultCertificateIdentity = updateVaultCertificateIdentity;
  window.syncSettingsIdentity = syncSettingsIdentity;
  window.issueCertificateFromBadge = issueCertificateFromBadge;
  window.issueCertificateFromRead = issueCertificateFromRead;
  window.latestCertificateRecord = latestCertificateRecord;
  window.openLatestCertificate = openLatestCertificate;
}catch(e){}
