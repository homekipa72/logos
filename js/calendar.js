/* calendar.js — 말씀 알림 ICS 내보내기 */
'use strict';
// ===== [확장 4] 말씀 알림: 캘린더(.ics) 내보내기 =====
function isMobileLike(){
  return /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&/Mac/.test(navigator.platform));
}
/** 모바일에서는 공유 시트(캘린더·사진 앱 등)로, 그 외에는 파일 다운로드로 저장 */
async function saveBlobFile(blob,filename,title){
  try{
    const file=new File([blob],filename,{type:blob.type});
    if(isMobileLike()&&navigator.canShare&&navigator.canShare({files:[file]})){
      try{ await navigator.share({files:[file],title:title||filename}); return 'shared'; }
      catch(e){ if(e&&e.name==='AbortError') return 'cancel'; }
    }
  }catch(e){}
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob); a.download=filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  return 'downloaded';
}
/** 같은 책의 연속 장은 묶어서 표기: 창세기 1–3장 · 탈출기 1장 */
function portionLabel(items){
  const groups=[];
  for(const it of items){
    const g=groups[groups.length-1];
    if(g&&g.book===it.book) g.chs.push(it.chapter); else groups.push({book:it.book,chs:[it.chapter]});
  }
  return groups.map(g=>{
    const runs=[]; let s0=g.chs[0], p0=s0;
    for(let i=1;i<=g.chs.length;i++){
      if(g.chs[i]===p0+1){ p0=g.chs[i]; continue; }
      runs.push(s0===p0?String(s0):s0+'–'+p0);
      s0=g.chs[i]; p0=s0;
    }
    return books[g.book][0]+' '+runs.join(', ')+unit(g.book);
  }).join(' · ');
}
/** 계획의 날짜별 분량 전체 (원래 일정 기준) */
function planSchedule(p){
  const seq=buildSeqForPlan(p), total=seq.length, out=[];
  if(!total||!p.days) return out;
  const d=new Date((p.start||start)+'T00:00:00');
  if(isNaN(d.getTime())) return out;
  let idx=0, guard=0;
  while(idx<p.days&&guard++<5000){
    if(!(p.skipSundays&&d.getDay()===0)){
      idx++;
      const {a,z}=chapterRangeForDay(idx,total,p.days);
      if(a<total) out.push({date:ymdLocal(d),day:idx,items:seq.slice(a,Math.min(z,total))});
    }
    d.setDate(d.getDate()+1);
  }
  return out;
}
function icsEsc(t){
  return String(t).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n');
}
/** RFC 5545: 75바이트 넘으면 줄바꿈 (한글 3바이트를 고려해 글자 단위로 자름) */
function icsFold(line){
  const enc=new TextEncoder();
  if(enc.encode(line).length<=73) return line;
  const out=[]; let cur='', bytes=0;
  for(const ch of line){
    const b=enc.encode(ch).length;
    if(bytes+b>73){ out.push(cur); cur=' '+ch; bytes=1+b; }
    else { cur+=ch; bytes+=b; }
  }
  out.push(cur);
  return out.join('\r\n');
}
function icsStamp(d){
  const z=n=>String(n).padStart(2,'0');
  return d.getUTCFullYear()+z(d.getUTCMonth()+1)+z(d.getUTCDate())+'T'+z(d.getUTCHours())+z(d.getUTCMinutes())+z(d.getUTCSeconds())+'Z';
}
function icsLocal(dateStr,h,m){
  const z=n=>String(n).padStart(2,'0');
  return dateStr.replace(/-/g,'')+'T'+z(h)+z(m)+'00';
}
function buildPlanIcs(p,entries,hh,mm,alarmMin){
  const programTitle=(typeof planProgramId==='function'&&planProgramId(p)==='chrono')?'연대순 통독':'말씀의 길';
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Logos//Bible Reading//KO','CALSCALE:GREGORIAN','METHOD:PUBLISH',
           'X-WR-CALNAME:'+icsEsc('Logos · '+p.name)];
  const stamp=icsStamp(new Date());
  const origin=/^https?:/.test(location.protocol)?location.origin+'/':'';
  for(const e of entries){
    const endTotal=hh*60+mm+30, eh=Math.floor(endTotal/60)%24, em=endTotal%60;
    const label=portionLabel(e.items);
    L.push('BEGIN:VEVENT',
      'UID:'+p.id+'-'+e.date+'@logos',
      'DTSTAMP:'+stamp,
      'DTSTART:'+icsLocal(e.date,hh,mm),
      'DTEND:'+icsLocal(e.date,eh,em),
      'SUMMARY:'+icsEsc('Logos · '+label),
      'DESCRIPTION:'+icsEsc(p.name+' '+e.day+'/'+p.days+'일차\n'+programTitle+': '+label+(origin?'\n'+origin:'')));
    if(origin) L.push('URL:'+origin);
    L.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+icsEsc(programTitle+': '+label),'TRIGGER:-PT'+alarmMin+'M','END:VALARM','END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.map(icsFold).join('\r\n')+'\r\n';
}
function renderIcsOptions(){
  const sel=$('icsPlan'); if(!sel) return;
  const cur=sel.value||(getActivePlan()&&getActivePlan().id)||'';
  sel.innerHTML=savedPlans.length
    ? savedPlans.map(p=>'<option value="'+safe(p.id)+'">'+safe(p.name)+'</option>').join('')
    : '<option value="">저장된 계획 없음</option>';
  if(savedPlans.some(p=>p.id===cur)) sel.value=cur;
  if($('icsTime')) $('icsTime').value=store.icsTime||'07:00';
  if($('icsAlarm')&&store.icsAlarm) $('icsAlarm').value=store.icsAlarm;
  if($('icsRange')&&store.icsRange) $('icsRange').value=store.icsRange;
}
async function exportPlanIcs(){
  const p=savedPlans.find(x=>x.id===$('icsPlan').value);
  if(!p){ toast('통독 계획을 먼저 저장해 주세요.'); return; }
  const t=($('icsTime').value||'07:00').split(':').map(Number);
  const alarm=+$('icsAlarm').value, range=$('icsRange').value;
  store.icsTime=$('icsTime').value||'07:00'; store.icsAlarm=String(alarm); store.icsRange=range;
  const today=ymdLocal(new Date());
  let entries=planSchedule(p).filter(e=>e.date>=today);
  if(range!=='all') entries=entries.slice(0,+range);
  if(!entries.length){ toast('내보낼 일정이 없습니다. 계획 기간이 이미 끝났는지 확인해 주세요.'); return; }
  const ics=buildPlanIcs(p,entries,t[0]||0,t[1]||0,alarm);
  const blob=new Blob([ics],{type:'text/calendar;charset=utf-8'});
  const r=await saveBlobFile(blob,'logos-'+p.name.replace(/[^\w가-힣]+/g,'_')+'.ics','Logos 알림');
  if(r!=='cancel') toast(entries.length+'일 분량의 알림 일정을 만들었습니다.');
}


try{ applyTheme(store.themePref||'light'); }catch(e){}
try{
  if(window.matchMedia){
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{
      if((store.themePref||'light')==='system') applyTheme('system');
    });
  }
}catch(e){}

// PWA: 서비스 워커 등록 (https 또는 localhost에서만)
if('serviceWorker' in navigator && (location.protocol==='https:'||location.hostname==='localhost')){
  window.addEventListener('load',()=>{
    navigator.serviceWorker.register('/sw.js').catch(e=>console.warn('SW 등록 실패',e));
  });
}

