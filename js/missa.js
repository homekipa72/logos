/* missa.js — 매일미사 온라인 조회 */
'use strict';
let missaItems=[],currentMissaDate='',missaLoaded=false,missaRequestSeq=0;
function setMissaStatus(message,isError=false){const el=$('missaStatus');el.textContent=message;el.classList.toggle('error',isError);$('missaRetry').classList.toggle('hidden',!isError)}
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
    const list=$('missaReadings');list.replaceChildren();
    for(const section of data.mass.sections||[]){
      const card=document.createElement('article');card.className='card missa-reading';
      const heading=document.createElement('h3');heading.textContent=section.title;
      const text=document.createElement('p');text.className='textpage';text.textContent=section.text;
      card.append(heading,text);list.appendChild(card);
    }
    $('missaContent').classList.remove('hidden');missaLoaded=true;
    setMissaStatus('한국어 매일미사를 원문에서 불러왔습니다.');
  }catch(error){
    if(request!==missaRequestSeq)return;
    missaLoaded=false;setMissaStatus('매일미사를 불러오지 못했습니다. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.',true);
  }
}

/* 배지: /js/badge-definitions.js, /js/badge-progress.js, /js/certificate-issue.js, /js/certificate-vault.js, /js/certificate-share.js */
