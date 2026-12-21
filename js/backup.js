/* backup.js — JSON 백업·복원·동기화 코드 */
'use strict';
/* 설계 2-4번 + 화면 정리 A: 백업·동기화 상태는 환경 설정 카드가 전체를
 * 보여주고, 순례 지도 상단에는 백업이 없거나 오래됐을 때만 짧은 한 줄
 * 안내(backupReminderHtml)를 남긴다. 정상일 때는 지도에 아무것도 안 보인다.
 * - 마지막 JSON 백업: 이 기기 로컬 값(store.lastBackupAt) 기준, 날짜·경과일·
 *   경고 문구(30일 이상 "최신 백업이 필요합니다", 7일 이상 "최신 백업을 권장합니다").
 * - 마지막 클라우드 동기화 성공: 계정을 연결했을 때만 보인다. 계정 모달의
 *   "마지막 성공: …"과 같은 형식이다. 계정이 없으면 연결 안내 한 줄을 보인다.
 * - #syncStatus는 상태 표시가 아니라 동작 결과 메시지(일회성)라 이름을
 *   바꾸지 않고, 주석으로 뜻을 밝혀 둔다. */
function backupStatusHtml(){
  const last = store.lastBackupAt ? new Date(store.lastBackupAt) : null;
  if (!last || isNaN(last.getTime())) {
    return '아직 백업하지 않았습니다. <b>첫 백업을 권장합니다.</b>';
  }
  const age = Math.max(0, Math.floor((Date.now() - last.getTime()) / 86400000));
  let message = '';
  if (age >= 30) message = ' · <b>한 달 이상 지났습니다. 최신 백업이 필요합니다.</b>';
  else if (age >= 7) message = ' · <b>일주일 이상 지났습니다. 최신 백업을 권장합니다.</b>';
  else message = ' · 최근 백업이 완료되었습니다.';
  return '마지막 백업: ' + safe(last.toLocaleDateString('ko-KR')) +
    ' (' + age + '일 전)' + message;
}
/* v152: 동기화 상태는 6. 동기화 카드(#settingsSyncStatus)에 따로 보여준다. */
function syncStatusHtml(){
  try{
    const signedIn = typeof cloudState !== 'undefined' && cloudState && cloudState.currentUser;
    if(signedIn){
      const lastSync = (typeof safeStorageGet === 'function' && typeof LAST_SYNC_KEY !== 'undefined')
        ? safeStorageGet(LAST_SYNC_KEY) : null;
      const when = lastSync
        ? (typeof formatDate === 'function' ? formatDate(lastSync) : new Date(lastSync).toLocaleDateString('ko-KR'))
        : '기록 없음';
      return '마지막 클라우드 동기화 성공: ' + safe(String(when)) + ' (계정 기준)';
    }
    return '<span class="muted">계정을 연결하면 동기화 상태가 여기에 보입니다.</span>';
  }catch(e){ return ''; }
}
/* 화면 정리 A: 순례 지도 상단용 짧은 안내. 백업이 최근(7일 이내)이면
 * 빈 문자열이라 지도 흐름을 끊지 않는다. */
function backupReminderHtml(){
  const last = store.lastBackupAt ? new Date(store.lastBackupAt) : null;
  const link = ' <button type="button" class="alt pad-2-8-sm" data-action="gotoSettingsBackup">환경 설정으로</button>';
  if (!last || isNaN(last.getTime())) {
    return '백업이 아직 없습니다. 첫 백업을 권장합니다.' + link;
  }
  const age = Math.max(0, Math.floor((Date.now() - last.getTime()) / 86400000));
  if (age >= 30) return '백업이 한 달 이상 오래됐습니다. 최신 백업이 필요합니다.' + link;
  if (age >= 7) return '백업이 일주일 이상 오래됐습니다. 최신 백업을 권장합니다.' + link;
  return '';
}
function renderBackupStatus(){
  const mapEl = $('backupReminder');
  if (mapEl) mapEl.innerHTML = backupReminderHtml();
  const settingsEl = $('settingsBackupStatus');
  if (settingsEl) settingsEl.innerHTML = backupStatusHtml();
  const syncEl = $('settingsSyncStatus');
  if (syncEl) syncEl.innerHTML = syncStatusHtml();
}
function renderBackupReminder(){
  renderBackupStatus();
}

function pushRecoveryBackup(snapshot){
  let list=[];
  try{ list=JSON.parse(store.recoveryBackupList_v1||'[]'); if(!Array.isArray(list)) list=[]; }catch(e){ list=[]; }
  list.unshift({ at:new Date().toISOString(), data:snapshot });
  list=list.slice(0,3);
  store.recoveryBackupList_v1=JSON.stringify(list);
  return list.length;
}
function listRecoveryBackups(){
  try{ const list=JSON.parse(store.recoveryBackupList_v1||'[]'); return Array.isArray(list)?list:[]; }catch(e){ return []; }
}
function downloadRecoverySnapshot(){
  const list=listRecoveryBackups();
  let data=null;
  if(list.length) data=list[0].data;
  if(!data) return false;
  const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download='logos-recovery-'+ymdLocal(new Date())+'.json';
  a.click();
  URL.revokeObjectURL(a.href);
  return true;
}

function gatherBackup(){
  return {
    v:2,
    exportedAt:new Date().toISOString(),
    lastBackupAt:store.lastBackupAt||'',
    days, start, planType, customPeriods:customPeriodSet, customBooks:customBookSet,
    savedPlans, completedPlans, verseShelf, activePlanId, lastReadByPlan, planReadingState, cumulativeReading,
    chapterRead, verseRead, verseTotal, notes, badgeAwards, badgeCompleteSnap,
    // v180: 성경통독 40주간 상태(영상 진행·주간 마스터 발급)도 백업한다.
    program40weeks: (()=>{ try{ const s=JSON.parse(store.program40weeks_v1||'null'); return (s&&typeof s==='object'&&!Array.isArray(s))?s:null; }catch(e){ return null; } })(),
    hideNotes: store.hideNotes||'0',
    reading:{
      fontFamily: store.fontFamily||'',
      fontSize: store.fontSize||'',
      lineHeight: store.lineHeight||''
    }
  };
}
/** 백업 객체 형태 검사. v208부터 현재 형식(v:2)만 복원한다. */
function isValidBackup(data){
  if(!data||typeof data!=='object'||Array.isArray(data)) return false;
  if(data.v!==2) return false;
  const coreGroups=[
    Array.isArray(data.savedPlans),
    Array.isArray(data.notes),
    isPlainObj(data.chapterRead),
    isPlainObj(data.verseRead),
    isPlainObj(data.planReadingState)
  ].filter(Boolean).length;
  // {v:2}처럼 형식 번호만 있는 파일이나 한 항목만 흉내 낸 파일은 백업이 아니다.
  // 실제 내보내기는 빈 상태여도 계획·노트·읽음 기록의 핵심 묶음을 함께 담는다.
  if(coreGroups<3) return false;
  if(data.savedPlans!=null&&!Array.isArray(data.savedPlans)) return false;
  if(data.notes!=null&&!Array.isArray(data.notes)) return false;
  if(data.verseShelf!=null&&!Array.isArray(data.verseShelf)) return false;
  if(data.completedPlans!=null&&!Array.isArray(data.completedPlans)) return false;
  if(data.chapterRead!=null&&!isPlainObj(data.chapterRead)) return false;
  if(data.verseRead!=null&&!isPlainObj(data.verseRead)) return false;
  if(data.planReadingState!=null&&!isPlainObj(data.planReadingState)) return false;
  if(data.cumulativeReading!=null&&!isPlainObj(data.cumulativeReading)) return false;
  if(data.lastReadByPlan!=null&&!isPlainObj(data.lastReadByPlan)) return false;
  if(data.verseTotal!=null&&!isPlainObj(data.verseTotal)) return false;
  if(data.badgeAwards!=null&&!isPlainObj(data.badgeAwards)) return false;
  if(data.badgeCompleteSnap!=null&&!isPlainObj(data.badgeCompleteSnap)) return false;
  if(data.program40weeks!=null&&!isPlainObj(data.program40weeks)) return false;
  if(data.reading!=null&&!isPlainObj(data.reading)) return false;
  if(data.customPeriods!=null&&!Array.isArray(data.customPeriods)) return false;
  if(data.customBooks!=null&&!Array.isArray(data.customBooks)) return false;
  if(data.days!=null&&!Number.isFinite(Number(data.days))) return false;
  if(data.start!=null&&!/^\d{4}-\d{2}-\d{2}$/.test(String(data.start))) return false;
  if(data.planType!=null&&typeof data.planType!=='string') return false;
  return true;
}
/** 가져오기 직전 현재 데이터를 복구용으로 저장 (실패해도 복원은 진행) */
function snapshotCurrentForRecovery(){
  try{
    const snap=gatherBackup();
    snap._recoveryAt=new Date().toISOString();
    pushRecoveryBackup(snap);
    return true;
  }catch(e){
    return false;
  }
}

function exportData(){
  const data=gatherBackup();
  data.completedPlans=completedPlans; data.verseShelf=verseShelf;
  data.lastBackupAt=new Date().toISOString();
  const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download='logos-backup-'+ymdLocal(new Date())+'.json';
  a.click();
  URL.revokeObjectURL(a.href);
  store.lastBackupAt=new Date().toISOString();
  renderBackupStatus();
  if($('syncStatus')) $('syncStatus').textContent='JSON 파일을 다운로드했습니다. 다른 기기에서 JSON 가져오기로 불러오세요.';
}
async function importData(ev){
  const f=ev.target.files&&ev.target.files[0];
  if(!f)return;
  const reader=new FileReader();
  reader.onload=async ()=>{
    try{
      let data;
      try{ data=JSON.parse(reader.result); }catch(e){ throw new Error('JSON 형식이 아닙니다.'); }
      if(!isValidBackup(data)) throw new Error('Logos 백업 파일이 아니거나 내용이 비어 있습니다.');
      const planCount=Array.isArray(data.savedPlans)?data.savedPlans.length:0;
      const noteCount=Array.isArray(data.notes)?data.notes.length:0;
      const exported=data.exportedAt?('\n내보낸 시각: '+String(data.exportedAt).slice(0,19).replace('T',' ')):'';
      if(!(await appConfirm('현재 기기의 진도·묵상 노트·계획을 이 백업으로 덮어쓸까요?\n\n· 계획 '+planCount+'개 · 묵상 노트 '+noteCount+'개'+exported+'\n\n가져오기 전에 현재 데이터를 자동으로 백업해 둡니다.','백업 가져오기'))){
        if($('syncStatus')) $('syncStatus').textContent='가져오기를 취소했습니다.';
        return;
      }
      const snapped=snapshotCurrentForRecovery();
      await applyBackup(data,{skipConfirm:true});
      if($('syncStatus')) $('syncStatus').textContent='가져오기 완료 · '+f.name+(snapped?' · 이전 데이터는 복구 백업으로 보관됨':'');
      try{ toast('가져오기 완료'+(snapped?' (이전 데이터 보관됨)':'')); }catch(e){}
    }catch(e){
      if($('syncStatus')) $('syncStatus').textContent='가져오기 실패: '+(e&&e.message?e.message:'올바른 백업 파일인지 확인해 주세요.');
    }
  };
  reader.readAsText(f);
  ev.target.value='';
}
async function applyBackup(data,opts){
  try{ if(!opts||!opts.skipRecovery){ pushRecoveryBackup(gatherBackup()); } }catch(e){}

  opts=opts||{};
  if(!data||typeof data!=='object') throw new Error('invalid');
  if(!isValidBackup(data)) throw new Error('invalid backup shape');
  if(!opts.skipConfirm){
    const planCount=Array.isArray(data.savedPlans)?data.savedPlans.length:0;
    const noteCount=Array.isArray(data.notes)?data.notes.length:0;
    if(!(await appConfirm('현재 기기의 진도·묵상 노트·계획을 이 데이터로 덮어쓸까요?\n\n· 계획 '+planCount+'개 · 묵상 노트 '+noteCount+'개\n\n적용 전에 현재 데이터를 자동으로 백업해 둡니다.','데이터 적용'))){
      throw new Error('cancelled');
    }
    snapshotCurrentForRecovery();
  }
  if(data.chapterRead) chapterRead=data.chapterRead;
  if(data.verseRead) verseRead=data.verseRead;
  if(data.verseTotal) verseTotal=data.verseTotal;
  if(Array.isArray(data.notes)){ notes=data.notes; normalizeNotes(); }
  if(data.badgeAwards&&typeof data.badgeAwards==="object") badgeAwards=data.badgeAwards;
  if(data.badgeCompleteSnap&&typeof data.badgeCompleteSnap==="object") badgeCompleteSnap=data.badgeCompleteSnap;
  if(data.badgeAwards||data.badgeCompleteSnap){ try{saveBadgeState()}catch(e){} }
  // 프로그램 상태가 있는 백업만 복원한다.
  if(data.program40weeks&&typeof data.program40weeks==='object'&&!Array.isArray(data.program40weeks)){
    const p=data.program40weeks;
    let current={};
    try{ current=JSON.parse(store.program40weeks_v1||'{}')||{}; }catch(e){ current={}; }
    const deletedRuns={...((current.deletedRuns&&typeof current.deletedRuns==='object')?current.deletedRuns:{}),
      ...((p.deletedRuns&&typeof p.deletedRuns==='object'&&!Array.isArray(p.deletedRuns))?p.deletedRuns:{})};
    const backupRunId=p.runId||((p.startedAt||p.completedAt||Object.keys(p.video||{}).length||Object.keys(p.issued||{}).length)?'legacy-program40':null);
    if(backupRunId&&deletedRuns[backupRunId]&&current.status==='deleted'){
      store.program40weeks_v1=JSON.stringify({...current,deletedRuns});
    }else{
      store.program40weeks_v1=JSON.stringify({
        runId:backupRunId,
        status:['not_started','in_progress','paused','completed','deleted'].includes(p.status)?p.status:(p.completedAt?'completed':(backupRunId?'in_progress':'not_started')),
        startedAt:p.startedAt||null,
        pausedAt:p.pausedAt||null,
        completedDays:(p.completedDays&&typeof p.completedDays==='object'&&!Array.isArray(p.completedDays))?p.completedDays:{},
        video:(p.video&&typeof p.video==='object'&&!Array.isArray(p.video))?p.video:{},
        issued:(p.issued&&typeof p.issued==='object'&&!Array.isArray(p.issued))?p.issued:{},
        completedAt:p.completedAt||null,
        completedCertificateNo:typeof p.completedCertificateNo==='string'?p.completedCertificateNo:'',
        deletedRuns,
        runUpdatedAt:typeof p.runUpdatedAt==='string'?p.runUpdatedAt:null,
        showWeekday:p.showWeekday===true,
        startWeekday:(Number.isInteger(p.startWeekday)&&p.startWeekday>=1&&p.startWeekday<=7)?p.startWeekday:1,
        weekdaySettingUpdatedAt:typeof p.weekdaySettingUpdatedAt==='string'?p.weekdaySettingUpdatedAt:null
      });
    }
  }
  if(data.days) days=+data.days;
  if(data.start) start=data.start;
  if(data.planType) planType=data.planType;
  if(data.customPeriods) customPeriodSet=data.customPeriods;
  if(data.customBooks) customBookSet=data.customBooks;
  if(data.hideNotes!=null) store.hideNotes=data.hideNotes;
  if(typeof data.lastBackupAt==='string'&&data.lastBackupAt)store.lastBackupAt=data.lastBackupAt;
  // 저장된 말씀의 길 · 활성 계획 · 계획별 마지막 읽은 위치 · 읽기 설정
  if(Array.isArray(data.savedPlans)){ savedPlans=data.savedPlans.slice(0,4); persistPlans(); }
  if(Array.isArray(data.completedPlans)){ completedPlans=data.completedPlans; persistCompletedPlans(); }
  if(Array.isArray(data.verseShelf)){ verseShelf=data.verseShelf; persistVerseShelf(); }
  if(data.activePlanId!=null) setActivePlan(data.activePlanId);
  if(data.lastReadByPlan&&typeof data.lastReadByPlan==='object'){ lastReadByPlan=data.lastReadByPlan; persistLastRead(); }
  if(data.cumulativeReading&&typeof data.cumulativeReading==='object'){cumulativeReading=data.cumulativeReading;persistCumulativeReading()}
  if(data.planReadingState&&typeof data.planReadingState==='object'){planReadingState=data.planReadingState;savePlanReadingState();backfillCumulative()}
  store.planReadingMigrated_v1='1';
  if(data.reading&&typeof data.reading==='object'){
    const setSel=(id,v)=>{ const el=$(id); if(!el||!v) return; if([...el.options].some(o=>o.value===String(v))) el.value=String(v); };
    setSel('fontFamily',data.reading.fontFamily);
    setSel('fontSize',data.reading.fontSize);
    setSel('lineHeight',data.reading.lineHeight);
    applyTextStyle();
  }
  /* 5단계: 낡은 단일 계획 키(days·start·planType)는 복원 시 저장하지 않는다.
   * 저장하면 이관 조건이 다시 갖춰져, 마지막 계획을 삭제한 뒤 다시 들어오면
   * 계획이 되살아난다. in-memory 값(days·start·planType)은 그대로 둔다. */
  store.customPeriods=JSON.stringify(customPeriodSet);
  store.customBooks=JSON.stringify(customBookSet);
  store.notes=JSON.stringify(notes);
  saveVerseData();
  rebuildPlanSeq();
  // 계획 종류는 all·chrono 두 가지만 인정한다(v208).
  if(typeof setPlanTypeSelectValue==='function') setPlanTypeSelectValue(planType);
  else if($('planType')) $('planType').value=planType;
  if($('days')){
    if([90,180,365,730].includes(days)) $('days').value=String(days);
    else {$('days').value='customDays'; if($('customDays')) $('customDays').value=days; if($('customDaysWrap')) $('customDaysWrap').classList.remove('hidden');}
  }
  if($('start')) $('start').value=start;
  try{ renderSavedPlans(); }catch(e){}
  try{ renderReadPlanPreview(); }catch(e){}
  dashboard(); stats(); preview();
}
function copySyncCode(){
  if($('syncStatus')) $('syncStatus').textContent='동기화 코드 생성 중… (Web Worker)';
  const data=gatherBackup();
  const json=JSON.stringify(data);
  const bytes=new TextEncoder().encode(json);
  const buf=bytes.buffer.slice(0);
  workerCall('encode', buf, { transfer:[buf] }).then(code=>{
    return navigator.clipboard.writeText(code).then(()=>{
      if($('syncStatus')) $('syncStatus').textContent='동기화 코드를 클립보드에 복사했습니다. ('+Math.round(code.length/1024)+'KB)';
    }).catch(()=>{
      if($('syncCodeIn')) $('syncCodeIn').value=code;
      if($('syncStatus')) $('syncStatus').textContent='자동 복사가 막혀 입력칸에 코드를 넣었습니다. 직접 복사해 주세요.';
    });
  }).catch(e=>{
    if($('syncStatus')) $('syncStatus').textContent='코드 생성 실패: '+e.message;
  });
}
async function applySyncCode(){
  const code=($('syncCodeIn')&&$('syncCodeIn').value||'').trim();
  if(!code){if($('syncStatus')) $('syncStatus').textContent='코드를 붙여 넣어 주세요.';return;}
  if($('syncStatus')) $('syncStatus').textContent='복원 중… (Web Worker)';
  workerCall('decode', code).then(async data=>{
    if(!isValidBackup(data)) throw new Error('invalid backup shape');
    const planCount=Array.isArray(data.savedPlans)?data.savedPlans.length:0;
    const noteCount=Array.isArray(data.notes)?data.notes.length:0;
    if(!(await appConfirm('현재 기기의 진도·묵상 노트·계획을 이 동기화 코드로 덮어쓸까요?\n\n· 계획 '+planCount+'개 · 묵상 노트 '+noteCount+'개\n\n복원 전에 현재 데이터를 자동으로 백업해 둡니다.','동기화 복원'))){
      if($('syncStatus')) $('syncStatus').textContent='복원을 취소했습니다.';
      return;
    }
    const snapped=snapshotCurrentForRecovery();
    applyBackup(data,{skipConfirm:true});
    if($('syncStatus')) $('syncStatus').textContent='동기화 코드로 복원했습니다.'+(snapped?' · 이전 데이터는 복구 백업으로 보관됨':'');
    if($('syncCodeIn')) $('syncCodeIn').value='';
    try{ toast('복원 완료'+(snapped?' (이전 데이터 보관됨)':'')); }catch(e){}
  }).catch(e=>{
    if(e&&e.message==='cancelled') return;
    if($('syncStatus')) $('syncStatus').textContent='복원 실패: 코드가 손상되었거나 형식이 다릅니다.';
  });
}


