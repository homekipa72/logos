/* certificate-share.js — 인증서 공유·저장 */

'use strict';

function buildBadgeShareText(def, count, meta){
  const pil=pilgrimageLabel(count);
  const nl=String.fromCharCode(10);
  const award=meta&&meta.award||{};
  let t='로고스 · '+badgeCertificateKind(def)+nl+def.name+(pil?' ('+pil+')':'');
  if(meta&&meta.memberName) t+=nl+'인증자: '+meta.memberName+(meta.baptismName?' ('+meta.baptismName+' 세례명)':'');
  if(award.lastAt) t+=nl+'완료일: '+new Date(award.lastAt).toLocaleDateString('ko-KR');
  if(award.certificateNo) t+=nl+'인증번호: '+award.certificateNo;
  t+=nl+'「'+def.sentence+'」';
  if(def.ref) t+=nl+'— '+def.ref;
  t+=nl+nl+'#말씀의길인증 #성경통독';
  return t;
}

async function shareBadge(){
  if(!currentBadgeShare) return;
  const {def,count}=currentBadgeShare;
  const meta=badgeCertificateMeta();
  const text=buildBadgeShareText(def, count, meta);
  const btn=$('badgeShareSaveBtn');
  if(btn){ btn.disabled=true; btn.textContent='준비 중…'; }
  const safeName=(def.name||'badge').replace(/[\/:*?"<>|\s]+/g,'-');
  const fileName='logos-'+safeName+'-'+(meta.award.certificateNo||'preview')+'.png';
  let blob=null;
  try{
    const cv=await renderCertificateCanvas(def, count, meta);
    blob=await new Promise(res=>cv.toBlob(res,'image/png',0.95));
  }catch(e){ console.warn('badge image', e); }
  if(btn){ btn.disabled=false; btn.textContent='공유·저장'; }
  if(blob){
    try{
      const file=new File([blob],fileName,{type:'image/png'});
      // 데스크톱 Chrome에서는 navigator.share()가 공유 시트를 열어 다운로드가
      // 일어나지 않고, 헤드리스에서는 공유 창이 뜨지 않아 그대로 멈춘다.
      // saveBlobFile()과 같은 기준(모바일만 공유 시트)으로 파일을 공유한다.
      if(typeof isMobileLike==='function' && isMobileLike() && navigator.canShare && navigator.canShare({files:[file]})){
        await navigator.share({ files:[file], title:def.name+' · 순례의 증표', text:text });
        return;
      }
    }catch(e){ if(e&&e.name==='AbortError') return; }
    try{
      if(typeof saveBlobFile==='function'){
        const r=await saveBlobFile(blob,fileName,'로고스 증표');
        if(r==='downloaded'||r==='shared'){
          try{ await navigator.clipboard.writeText(text); }catch(_){}
          if(typeof toast==='function') toast('증표 카드 이미지를 저장했습니다');
          else alert('증표 카드 이미지를 저장했습니다');
          return;
        }
      }
    }catch(e){}
  }
  try{
    if(navigator.share){ await navigator.share({title:def.name, text:text}); return; }
  }catch(e){ if(e&&e.name==='AbortError') return; }
  try{
    await navigator.clipboard.writeText(text);
    if(typeof toast==='function') toast('증표 문장을 복사했습니다');
    else alert('증표 문장을 복사했습니다');
  }catch(e){
    prompt('아래 문장을 복사하세요', text);
  }
}

try{
  window.shareBadge = shareBadge;
}catch(e){}
