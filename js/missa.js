/* missa.js — 매일미사 온라인 조회 · 오늘의 말씀 보기 (B 확장 화면) */
'use strict';
let missaItems=[],currentMissaDate='',missaLoaded=false,missaRequestSeq=0;
// 설계도 4쪽: 보기 화면에는 전례독서와 복음만 둔다 (제1독서·화답송·제2독서·복음, 원문 순서).
// 화답송은 파서가 이미 별도 항목으로 나누므로 독서와 같은 덩어리가 아니라 따로 보여준다.
// 입당송·본기도·예물기도·영성체송 등은 이 화면에 싣지 않는다 (같은 데이터는 API가 그대로 둔다).
const MISSA_READING_TITLES=['제1독서','제2독서','화답송','복음'];
function setMissaStatus(message,isError=false){const el=$('missaStatus');el.textContent=message;el.classList.toggle('error',isError);$('missaRetry').classList.toggle('hidden',!isError)}
// 날짜 기준: 접속한 날짜(KST)의 전례를 따른다. 날짜가 바뀌면 다시 불러온다.
function missaDateIsStale(){
  if(!currentMissaDate) return true;
  try{
    const today=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Seoul'});
    return currentMissaDate!==today;
  }catch(e){ return false; }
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
  try{
    const url=today?'/api/missa?today=1':'/api/missa?date='+encodeURIComponent(date);
    const response=await fetch(url,{headers:{Accept:'application/json'}});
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
    $('missaContent').classList.remove('hidden');missaLoaded=true;
    setMissaStatus('한국어 매일미사를 원문에서 불러왔습니다.');
    // 오늘의 말씀 본문도 읽기 화면(C)과 같은 글꼴 설정을 쓴다.
    try{ applyTextStyle(); }catch(e){}
  }catch(error){
    if(request!==missaRequestSeq)return;
    missaLoaded=false;setMissaStatus('오늘의 말씀을 불러오지 못했습니다. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.',true);
  }
}

/* 배지: /js/badge-definitions.js, /js/badge-progress.js, /js/certificate-issue.js, /js/certificate-vault.js, /js/certificate-share.js */
