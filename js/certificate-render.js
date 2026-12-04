/* certificate-render.js — 디자인 인증서 이미지(WebP) 위에 실제 값을 그려 PNG용 캔버스를 만듭니다.
 * 규격(칸 좌표·글자색)은 certificate-assets.js의 CERT_IMAGE_LAYOUTS가 소유합니다.
 * 규격이 없는 증표이거나 이미지를 불러오지 못하면 null/예외를 돌려주고,
 * 호출하는 badges.js가 코드로 그린 기본 인증서(renderBadgeShareCanvas)로 대체합니다.
 */
'use strict';
const certImageCache=new Map();
function loadCertificateImage(url){
  if(certImageCache.has(url)) return certImageCache.get(url);
  const p=new Promise((resolve,reject)=>{
    const img=new Image();
    img.decoding='async';
    img.onload=()=>resolve(img);
    img.onerror=()=>{ certImageCache.delete(url); reject(new Error('certificate image load failed: '+url)); };
    img.src=url;
  });
  certImageCache.set(url,p);
  return p;
}
/** cover 바깥 가장자리 4곳의 중앙값 색으로 칸을 덮을 색을 정합니다. */
function certificateCoverFill(ctx,x,y,w,h){
  const W=CERT_IMAGE_SIZE, pick=(sx,sy,sw,sh)=>{
    sx=Math.max(0,Math.min(W-1,Math.round(sx))); sy=Math.max(0,Math.min(W-1,Math.round(sy)));
    sw=Math.max(1,Math.min(W-sx,Math.round(sw))); sh=Math.max(1,Math.min(W-sy,Math.round(sh)));
    return ctx.getImageData(sx,sy,sw,sh).data;
  };
  const strips=[pick(x-10,y,4,h),pick(x+w+6,y,4,h),pick(x,y-8,w,3),pick(x,y+h+5,w,3)];
  const ch=[[],[],[]];
  strips.forEach(d=>{ for(let i=0;i<d.length;i+=4){ ch[0].push(d[i]); ch[1].push(d[i+1]); ch[2].push(d[i+2]); } });
  const med=a=>{ a.sort((p,q)=>p-q); return a[a.length>>1]||0; };
  return 'rgb('+med(ch[0])+','+med(ch[1])+','+med(ch[2])+')';
}
const CERT_FONT_SANS='"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
const CERT_FONT_SERIF='"Noto Serif KR","AppleMyungjo","Batang",serif';
function certificateDrawField(ctx,field,text){
  const [cx,cy,cw,ch]=field.cover;
  ctx.fillStyle=certificateCoverFill(ctx,cx,cy,cw,ch);
  ctx.fillRect(cx,cy,cw,ch);
  const value=text||'—';
  const fam=field.font==='serif'?CERT_FONT_SERIF:CERT_FONT_SANS;
  const font=s=>(field.weight||600)+' '+s+'px '+fam;
  const lines=field.wrap?certificateSplitNumber(value):[value];
  const longest=lines.reduce((a,b)=>b.length>a.length?b:a,'');
  const size=certificateFitSize((s,t)=>{ ctx.font=font(s); return ctx.measureText(t).width; },longest,field.size,field.maxW,field.min);
  ctx.font=font(size);
  ctx.textAlign=field.align==='left'?'left':'center';
  ctx.textBaseline='middle';
  ctx.fillStyle=field.ink||'#f4e9c2';
  const lh=Math.round(size*1.25);
  lines.forEach((line,i)=>{
    let out=line;
    if(ctx.measureText(out).width>field.maxW){
      while(out.length>1&&ctx.measureText(out+'…').width>field.maxW) out=out.slice(0,-1);
      out+='…';
    }
    ctx.fillText(out,field.x,field.y+(i-(lines.length-1)/2)*lh);
  });
}
/** @returns {Promise<HTMLCanvasElement|null>} 규격이 없는 증표는 null */
async function renderCertificateImageCanvas(def,count,meta,opts){
  const layout=def&&certificateImageLayout(def.id);
  if(!layout) return null;
  const img=await loadCertificateImage(certificateImageUrl(def.id));
  try{ if(document.fonts&&document.fonts.ready) await document.fonts.ready; }catch(e){}
  const N=CERT_IMAGE_SIZE;
  const cv=document.createElement('canvas'); cv.width=N; cv.height=N;
  const ctx=cv.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(img,0,0,N,N);
  layout.fields.forEach(f=>certificateDrawField(ctx,f,certificateFieldValue(f,meta)));
  const S=Math.round((opts&&opts.size)||N);
  if(S>=N) return cv;
  const small=document.createElement('canvas'); small.width=S; small.height=S;
  const sctx=small.getContext('2d'); sctx.imageSmoothingQuality='high'; sctx.drawImage(cv,0,0,S,S);
  return small;
}
try{ window.renderCertificateImageCanvas=renderCertificateImageCanvas; }catch(e){}
