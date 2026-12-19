/* cards.js — 공유 카드 (말씀·묵상·진도) */
'use strict';
// ===== [확장 6] 공유 카드 (말씀 · 묵상 · 진도) =====
const CARD_W=1080, CARD_H=1350;
const CARD_FONT='"Noto Serif KR","Nanum Myeongjo","AppleMyungjo","Apple SD Gothic Neo","Malgun Gothic",serif';
const CARD_THEMES={
  navy:{name:'남색',bg:'#172b43',fg:'#f4efe3',accent:'#e6d3a7',sub:'#aebbc8'},
  ivory:{name:'아이보리',bg:'#f7f4ed',fg:'#283342',accent:'#a98543',sub:'#78818a'},
  sage:{name:'초록',bg:'#2f4a3c',fg:'#f3f1e6',accent:'#dcc78c',sub:'#b5c4b8'}
};
let cardSpec=null, cardTheme=(store.cardTheme&&CARD_THEMES[store.cardTheme])?store.cardTheme:'navy';

function openCard(spec){
  if(spec.type==='verse'){
    const list=selectedVerseList();
    if(!list.length){ toast('카드에 넣을 절을 먼저 선택해 주세요.'); return; }
    spec={type:'verse',book:selectedBook,chapter:selectedChapter,nums:list.map(v=>v.n),
          text:list.map(v=>stripFootnotes(v.text)).join(' ')};
  } else if(spec.type==='note'){
    const n=notes.find(x=>x.id===spec.id); if(!n) return;
    spec={type:'note',note:Object.assign({},n)};
  } else if(spec.type==='progress'){
    const p=savedPlans.find(x=>x.id===spec.planId); if(!p) return;
    spec={type:'progress',planId:p.id};
  }
  cardSpec=spec;
  const box=$('cardThemes');
  box.innerHTML=Object.keys(CARD_THEMES).map(k=>'<button type="button" class="alt chip'+(k===cardTheme?' on':'')+'" data-action="setCardTheme" data-arg="'+k+'">'+CARD_THEMES[k].name+'</button>').join('');
  $('cardHint').textContent=spec.type==='verse'?'본문이 길면 줄여서 표시됩니다. 출처가 카드에 함께 들어갑니다.':(spec.type==='note'?'구절 참조·성경 본문·묵상이 함께 들어갑니다.':'');
  $('cardModal').classList.remove('hidden');
  drawCard();
}
function closeCard(){ $('cardModal').classList.add('hidden'); }
function setCardTheme(k){
  cardTheme=k; store.cardTheme=k;
  document.querySelectorAll('#cardThemes .chip').forEach(b=>b.classList.toggle('on',b.textContent===CARD_THEMES[k].name));
  drawCard();
}
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&$('cardModal')&&!$('cardModal').classList.contains('hidden')) closeCard(); });

/** 단어 단위로 줄바꿈, 너무 긴 단어는 글자 단위로 */
function wrapLines(ctx,text,maxW){
  const lines=[];
  for(const para of String(text).split('\n')){
    let cur='';
    for(const word of para.split(' ')){
      const trial=cur?cur+' '+word:word;
      if(ctx.measureText(trial).width<=maxW){ cur=trial; continue; }
      if(cur){ lines.push(cur); cur=''; }
      if(ctx.measureText(word).width<=maxW){ cur=word; continue; }
      for(const ch of word){
        if(ctx.measureText(cur+ch).width>maxW&&cur){ lines.push(cur); cur=ch; } else cur+=ch;
      }
    }
    lines.push(cur);
  }
  return lines;
}
function fitText(ctx,text,maxW,maxH,o){
  o=o||{}; const max=o.max||60, min=o.min||32, lh=o.lh||1.6, wt=o.weight||'400';
  for(let size=max;size>=min;size-=2){
    ctx.font=wt+' '+size+'px '+CARD_FONT;
    const lines=wrapLines(ctx,text,maxW);
    if(lines.length*size*lh<=maxH) return {size,lines,lh};
  }
  ctx.font=wt+' '+min+'px '+CARD_FONT;
  let lines=wrapLines(ctx,text,maxW);
  const maxLines=Math.max(1,Math.floor(maxH/(min*lh)));
  if(lines.length>maxLines){
    lines=lines.slice(0,maxLines);
    let last=lines[maxLines-1];
    while(last.length&&ctx.measureText(last+'…').width>maxW) last=last.slice(0,-1);
    lines[maxLines-1]=last+'…';
  }
  return {size:min,lines,lh};
}
function drawLines(ctx,fit,x,y,align){
  ctx.textAlign=align||'left'; ctx.textBaseline='top';
  fit.lines.forEach((ln,i)=>ctx.fillText(ln,x,y+i*fit.size*fit.lh));
}
function drawCross(ctx,cx,cy,h,th,color){
  ctx.strokeStyle=color; ctx.lineWidth=h*0.16; ctx.lineCap='round';
  ctx.beginPath(); ctx.moveTo(cx,cy-h/2); ctx.lineTo(cx,cy+h/2); ctx.moveTo(cx-h*0.28,cy-h*0.2); ctx.lineTo(cx+h*0.28,cy-h*0.2); ctx.stroke();
}
function drawCardBase(ctx,th,footerNote){
  ctx.fillStyle=th.bg; ctx.fillRect(0,0,CARD_W,CARD_H);
  ctx.strokeStyle=th.accent; ctx.globalAlpha=.5; ctx.lineWidth=3;
  ctx.strokeRect(40,40,CARD_W-80,CARD_H-80); ctx.globalAlpha=1;
  drawCross(ctx,CARD_W/2,150,92,th,th.accent);
  ctx.textBaseline='alphabetic'; ctx.textAlign='center';
  ctx.fillStyle=th.accent; ctx.font='600 40px '+CARD_FONT;
  ctx.fillText('Logos',CARD_W/2,CARD_H-110);
  if(footerNote){ ctx.fillStyle=th.sub; ctx.font='400 26px '+CARD_FONT; ctx.fillText(footerNote,CARD_W/2,CARD_H-66); }
}
function drawCard(){
  if(!cardSpec) return;
  const cv=$('cardCanvas'), ctx=cv.getContext('2d'), th=CARD_THEMES[cardTheme];
  const padX=120, textW=CARD_W-padX*2;
  if(cardSpec.type==='verse'){
    drawCardBase(ctx,th,'한국천주교주교회의 성경');
    ctx.fillStyle=th.accent; ctx.font='600 46px '+CARD_FONT; ctx.textAlign='center'; ctx.textBaseline='alphabetic';
    ctx.fillText(verseRefLabel(cardSpec.book,cardSpec.chapter,cardSpec.nums),CARD_W/2,330);
    const fit=fitText(ctx,cardSpec.text,textW,640,{max:58,min:32,lh:1.7});
    const h=fit.lines.length*fit.size*fit.lh;
    ctx.fillStyle=th.fg; ctx.font='400 '+fit.size+'px '+CARD_FONT;
    drawLines(ctx,fit,CARD_W/2,400+(640-h)/2,'center');
  } else if(cardSpec.type==='note'){
    const n=cardSpec.note;
    drawCardBase(ctx,th,fmtDay(n.date));
    let y=280;
    // 구절 참조
    if(n.verse){
      ctx.fillStyle=th.accent; ctx.font='600 40px '+CARD_FONT; ctx.textAlign='center'; ctx.textBaseline='alphabetic';
      ctx.fillText(n.verse,CARD_W/2,y+36); y+=70;
    }
    // 성경 본문 (있으면 함께 표시)
    const scripture = (n.verseText && String(n.verseText).trim() && n.verseText !== n.verse)
      ? String(n.verseText).trim() : '';
    if(scripture){
      const maxScriptureH = n.resolution ? 220 : 280;
      const sf = fitText(ctx, scripture, textW, maxScriptureH, {max:40, min:26, lh:1.55});
      const sh = sf.lines.length * sf.size * sf.lh;
      ctx.fillStyle = th.fg;
      ctx.font = '400 ' + sf.size + 'px ' + CARD_FONT;
      drawLines(ctx, sf, CARD_W/2, y + 10, 'center');
      y += sh + 36;
      // 구분선
      ctx.strokeStyle = th.accent; ctx.globalAlpha = .35; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(CARD_W/2 - 80, y); ctx.lineTo(CARD_W/2 + 80, y); ctx.stroke();
      ctx.globalAlpha = 1;
      y += 28;
    }
    // 묵상
    const hasRes = !!n.resolution;
    const remainH = Math.max(160, (hasRes ? 980 : 1100) - y);
    const fit = fitText(ctx, n.reflection || '', textW, remainH - (hasRes ? 120 : 0), {max:48, min:28, lh:1.65});
    const h = fit.lines.length * fit.size * fit.lh;
    ctx.fillStyle = th.fg;
    ctx.font = '400 ' + fit.size + 'px ' + CARD_FONT;
    drawLines(ctx, fit, CARD_W/2, y + 8, 'center');
    y += h + 24;
    if(hasRes){
      ctx.strokeStyle = th.accent; ctx.globalAlpha = .5; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(CARD_W/2 - 90, y); ctx.lineTo(CARD_W/2 + 90, y); ctx.stroke();
      ctx.globalAlpha = 1;
      const f2 = fitText(ctx, '다짐 · ' + n.resolution, textW, 140, {max:34, min:24, lh:1.5});
      ctx.fillStyle = th.sub;
      ctx.font = '400 ' + f2.size + 'px ' + CARD_FONT;
      drawLines(ctx, f2, CARD_W/2, y + 28, 'center');
    }
  } else if(cardSpec.type==='progress'){
    const p=savedPlans.find(x=>x.id===cardSpec.planId); if(!p) return;
    const pr=planProgress(p);
    const today=todayItemsForPlan(p);
    drawCardBase(ctx,th,ymdLocal(new Date()).replace(/-/g,'.'));
    ctx.textAlign='center'; ctx.textBaseline='alphabetic';
    const nf=fitText(ctx,p.name,textW,130,{max:56,min:34,lh:1.3,weight:'600'});
    ctx.fillStyle=th.fg; ctx.font='600 '+nf.size+'px '+CARD_FONT; drawLines(ctx,nf,CARD_W/2,270,'center');
    // 진도 링
    const cx=CARD_W/2, cy=620, r=215;
    ctx.lineWidth=36; ctx.lineCap='round';
    ctx.strokeStyle=th.sub; ctx.globalAlpha=.3; ctx.beginPath(); ctx.arc(cx,cy,r,0,Math.PI*2); ctx.stroke(); ctx.globalAlpha=1;
    if(pr.pct>0){
      ctx.strokeStyle=th.accent; ctx.beginPath(); ctx.arc(cx,cy,r,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.min(1,pr.pct/100)); ctx.stroke();
    }
    ctx.fillStyle=th.fg; ctx.font='700 150px '+CARD_FONT; ctx.textBaseline='middle'; ctx.fillText(pr.pct+'%',cx,cy-16);
    ctx.fillStyle=th.sub; ctx.font='400 38px '+CARD_FONT; ctx.fillText(pr.done+' / '+pr.total+' 완료',cx,cy+100);
    // 하단 정보
    ctx.textBaseline='alphabetic';
    const lines=[];
    lines.push(Math.min(pr.day,p.days)+'일차 / 총 '+p.days+'일');
    if(today.length) lines.push(((typeof planProgramId==='function'&&planProgramId(p)==='chrono')?'연대순 통독':'말씀의 길')+' · '+portionLabel(today));
    const st=noteStreak(); if(st>0) lines.push('연속 '+st+'일 기록');
    let y=930;
    lines.forEach((t,i)=>{
      const f=fitText(ctx,t,textW,60,{max:i===0?42:36,min:26,lh:1.3});
      ctx.fillStyle=i===0?th.fg:th.sub; ctx.font='400 '+f.size+'px '+CARD_FONT; drawLines(ctx,f,CARD_W/2,y,'center'); y+=f.lines.length*f.size*f.lh+22;
    });
  }
}
function saveCard(){
  const cv=$('cardCanvas');
  cv.toBlob(async blob=>{
    if(!blob){ toast('이미지를 만들지 못했습니다.'); return; }
    const r=await saveBlobFile(blob,'logos-card-'+ymdLocal(new Date())+'.png','Logos');
    if(r==='downloaded') toast('이미지를 저장했습니다.');
  },'image/png');
}
