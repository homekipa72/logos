/* stats.js — 통계 화면·Chart.js 바인딩 */
'use strict';
// Chart.js instances (실시간 바인딩)
let periodChart=null, testamentChart=null, otChart=null, ntChart=null, bookChart=null;


function updateCharts(){
  if(typeof Chart==='undefined') return;
  // init(1회 TypedArray) 후 완료 비트맵만 transfer
  const run = () => {
    const doneMap = packDoneMap();
    const buf = doneMap.buffer.slice(0); // transfer용 복사
    return workerCall('progress', {
      doneMap: new Uint8Array(buf),
      periodIds: periods.map(p => p.id)
    }, { transfer: [buf] });
  };
  const chain = _workerMetaReady ? run() : initWorkerMeta().then(run);
  chain.then(d => applyChartData(d)).catch(err => {
    console.warn('progress worker failed, fallback', err);
    applyChartData(computeProgressDataSync());
  });
}
function applyChartData(d){
  if(typeof Chart==='undefined'||!d) return;
  const labels=periods.map(p=>p.name);
  const data=periods.map(p=>d.perDone[p.id]||0);
  const totals=periods.map(p=>d.perTotal[p.id]||0);
  const colors=periods.map(p=>p.id===12?'#94a3b8':p.color);
  const pcts=periods.map((p,i)=>totals[i]?Math.round(100*data[i]/totals[i]):0);

  // 12시대 가로 막대
  const pCtx=$('periodChart');
  if(pCtx){
    if(periodChart){
      periodChart.data.labels=labels;
      periodChart.data.datasets[0].data=data;
      periodChart.data.datasets[0].backgroundColor=colors;
      periodChart.data.datasets[1].data=totals.map((t,i)=>Math.max(0,t-data[i]));
      periodChart.update('none'); // 실시간: 애니메이션 없이 즉시 반영
    } else {
      periodChart=new Chart(pCtx,{
        type:'bar',
        data:{
          labels,
          datasets:[
            {label:'완료', data, backgroundColor:colors, borderWidth:0, barPercentage:0.7},
            {label:'남음', data:totals.map((t,i)=>Math.max(0,t-data[i])), backgroundColor:'#e9e4d9', borderWidth:0, barPercentage:0.7}
          ]
        },
        options:{
          indexAxis:'y',
          responsive:true,
          maintainAspectRatio:false,
          animation:{duration:400},
          plugins:{
            legend:{display:true, position:'top'},
            tooltip:{callbacks:{
              afterLabel:(ctx)=>{
                if(ctx.datasetIndex!==0) return '';
                const i=ctx.dataIndex, t=totals[i]||0, v=data[i]||0;
                return t?('진행 '+Math.round(100*v/t)+'% ('+v+'/'+t+')'):'';
              }
            }}
          },
          scales:{
            x:{stacked:true, grid:{color:'rgba(128,128,128,0.25)'}, ticks:{precision:0}},
            y:{stacked:true, grid:{display:false}, ticks:{font:{size:11}}}
          }
        }
      });
    }
  }

  // 구약 / 신약 각각 도넛
  const otDone=d.otD||0, otTot=d.otT||1, ntDone=d.ntD||0, ntTot=d.ntT||1;
  const mkDonut=(canvasId, done, tot, label, color, storeKey)=>{
    const ctx=$(canvasId); if(!ctx) return null;
    const remain=Math.max(0,tot-done);
    const existing = storeKey==='ot'?otChart:ntChart;
    if(existing){
      existing.data.datasets[0].data=[done, remain];
      existing.update('none');
      return existing;
    }
    return new Chart(ctx,{
      type:'doughnut',
      data:{
        labels:[label+' 완료', label+' 남음'],
        datasets:[{ data:[done, remain], backgroundColor:[color, '#e9e4d9'], borderWidth:0 }]
      },
      options:{
        responsive:true, maintainAspectRatio:false, cutout:'68%',
        plugins:{
          legend:{position:'bottom', labels:{boxWidth:12, font:{size:11}}},
          tooltip:{callbacks:{label:(c)=>{
            const v=c.raw||0; const p=tot?Math.round(100*v/tot):0;
            return ' '+c.label+': '+v+'장 ('+p+'%)';
          }}}
        }
      }
    });
  };
  otChart = mkDonut('otChart', otDone, otTot, '구약', '#172b43', 'ot') || otChart;
  ntChart = mkDonut('ntChart', ntDone, ntTot, '신약', '#C9A227', 'nt') || ntChart;
  // also text bars
  if($('testamentProgress')){
    const otP=otTot?Math.round(100*otDone/otTot):0;
    const ntP=ntTot?Math.round(100*ntDone/ntTot):0;
    $('testamentProgress').innerHTML=
      '<div class="mt-8"><div class="metric-row"><span>구약</span><span class="muted">'+otDone+' / '+otTot+' · '+otP+'%</span></div><div class="progress"><span data-pct="'+otP+'" class="progress-ot"></span></div></div>'+
      '<div class="mt-8"><div class="metric-row"><span>신약</span><span class="muted">'+ntDone+' / '+ntTot+' · '+ntP+'%</span></div><div class="progress"><span data-pct="'+ntP+'" class="progress-nt"></span></div></div>';
  }

  // 책별 상위 완료율
  const bCtx=$('bookChart');
  if(bCtx){
    const bs=(d.bookStats||[]).map(x=>({...x, name:x.name||(books[x.bi]?books[x.bi][0]:'?')}));
    const bl=bs.map(x=>x.name.length>8?x.name.slice(0,7)+'…':x.name);
    const bp=bs.map(x=>Math.round(x.pct*100));
    if(bookChart){
      bookChart.data.labels=bl;
      bookChart.data.datasets[0].data=bp;
      bookChart.update('none');
    } else {
      bookChart=new Chart(bCtx,{
        type:'bar',
        data:{
          labels:bl,
          datasets:[{label:'완료율 %', data:bp, backgroundColor:'#172b43', borderWidth:0, borderRadius:4}]
        },
        options:{
          responsive:true,
          maintainAspectRatio:false,
          plugins:{legend:{display:false}, tooltip:{callbacks:{
            label:(ctx)=>{
              const i=ctx.dataIndex, x=bs[i];
              return x?(' '+x.done+'/'+x.total+' · '+Math.round(x.pct*100)+'%'):'';
            }
          }}},
          scales:{
            y:{min:0, max:100, ticks:{callback:v=>v+'%'}, grid:{color:'rgba(128,128,128,0.25)'}},
            x:{ticks:{font:{size:10}}, grid:{display:false}}
          }
        }
      });
    }
  }

  // 텍스트 보조 (막대 아래 요약) — 실시간 동일 데이터
  if($('periodProgress')){
    $('periodProgress').innerHTML=periods.map((p,i)=>{
      const t=totals[i], v=data[i], pct=pcts[i];
      return '<span class="chip-margin"><span class="swatch-sm" data-bg="'+colors[i]+'"></span>'+p.name+' '+pct+'%</span>';
    }).join('');
  }
  if($('testamentProgress')){
    const otP=d.otT?Math.round(d.otD/d.otT*100):0, ntP=d.ntT?Math.round(d.ntD/d.ntT*100):0;
    $('testamentProgress').innerHTML=
      '<div class="mt-8"><div class="metric-row"><span>구약</span><span class="muted">'+d.otD+' / '+d.otT+' · '+otP+'%</span></div><div class="progress"><span data-pct="'+otP+'" class="progress-ot"></span></div></div>'+
      '<div class="mt-8"><div class="metric-row"><span>신약</span><span class="muted">'+d.ntD+' / '+d.ntT+' · '+ntP+'%</span></div><div class="progress"><span data-pct="'+ntP+'" class="progress-nt"></span></div></div>';
  }
}


/* ── 말씀의 길 3단계 순례 지도 (조합형 A · 설계도 5쪽) ─────────────────────
 * 통독 현황(#stats)의 얼굴을 카드 목록에서 금선 지도로 바꾼다. 진도 데이터는
 * 그대로 쓴다: 책별 완료는 전역 통독 기록 chapterRead, 현재 위치는 활성 계획의
 * 아직 안 읽은 첫 분량(없으면 누적 기록의 첫 미완독 책). 범위 구분·책 순서·
 * 장 수는 data.js와 CERT_ERAS를 그대로 쓰고, 저장 키를 만들지 않는다.
 * 점 상태(설계도 5쪽·시안 A): 다 읽은 책은 시대 색으로 채우고, 지금 읽는 책은
 * 금색 테두리로 밝히고, 아직 안 읽은 책은 흐리게 둔다. 시대 색은 점과 범위
 * 라벨의 작은 지점에만 쓴다. */
const PILGRIM_MAP_W = 360;
const PILGRIM_MAP_H = 520;
/* 시대 색은 설계도 2쪽 표(모세오경 빨강, 역사서 초록, 시서와 지혜서 보라,
 * 예언서 파랑, 복음서 머스터드 골드, 사도행전·서간·요한 묵시록 은백)를 쓴다.
 * 은백은 종이빛 바탕에서 보이게 채움(#d8d5cc)과 선(#8f8a7d)을 나눈다. */
const PILGRIM_MAP_ROWS = [
  { id:'pentateuch', label:'모세오경', color:'#dc2626', line:'#dc2626', range:[0,4] },
  { id:'history', label:'역사서', color:'#16a34a', line:'#16a34a', range:[5,20] },
  { id:'wisdom', label:'시서와 지혜서', color:'#7c3aed', line:'#7c3aed', range:[21,27] },
  { id:'prophets', label:'예언서', color:'#0ea5e9', line:'#0ea5e9', range:[28,45] },
  { id:'gospels', label:'복음서', color:'#C9A227', line:'#C9A227', range:[46,49] },
  { id:'acts', label:'사도행전', color:'#d8d5cc', line:'#8f8a7d', range:[50,50] },
  { id:'epistles', label:'서간', color:'#d8d5cc', line:'#8f8a7d', range:[51,71] },
  { id:'revelation', label:'요한 묵시록', color:'#d8d5cc', line:'#8f8a7d', range:[72,72] },
];
let pilgrimSelectedBook = null;

function pilgrimEraForBook(bi){
  for(const e of PILGRIM_MAP_ROWS){ if(bi>=e.range[0]&&bi<=e.range[1]) return e; }
  return PILGRIM_MAP_ROWS[0];
}
/* 73개 점의 위치. 범위를 한 줄씩 구불구불 이어 배치한다. 순서는 책 순서와 같다.
 * 5단계: 뱀 방향은 줄 홀짝이 아니라 앞 줄이 끝난 쪽으로 잇는다. 한 권짜리 줄은
 * 방향을 바꾸지 않으므로 홀짝으로 정하면 사도행전(오른쪽 끝) 다음 서간이
 * 왼쪽에서 시작해 지도 전체를 가로지르는 긴 대각선이 생겼다. 방향을 이어가면
 * 모든 행 연결이 짧은 수직 곡선이 된다.
 * 줄마다 완만한 물결(진폭 6, 줄 양끝에서는 0)도 준다. Catmull-Rom은 일직선
 * 점들 사이에서는 직선이 되므로, 물결이 없으면 행이 직선 점선으로 보인다. */
function pilgrimMapPositions(){
  const pts=[];
  let ltr=true;
  PILGRIM_MAP_ROWS.forEach((era,ri)=>{
    const n=era.range[1]-era.range[0]+1;
    const y=52+ri*58;
    for(let k=0;k<n;k++){
      const bi=era.range[0]+k;
      const t=n===1?0:k/(n-1);
      /* 한 권짜리 줄(사도행전·요한 묵시록)은 뱀이 들어오는 쪽 끝에 둔다. */
      const x=n===1?(ltr?28:PILGRIM_MAP_W-28):28+(ltr?k:(n-1-k))*(304/(n-1));
      const wy=y+Math.round(6*Math.sin(2*Math.PI*t)*10)/10;
      pts.push({bi, x:Math.round(x*10)/10, y:wy, era:era.id});
    }
    if(n>1) ltr=!ltr;
  });
  return pts;
}
/* 금선 경로를 부드러운 곡선으로 그린다. 직선(L) 다각선이 아니라 Catmull-Rom을
 * 3차 베지에 곡선으로 바꿔, 행과 행을 잇는 직각 꺾임과 긴 대각선을 굽이치는
 * 금선으로 만든다(설계도 5쪽 "굽이치는 금선"). 곡선은 모든 점을 지난다.
 * 지나온 길(실선)과 아직 길(점선)이 같은 경로를 쓰므로 둘 다 곡선이 된다. */
function pilgrimMapPath(pts){
  if(!pts.length) return '';
  if(pts.length===1) return 'M'+pts[0].x+' '+pts[0].y;
  const r=function(v){ return Math.round(v*10)/10; };
  let d='M'+pts[0].x+' '+pts[0].y;
  for(let i=0;i<pts.length-1;i++){
    const p0=pts[i-1]||pts[i], p1=pts[i], p2=pts[i+1], p3=pts[i+2]||p2;
    const c1x=p1.x+(p2.x-p0.x)/6, c1y=p1.y+(p2.y-p0.y)/6;
    const c2x=p2.x-(p3.x-p1.x)/6, c2y=p2.y-(p3.y-p1.y)/6;
    d+=' C'+r(c1x)+' '+r(c1y)+' '+r(c2x)+' '+r(c2y)+' '+p2.x+' '+p2.y;
  }
  return d;
}
function pilgrimBookDone(bi){
  const total=books[bi]?books[bi][2]:0;
  let done=0;
  for(let c=1;c<=total;c++){ if(chapterRead[verseKey(bi,c)]) done++; }
  return {done,total};
}
/* 현재 위치: 활성 계획이 있으면 그 계획에서 아직 안 읽은 첫 분량의 책,
 * 없으면 누적 기록에서 첫 미완독 책. 73권을 다 읽었으면 null이다.
 * 홈의 "오늘의 순례"와 같은 기록에서 나오므로, 계획이 있을 때 두 화면의
 * 현재 위치는 같은 책을 가리킨다(설계도 5쪽 홈과 연결). */
function pilgrimCurrentBook(){
  try{
    const p=typeof getActivePlan==='function'?getActivePlan():null;
    if(p){
      const seq=buildSeqForPlan(p);
      for(const it of seq){ if(!planChapterDone(p.id,verseKey(it.book,it.chapter))) return +it.book; }
    }
  }catch(e){}
  for(let bi=0;bi<books.length;bi++){ const d=pilgrimBookDone(bi); if(d.done<d.total) return bi; }
  return null;
}
function pilgrimBookState(bi,current){
  const d=pilgrimBookDone(bi);
  if(d.total>0&&d.done>=d.total) return 'done';
  if(bi===current) return 'current';
  return 'unread';
}
/* 조사: 받침이 있는 이름은 '으로', 없는 이름은 '로' (시편으로, 레위기로). */
function pilgrimEulo(name){
  const last=name.charCodeAt(name.length-1);
  return (last>=0xAC00&&last<=0xD7A3&&(last-0xAC00)%28!==0)?'으로':'로';
}
/* 이정표 문구: 퍼센트 숫자보다 "창세기에서 레위기로" 같은 다음 책 문장을 앞세운다. */
function pilgrimMilestone(current){
  if(current==null) return '73권을 모두 읽었습니다 · 새로운 순례를 시작해 보세요';
  const cur=books[current][0];
  if(current>=books.length-1) return '마지막 이정표 · '+cur+'을 읽고 있습니다';
  const next=books[current+1][0];
  return '다음 이정표 · '+cur+'에서 '+next+pilgrimEulo(next);
}
function pilgrimFirstUnreadChapter(bi){
  const total=books[bi]?books[bi][2]:0;
  for(let c=1;c<=total;c++){ if(!chapterRead[verseKey(bi,c)]) return c; }
  return 1;
}
/* 상세 카드 HTML. 범위 이름·읽기 상태·이어서 읽기 버튼을 보여준다(설계도 5쪽).
 * 다 읽은 책은 1장부터 다시 읽는다. */
function pilgrimDetailHtml(bi){
  const era=typeof eraLabelForBook==='function'?eraLabelForBook(bi):pilgrimEraForBook(bi).label;
  const d=pilgrimBookDone(bi);
  const cur=pilgrimCurrentBook();
  const st=pilgrimBookState(bi,cur);
  const stateText=st==='done'?'다 읽었습니다':st==='current'?'지금 읽는 책입니다':'아직 읽지 않았습니다';
  return '<div class="pilgrim-detail-era" data-era-color="'+pilgrimEraForBook(bi).line+'">'+safe(era)+'</div>'
    +'<h3 class="pilgrim-detail-book">'+safe(books[bi][0])+'</h3>'
    +'<p class="pilgrim-detail-state">'+stateText+' · '+d.done+'/'+d.total+'장</p>'
    +'<button type="button" class="pilgrim-detail-cta" data-action="openPilgrimBook" data-book="'+bi+'" aria-label="'+safe(books[bi][0])+' 이어서 읽기">이어서 읽기</button>';
}
/* 지도 안쪽 HTML(점·범위 라벨·금선). 위치·색은 renderPilgrimMap에서 JS로 입힌다. */
function pilgrimMapInnerHtml(current,selected){
  const pts=pilgrimMapPositions();
  const upto=current==null?pts.length:pts.findIndex(p=>p.bi===current)+1;
  let html='<svg class="pilgrim-svg" viewBox="0 0 '+PILGRIM_MAP_W+' '+PILGRIM_MAP_H+'" aria-hidden="true">'
    +'<path class="pilgrim-route" d="'+pilgrimMapPath(pts)+'"/>'
    +'<path class="pilgrim-traveled" d="'+pilgrimMapPath(pts.slice(0,Math.max(upto,1)))+'"/>'
    +'</svg>';
  /* 범위 라벨은 여덟 줄 모두 같은 자리(각 줄의 시작 쪽 왼쪽, 줄 위)에 둔다.
   * 짝수·홀수 줄마다 왼쪽·오른쪽을 번갈아 쓰면 지도가 지그재그로 보여
   * 조잡해진다. */
  html+=PILGRIM_MAP_ROWS.map((era,ri)=>{
    const y=52+ri*58;
    return '<span class="pilgrim-range" data-px="8" data-py="'+(y-16)+'" data-era-color="'+era.line+'"><i data-era-dot="'+era.line+'"></i>'+safe(era.label)+'</span>';
  }).join('');
  html+=pts.map(p=>{
    const st=pilgrimBookState(p.bi,current);
    const d=pilgrimBookDone(p.bi);
    const label=books[p.bi][0]+' · '+(st==='done'?'다 읽음':st==='current'?'지금 읽는 책':'아직 안 읽음')+' · '+d.done+'/'+d.total+'장';
    return '<button type="button" class="pilgrim-dot is-'+st+(p.bi===selected?' is-selected':'')+'" data-action="selectPilgrimBook" data-book="'+p.bi+'" data-px="'+p.x+'" data-py="'+p.y+'" data-era-color="'+pilgrimEraForBook(p.bi).line+'" data-era-fill="'+pilgrimEraForBook(p.bi).color+'" aria-label="'+safe(label)+'" aria-pressed="'+(p.bi===selected)+'"></button>';
  }).join('');
  return html;
}
function renderPilgrimMap(){
  const box=$('pilgrimMap'); if(!box) return;
  const current=pilgrimCurrentBook();
  const selected=(pilgrimSelectedBook!=null&&pilgrimSelectedBook>=0&&pilgrimSelectedBook<books.length)?pilgrimSelectedBook:(current==null?books.length-1:current);
  const ms=$('pilgrimMapMilestone'); if(ms) ms.textContent=pilgrimMilestone(current);
  box.innerHTML=pilgrimMapInnerHtml(current,selected);
  // 위치·색은 JS에서 입힌다(CSP: 인라인 style 속성을 쓰지 않는다).
  box.querySelectorAll('[data-px]').forEach(function(el){
    el.style.left=(Number(el.getAttribute('data-px'))/PILGRIM_MAP_W*100)+'%';
    el.style.top=(Number(el.getAttribute('data-py'))/PILGRIM_MAP_H*100)+'%';
  });
  box.querySelectorAll('.pilgrim-range').forEach(function(el){ el.style.color=el.getAttribute('data-era-color')||''; });
  box.querySelectorAll('.pilgrim-range i').forEach(function(el){ el.style.background=el.getAttribute('data-era-dot')||''; });
  box.querySelectorAll('.pilgrim-dot').forEach(function(el){
    const eraFill=el.getAttribute('data-era-fill'), eraLine=el.getAttribute('data-era-color');
    if(el.classList.contains('is-done')){ el.style.background=eraFill; el.style.borderColor=eraLine; }
    else if(el.classList.contains('is-current')){ el.style.background='#FDFBF5'; el.style.borderColor='#C9A227'; }
    else { el.style.background='#FDFBF5'; el.style.borderColor=eraLine; }
  });
  renderPilgrimMapDetail(selected);
}
function renderPilgrimMapDetail(bi){
  const el=$('pilgrimMapDetail'); if(!el) return;
  el.innerHTML=pilgrimDetailHtml(bi);
  const era=el.querySelector('.pilgrim-detail-era');
  if(era) era.style.color=era.getAttribute('data-era-color')||'';
}
/* 지도에서 점을 누르면 아래 상세 카드가 그 책으로 바뀐다(설계도 5쪽). */
function selectPilgrimBook(bi){
  bi=+bi; if(!Number.isInteger(bi)||bi<0||bi>=books.length) return;
  pilgrimSelectedBook=bi;
  const box=$('pilgrimMap');
  if(box){
    box.querySelectorAll('.pilgrim-dot').forEach(function(el){
      const on=+el.getAttribute('data-book')===bi;
      el.classList.toggle('is-selected',on);
      el.setAttribute('aria-pressed',on?'true':'false');
    });
  }
  renderPilgrimMapDetail(bi);
  /* 상세 카드는 지도 바로 아래에 있다. 지도가 길어 화면 아래에 가려질 수
   * 있으니, 점을 누르면 카드가 보이도록 필요할 때만 스크롤한다. */
  const detail=$('pilgrimMapDetail');
  if(detail&&typeof detail.scrollIntoView==='function') detail.scrollIntoView({block:'nearest'});
}
/* 상세 카드의 "이어서 읽기": 그 책의 첫 안 읽은 장으로 읽기 화면에 들어간다.
 * 그 책을 포함한 계획이 있으면 그 계획 범위로, 없으면 계획 없이 전체 범위로 읽는다.
 * 활성 계획 자체는 바꾸지 않는다. */
function openPilgrimBook(bi){
  bi=+bi; if(!Number.isInteger(bi)||bi<0||bi>=books.length) return;
  const ch=pilgrimFirstUnreadChapter(bi);
  let planId='';
  try{
    for(const p of (savedPlans||[])){
      const seq=buildSeqForPlan(p);
      if(seq.some(function(it){ return +it.book===bi; })){ planId=p.id; break; }
    }
  }catch(e){}
  view('read', planId||undefined);
  selectBook(bi);
  selectChapter(ch);
  renderReadPlanPreview();
}

function stats(){
  renderPilgrimMap();
  renderBackupReminder();
  if($('chartDetails')) $('chartDetails').open = window.innerWidth >= 760;
  updateCharts();
  renderPlanItemProgress();

  const total = Math.max(1, books.reduce((n,b)=>n+(Number(b[2])||0),0));
  const doneKeys = Object.keys(chapterRead).filter(k => {
    if(!chapterRead[k]) return false;
    const parts=k.split(':').map(Number), bi=parts[0], ch=parts[1];
    return Number.isInteger(bi)&&Number.isInteger(ch)&&bi>=0&&bi<books.length&&ch>=1&&ch<=books[bi][2];
  });
  const pct = Math.min(100, Math.round(doneKeys.length / total * 100));
  const verseKeys = Object.keys(verseRead);
  const verseCount = verseKeys.reduce((n,k)=>n+(verseRead[k]||[]).length, 0);
  const bookSet = new Set([...verseKeys, ...doneKeys].map(k => k.split(':')[0]));

  if($('sDone')) $('sDone').textContent = doneKeys.length;
  if($('sPct')) $('sPct').textContent = pct + '%';
  if($('sNotes')) $('sNotes').textContent = (typeof notes!=='undefined'&&notes)?notes.length:0;
  if($('sVerses')) $('sVerses').textContent = verseCount;
  if($('sChapters')) $('sChapters').textContent = doneKeys.length;
  if($('sBooks')) $('sBooks').textContent = bookSet.size;

  let cumDone = [];
  try{ cumDone = Object.values(cumulativeReading||{}).filter(r=>r&&r.done); }catch(e){ cumDone=[]; }
  const uniqueKeys = new Set(cumDone.map(r=>r.key));
  if($('sCumPlanCh')) $('sCumPlanCh').textContent = cumDone.length;
  if($('sCumUnique')) $('sCumUnique').textContent = uniqueKeys.size;

  if($('overallRing')) $('overallRing').style.setProperty('--pct', String(pct));
  if($('overallRingCaption')) $('overallRingCaption').textContent = doneKeys.length + ' / ' + total + '장';

  // 구약·신약 텍스트 바 (차트와 병행)
  let otD=0, otT=0, ntD=0, ntT=0;
  for(let bi=0; bi<books.length; bi++){
    const n=books[bi][2];
    if(bi<46) otT+=n; else ntT+=n;
    for(let c=1;c<=n;c++){
      if(chapterRead[verseKey(bi,c)]){
        if(bi<46) otD++; else ntD++;
      }
    }
  }
  const otP = otT?Math.round(100*otD/otT):0;
  const ntP = ntT?Math.round(100*ntD/ntT):0;
  if($('testamentProgress')){
    $('testamentProgress').innerHTML =
      '<div class="stats-bar-block">'+
        '<div class="row justify-between"><span><b>구약</b></span><span class="muted">'+otD+' / '+otT+'장 · '+otP+'%</span></div>'+
        '<div class="progress" role="progressbar" aria-valuenow="'+otP+'" aria-valuemin="0" aria-valuemax="100" aria-label="구약 '+otP+'%"><span data-pct="'+otP+'" class="progress-ot"></span></div>'+
      '</div>'+
      '<div class="stats-bar-block">'+
        '<div class="row justify-between"><span><b>신약</b></span><span class="muted">'+ntD+' / '+ntT+'장 · '+ntP+'%</span></div>'+
        '<div class="progress" role="progressbar" aria-valuenow="'+ntP+'" aria-valuemin="0" aria-valuemax="100" aria-label="신약 '+ntP+'%"><span data-pct="'+ntP+'" class="progress-nt"></span></div>'+
      '</div>';
  }

  // 책별 장·절 상세
  const chKeys = doneKeys;
  const bset = [...new Set([...verseKeys, ...doneKeys].map(k=>+k.split(':')[0]))]
    .filter(b=>b>=0&&b<books.length).sort((a,b)=>a-b);
  const rows = bset.map(b=>{
    const d = chKeys.filter(k=>k.startsWith(b+':')).length;
    const t = books[b][2];
    const v = verseKeys.filter(k=>k.startsWith(b+':')).reduce((n,k)=>n+(verseRead[k]||[]).length,0);
    let known=0, all=true;
    for(let c=1;c<=t;c++){ const x=verseTotal[verseKey(b,c)]; if(x) known+=x; else all=false; }
    return '<div class="m-10-0"><b>'+safe(books[b][0])+'</b> · '+d+' / '+t+unit(b)+' · '+v+(all?' / '+known:'')+'절'+
      '<div class="progress"><span data-pct="'+Math.round(d/t*100)+'" class="progress-fill"></span></div></div>';
  }).join('');
  const detail = verseKeys.sort((a,b)=>{
    const [ab,ac]=a.split(':').map(Number), [bb,bc]=b.split(':').map(Number);
    return ab-bb||ac-bc;
  }).map(k=>{
    const [b,c]=k.split(':').map(Number);
    return '<div>'+safe(books[b][0])+' '+c+unit(b)+': '+(verseRead[k]||[]).slice().sort((a,b)=>a-b).join(', ')+'절'+(chapterRead[k]?' · 완료':'')+'</div>';
  }).join('');
  if($('verseHistory')){
    $('verseHistory').innerHTML = rows
      ? rows+'<details class="mt-8"><summary>장별 상세 보기</summary>'+detail+'</details>'
      : '아직 장·절 통독 기록이 없습니다.';
  }
}


