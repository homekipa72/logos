/* missa.js — 매일미사 온라인 조회 · 오늘의 말씀 보기 (B 확장 화면) */
'use strict';
let missaItems=[],currentMissaDate='',missaLoaded=false,missaRequestSeq=0;
// 설계도 4쪽: 보기 화면에는 전례독서와 복음만 둔다 (제1독서·화답송·제2독서·복음, 원문 순서).
// 화답송은 파서가 이미 별도 항목으로 나누므로 독서와 같은 덩어리가 아니라 따로 보여준다.
// 입당송·본기도·예물기도·영성체송 등은 이 화면에 싣지 않는다 (같은 데이터는 API가 그대로 둔다).
const MISSA_READING_TITLES=['제1독서','제2독서','화답송','복음'];
function setMissaStatus(message,isError=false){const el=$('missaStatus');el.textContent=message;el.classList.toggle('error',isError);$('missaRetry').classList.toggle('hidden',!isError)}
// 설계 2-2번 안 A: "오늘"은 기기 로컬 날짜 기준이다. 홈 날짜·계획 오늘 분량과
// 같은 기준이라, 미국 저녁에도 하루 뒤 미사가 나오지 않는다. KST는 목록에
// 기기 날짜가 없을 때만 서버가 폴백으로 쓴다.
function missaLocalDate(d){
  const t=d||new Date();
  const z=n=>String(n).padStart(2,'0');
  return t.getFullYear()+'-'+z(t.getMonth()+1)+'-'+z(t.getDate());
}
function missaDateIsStale(){
  if(!currentMissaDate) return true;
  try{ return currentMissaDate!==missaLocalDate(); }
  catch(e){ return false; }
}
function renderMissaNavigation(){
  const select=$('missaDate');select.replaceChildren();
  for(const item of missaItems){const option=document.createElement('option');option.value=item.date;option.textContent=(item.dateLabel||item.date)+' · '+item.title;select.appendChild(option)}
  if(currentMissaDate)select.value=currentMissaDate;
  const index=missaItems.findIndex(item=>item.date===currentMissaDate);
  $('missaPrev').disabled=index<=0;$('missaNext').disabled=index<0||index>=missaItems.length-1;
}
function moveMissaDate(delta){const index=missaItems.findIndex(item=>item.date===currentMissaDate);const next=missaItems[index+delta];if(next)loadMissa(next.date)}
async function loadMissa(date){
  const request=++missaRequestSeq;const today=!date;
  setMissaStatus('매일미사를 불러오는 중…');$('missaContent').classList.add('hidden');
  // 묶음 2: 본문이 오기 전 빈 화면 대신 스켈레톤을 보여준다.
  const skeleton=$('missaSkeleton');if(skeleton)skeleton.classList.remove('hidden');
  const note=$('missaFallbackNote');if(note)note.classList.add('hidden');
  try{
    // 오늘은 기기 로컬 날짜로 직접 요청한다. 목록에 그 날짜가 없으면(404)
    // 서버의 KST 오늘(today=1)로 폴백하고, 화면에 한국 날짜 기준임을 알린다.
    let url=today?'/api/missa?date='+encodeURIComponent(missaLocalDate()):'/api/missa?date='+encodeURIComponent(date);
    let response=await fetch(url,{headers:{Accept:'application/json'}});
    let usedFallback=false;
    if(today&&response.status===404){
      response=await fetch('/api/missa?today=1',{headers:{Accept:'application/json'}});
      usedFallback=true;
    }
    const data=await response.json();
    if(!response.ok)throw new Error(data.error||'매일미사 응답 오류');
    if(request!==missaRequestSeq)return;
    missaItems=Array.isArray(data.items)?data.items:[];
    currentMissaDate=data.mass.date;renderMissaNavigation();
    $('missaDateLabel').textContent=data.mass.dateLabel||data.mass.date;
    $('missaHeading').textContent=data.mass.heading||data.mass.title;
    const readings=(data.mass.sections||[]).filter(s=>MISSA_READING_TITLES.includes(s.title));
    if(!readings.length)throw new Error('오늘의 전례독서와 복음을 찾지 못했습니다.');
    const list=$('missaReadings');list.replaceChildren();
    for(const section of readings){
      const card=document.createElement('article');card.className='card missa-reading';
      // 표시 순서: 구분 라벨 → 출처(책·장·절) → 본문. 출처 없이 본문만 보여주지 않는다.
      const label=document.createElement('p');label.className='missa-reading-label';label.textContent=section.title;
      card.appendChild(label);
      if(section.source){
        const source=document.createElement('p');source.className='missa-reading-source';source.textContent=section.source;
        card.appendChild(source);
      }
      const text=document.createElement('p');text.className='textpage reading-text';text.textContent=section.text;
      card.appendChild(text);list.appendChild(card);
    }
    if(skeleton)skeleton.classList.add('hidden');
    $('missaContent').classList.remove('hidden');missaLoaded=true;
    setMissaStatus('한국어 매일미사를 원문에서 불러왔습니다.');
    // 폴백 안내: KST 오늘 날짜가 기기 날짜와 다를 때만 보여준다. 날짜가
    // 같으면 같은 미사라 안내가 필요 없다.
    if(usedFallback&&note&&data.mass.date!==missaLocalDate())note.classList.remove('hidden');
    // 오늘의 말씀 본문도 읽기 화면(C)과 같은 글꼴 설정을 쓴다.
    try{ applyTextStyle(); }catch(e){}
  }catch(error){
    if(request!==missaRequestSeq)return;
    if(skeleton)skeleton.classList.add('hidden');
    missaLoaded=false;setMissaStatus('오늘의 말씀을 불러오지 못했습니다. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.',true);
  }
}

/* 배지: /js/badge-definitions.js, /js/badge-progress.js, /js/certificate-issue.js, /js/certificate-vault.js, /js/certificate-share.js */
