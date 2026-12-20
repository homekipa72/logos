/* stats.js — 통계 화면·Chart.js 바인딩 */
'use strict';
// Chart.js instances (실시간 바인딩)
let periodChart=null, testamentChart=null, otChart=null, ntChart=null, bookChart=null;

/* Logos 설계 Step 2 — Chart.js 지연 로더.
 * 초기 HTML은 Chart.js를 요청하지 않는다. 통계 화면에 처음 들어올 때만
 * 로컬 벤더 파일(/js/vendor/chart.umd.min.js)을 받아온다.
 * 진행 중 Promise를 재사용해 빠른 연속 진입·재진입에도 스크립트를
 * 중복 삽입하지 않는다. 실패하면 Promise를 비워 재시도가 가능하다.
 * 새 CDN이나 integrity/crossorigin은 도입하지 않는다(기존 초기 로딩과
 * 같은 파일·같은 방식이다). */
const CHART_URL = '/js/vendor/chart.umd.min.js';
let chartLoadPromise = null;
let chartScriptInserted = false;

function loadChartJs(){
  if(typeof Chart !== 'undefined') return Promise.resolve(Chart);
  if(chartLoadPromise) return chartLoadPromise;
  chartLoadPromise = new Promise(function(resolve, reject){
    const script = document.createElement('script');
    script.src = CHART_URL;
    script.setAttribute('data-chart-loader', '1');
    script.onload = function(){ resolve(window.Chart); };
    script.onerror = function(){
      chartLoadPromise = null;
      chartScriptInserted = false;
      showChartLoadError('차트를 불러오지 못했습니다. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.');
      reject(new Error('Chart.js load failed'));
    };
    chartScriptInserted = true;
    document.head.appendChild(script);
  });
  return chartLoadPromise;
}

function showChartLoadError(message){
  const box = (typeof $ === 'function') ? $('chartLoadError') : null;
  if(!box) return;
  const text = $('chartLoadErrorText');
  if(text) text.textContent = message;
  box.classList.remove('hidden');
}

function hideChartLoadError(){
  const box = (typeof $ === 'function') ? $('chartLoadError') : null;
  if(box) box.classList.add('hidden');
}

let chartRetryBound = false;
function bindChartRetry(){
  if(chartRetryBound) return;
  const b = (typeof $ === 'function') ? $('chartRetryBtn') : null;
  if(!b || typeof b.addEventListener !== 'function') return;
  chartRetryBound = true;
  b.addEventListener('click', function(){
    hideChartLoadError();
    loadChartJs().then(function(){ updateCharts(); }).catch(function(){});
  });
}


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


/* ── 말씀의 길 6단계 순례 지도 — 범위별 진도 ─────────────────────────────
 * 3~5단계의 한 줄 뱀 지도(73권을 금선 곡선 하나로 잇는 구조)를 없앤다.
 * 뱀 방향·긴 대각선·행 연결이 문제였고, 사용자가 범위별 진도 확인을 원했다.
 * 대신 범위 8개마다 카드: 범위 이름 + 시대 색 점 + 진행 막대 + "n/m권 읽음 ·
 * 다음 책" + 그 범위 책 점들을 한 줄에 나열한다. 진도 데이터는 그대로 쓴다:
 * 책별 완료는 전역 통독 기록 chapterRead, 현재 위치는 활성 계획의 아직 안 읽은
 * 첫 분량(없으면 누적 기록의 첫 미완독 책). 범위 구분·책 순서·장 수는 data.js와
 * CERT_ERAS를 그대로 쓰고, 저장 키를 만들지 않는다.
 * 점 상태: 다 읽은 책은 시대 색으로 채우고, 지금 읽는 책은 금색 테두리로 밝히고,
 * 아직 안 읽은 책은 흐리게 둔다. 책 행·범위/시대 알약을 누르면 바로
 * 읽기 화면으로 들어간다.
 * 연대순 통독(chrono·custom) 계획이면 같은 카드 문법으로 12시대 카드를 보여준다
 * (pilgrimMapMode). 시대별 분량은 data.js의 chronoRanges·periods를 쓴다. */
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
/* 통합 2단계: 펼쳐진 범위·시대 카드. 세션 동안만 유지한다(새로고침하면 접힌다). */
let pilgrimExpandedRanges = new Set();
let pilgrimExpandedPeriods = new Set();
let pilgrimSelectedBook = null;

function pilgrimEraForBook(bi){
  for(const e of PILGRIM_MAP_ROWS){ if(bi>=e.range[0]&&bi<=e.range[1]) return e; }
  return PILGRIM_MAP_ROWS[0];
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
function pilgrimCurrentPlan(){
  try{
    const id=(typeof pilgrimCurrentProgramId==='function')?pilgrimCurrentProgramId():null;
    if(id&&typeof getSavedPlan==='function') return getSavedPlan(id);
    return (typeof getActivePlan==='function')?getActivePlan():null;
  }catch(e){ return null; }
}
function renderStatsTitles(){
  const id=(typeof pilgrimCurrentProgramId==='function')?pilgrimCurrentProgramId():null;
  const title=id==='chrono'?'연대순 통독':'말씀의 길';
  const set=function(elId,text){ const el=$(elId); if(el) el.textContent=text; };
  set('statsTitle',title+' 순례 지도');
  set('statsTocMap','1. '+title+' 순례 지도');
  set('statsTocWeekly','2. 이번 주 '+title+' 요약');
  set('statsTocPlans','3. 진행 중인 '+title);
  set('statsMapTitle','1. '+title+' 순례 지도');
  set('statsWeeklyTitle','2. 이번 주 '+title+' 요약');
  set('statsPlansTitle','3. 진행 중인 '+title);
}
function pilgrimCurrentBook(){
  try{
    const p=(typeof pilgrimCurrentPlan==='function')?pilgrimCurrentPlan():((typeof getActivePlan==='function')?getActivePlan():null);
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
/* 통합 1단계: 활성 계획의 책별 진도 집계. getBookProgress가 책 한 권만
 * 볼 때는 이 함수를 한 번만 부르고, 범위 진도처럼 여러 권을 볼 때는
 * 호출하는 쪽에서 한 번 만들어 넘긴다(계획 일정 재계산을 권마다
 * 반복하지 않게). planProgress(p).seq를 책별로 묶는다. */
function planBookMap(p){
  const map=new Map();
  if(!p) return map;
  let seq=[];
  try{ seq=(typeof planProgress==='function'?planProgress(p).seq:[])||[]; }catch(e){ seq=[]; }
  for(const it of seq){
    const bi=+it.book;
    if(!map.has(bi)) map.set(bi,{done:0,total:0});
    const o=map.get(bi); o.total++;
    try{ if(typeof planChapterDone==='function'&&planChapterDone(p.id,verseKey(it.book,it.chapter))) o.done++; }catch(e){}
  }
  return map;
}
/* 통합 1단계: 책별 진도 모델. 한 곳에서만 계산하고 지도·범위 카드·
 * 책 행이 같이 쓴다(설계서 3절).
 * - 기본은 누적 읽음 기록(chapterRead). "이 책을 다 읽었나"의 정본은
 *   누적 기록이라 state는 누적 기준으로 정한다.
 * - 활성 계획에 든 책은 계획 진도를 겹친다. 표시 기준(done/total·
 *   pct)은 계획 진도를 쓰고, 누적과 다르면 둘 다 돌려준다.
 * - 인증서 버튼은 누적 기준(cumDone/cumTotal)으로 그린다. 발급
 *   조건(증표 수여)이 누적 기록 기준이라, 계획만 다 읽은 책에
 *   발급 버튼이 뜨면 안 된다.
 * planMap·cur를 안 넘기면 그때 계산한다(단건 조회용). */
function getBookProgress(bi, planMap, cur){
  const cum=pilgrimBookDone(bi);
  let inPlan=false, planDone=0, planTotal=0;
  if(planMap===undefined){
    try{
      const p=(typeof pilgrimCurrentPlan==='function')?pilgrimCurrentPlan():((typeof getActivePlan==='function')?getActivePlan():null);
      if(p) planMap=planBookMap(p);
    }catch(e){ planMap=null; }
  }
  if(planMap&&planMap.has(bi)){
    const o=planMap.get(bi);
    inPlan=o.total>0; planDone=o.done; planTotal=o.total;
  }
  const done=inPlan?planDone:cum.done;
  const total=inPlan?planTotal:cum.total;
  const pct=total?Math.round(done/total*100):0;
  if(cur===undefined){ try{ cur=pilgrimCurrentBook(); }catch(e){ cur=null; } }
  const state=pilgrimBookState(bi,cur);
  return {book:bi, done:done, total:total, pct:pct, state:state,
    inPlan:inPlan, planDone:planDone, planTotal:planTotal,
    cumDone:cum.done, cumTotal:cum.total, certDefId:'book_'+bi};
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
/* 범위 하나 진도: 다 읽은 책 수와, 아직 안 읽은 첫 책(없으면 null).
 * 책별 완료는 책별 진도 모델(getBookProgress)을 쓴다. 계획 일정
 * 재계산을 권마다 반복하지 않게 계획 집계와 현재 위치를 한 번만
 * 구해 넘긴다. */
function pilgrimRangeProgress(era){
  let cur=null;
  try{ cur=pilgrimCurrentBook(); }catch(e){ cur=null; }
  let map=null;
  try{
    const p=(typeof pilgrimCurrentPlan==='function')?pilgrimCurrentPlan():((typeof getActivePlan==='function')?getActivePlan():null);
    map=planBookMap(p);
  }catch(e){ map=new Map(); }
  let doneBooks=0;
  let nextBook=null;
  for(let bi=era.range[0];bi<=era.range[1];bi++){
    const m=getBookProgress(bi,map,cur);
    if(m.state==='done') doneBooks++;
    else if(nextBook==null) nextBook=bi;
  }
  return {doneBooks:doneBooks, totalBooks:era.range[1]-era.range[0]+1, nextBook:nextBook};
}
/* 통합 2단계: 범위·시대 카드 펼치기 — 책 목록 한 권 행. 통독 현황 행과
 * 같은 형태다: 책 이름·n/m장 · %·막대·통독 완료 칩·인증서 버튼(다 읽은 책만).
 * m은 getBookProgress 모델(범위 카드)이나 시대 분량 모델(시대 카드)이다.
 * 행 버튼을 누르면 바로 읽기 화면으로 들어간다(첫 안 읽은 장, 다 읽은
 * 책은 1장부터 다시 읽기). 인증서 버튼은 행 버튼 밖에 둔다(버튼 안에
 * 버튼을 넣을 수 없어서) — 통독 완료 칩 바로 옆, n/m장 · %는 그 뒤에
 * 한 줄로 둔다. 인증서 버튼은 누적 기준(cumDone/cumTotal)으로 그린다. */

/* v208: 넓은 화면 읽기 본문 오른쪽 순례 지도 요약. 범위별 진행 데이터는
 * 기존 pilgrimRangeProgress를 재사용하고, 좁은 화면에서는 CSS로 숨긴다. */
function renderReadMapSummary(){
  const host=(typeof $==='function')?$('readMapSummary'):null;
  if(!host) return;
  const rows=PILGRIM_MAP_ROWS.map(function(era){
    const pr=pilgrimRangeProgress(era);
    const pct=pr.totalBooks?Math.round(pr.doneBooks/pr.totalBooks*100):0;
    const next=pr.nextBook!=null&&books[pr.nextBook]?'다음 '+books[pr.nextBook][0]:'완독';
    return '<div class="read-map-row"><div class="read-map-row-head"><b>'+safe(era.label)+'</b>'+
      '<span class="muted">'+pr.doneBooks+'/'+pr.totalBooks+'권</span></div>'+
      '<div class="read-map-bar"><div class="read-map-bar-fill" data-pct="'+pct+'" data-bg="'+era.color+'"></div></div>'+
      '<div class="small muted mt-4">'+safe(next)+'</div></div>';
  }).join('');
  host.innerHTML='<b>순례 지도</b>'+rows;
  try{ if(typeof applyDataStyles==='function') applyDataStyles(host); }catch(e){}
}

function pilgrimBookRowHtml(m, selected){
  const done=m.state==='done';
  const chip=done?' <span class="badge-cert-chip read-cert-done">통독 완료</span>':'';
  const cert=(typeof readBookCertHtml==='function')?readBookCertHtml(m.certDefId,m.cumDone,m.cumTotal):'';
  const label=safe(books[m.book][0]+' · '+m.done+'/'+m.total+'장')+(done?' — 1장부터 다시 읽기':' — 이어서 읽기');
  return '<div class="pilgrim-book-row'+(m.book===selected?' is-selected':'')+'" data-book="'+m.book+'">'
    +'<div class="pilgrim-book-row-top">'
    +'<button type="button" class="pilgrim-book-row-btn" data-action="openPilgrimBook" data-book="'+m.book+'" aria-label="'+label+'">'
    +'<b>'+safe(books[m.book][0])+'</b>'+chip
    +'</button>'
    +cert
    +'<span class="muted pilgrim-book-row-count">'+m.done+'/'+m.total+' · '+m.pct+'%</span>'
    +'</div>'
    +'<div class="progress"><span data-pct="'+m.pct+'" class="progress-fill"></span></div>'
    +'</div>';
}
/* 통합 2단계: 범위 카드의 책 목록. 모델은 호출하는 쪽에서 한 번 만들어
 * 넘긴다(범위 진도와 같은 이유). 안 넘기면 여기서 한 번 만든다. */
function pilgrimRangeBookListHtml(era, current, selected, planMap){
  if(planMap===undefined){
    try{ planMap=planBookMap(pilgrimCurrentPlan()); }catch(e){ planMap=new Map(); }
  }
  let rows='';
  for(let bi=era.range[0];bi<=era.range[1];bi++){
    rows+=pilgrimBookRowHtml(getBookProgress(bi,planMap,current), selected);
  }
  return '<div class="pilgrim-book-list">'+rows+'</div>';
}
/* 통합 2단계: 시대 안의 책별 분량. 시대는 장 단위라 책 전체가 아니라
 * 그 시대에 든 장만 센다(예: 창세기 1–11장). 시대 카드 펼치기의 행 값이다. */
function pilgrimChronoBookProgress(pid){
  const map=new Map();
  for(const r of chronoRanges){
    if(r[3]!==pid) continue;
    const bi=r[0], maxC=books[bi]?books[bi][2]:0;
    if(!map.has(bi)) map.set(bi,{done:0,total:0});
    const o=map.get(bi);
    for(let c=r[1];c<=Math.min(r[2],maxC);c++){
      o.total++;
      if(chapterRead[verseKey(bi,c)]) o.done++;
    }
  }
  return [...map.entries()].sort((a,b)=>a[0]-b[0]);
}
/* 통합 2단계: 시대 카드의 책 목록. n/m장·%는 시대 분량 기준이고,
 * 통독 완료 칩도 시대 분량을 다 읽었을 때 뜬다. 인증서 버튼은 책 전체
 * 누적 기준이라, 시대 분량을 다 읽어도 책을 다 읽은 게 아니면 안 뜬다. */
function pilgrimChronoBookListHtml(period, selected, precomputed){
  const rows=precomputed||pilgrimChronoBookProgress(period.id);
  let html='';
  for(const [bi,o] of rows){
    const pct=o.total?Math.round(o.done/o.total*100):0;
    const cum=pilgrimBookDone(bi);
    html+=pilgrimBookRowHtml({book:bi, done:o.done, total:o.total, pct:pct,
      state:(o.total>0&&o.done>=o.total)?'done':'unread',
      inPlan:false, planDone:0, planTotal:0,
      cumDone:cum.done, cumTotal:cum.total, certDefId:'book_'+bi}, selected);
  }
  return '<div class="pilgrim-book-list">'+html+'</div>';
}
/* 통합 2단계: 범위·시대 카드 펼치기·접기. 펼쳐진 채로 다시 그려도
 * 펼쳐진 상태가 유지된다(모듈 수준 Set에 기억한다). */
function togglePilgrimRange(eraId){
  if(pilgrimExpandedRanges.has(eraId)) pilgrimExpandedRanges.delete(eraId);
  else pilgrimExpandedRanges.add(eraId);
  renderPilgrimMap();
}
function togglePilgrimPeriod(periodId){
  periodId=+periodId;
  if(pilgrimExpandedPeriods.has(periodId)) pilgrimExpandedPeriods.delete(periodId);
  else pilgrimExpandedPeriods.add(periodId);
  renderPilgrimMap();
}
/* 범위 카드 HTML: 이름 + 시대 색 점 + 진행 막대 + "n/m권 읽음 · 다음 책" +
 * 책 목록 보기 토글. 막대 채움은 시대 선 색(data-bg),
 * 너비는 data-pct로 둔다. data-pct·data-bg는 app.js의
 * applyDataStyles(MutationObserver)가 style로 바꿔 준다.
 * 막대 밑의 책 점 한 줄은 없앤다(책 선택은 책 목록 행으로 한다).
 * 이어서 읽기 버튼은 연대순 시대 카드와 같이 범위 이름 옆 알약 자리다.
 * 하나의 알약이 상태를 따라 바뀐다 — 아직 안 읽었으면 금색 '이어서 읽기',
 * 다 읽었으면 초록 '통독 완료'(범위 첫 책 1장부터 다시 읽기). */
function pilgrimRangeCardHtml(era,current,selected,planMap){
  const pr=pilgrimRangeProgress(era);
  const pct=pr.totalBooks?Math.round(pr.doneBooks/pr.totalBooks*100):0;
  const nextText=pr.nextBook==null?'모두 읽음':'다음 책 '+books[pr.nextBook][0];
  const expanded=pilgrimExpandedRanges.has(era.id);
  const ctaBtn=pr.nextBook!=null
    ?'<button type="button" class="pilgrim-detail-cta badge-cert-chip read-cert-ready" data-action="openPilgrimBook" data-book="'+pr.nextBook+'" aria-label="'+safe(chLabel(pr.nextBook,pilgrimFirstUnreadChapter(pr.nextBook)))+' 이어서 읽기">이어서 읽기</button>'
    :'<button type="button" class="pilgrim-detail-cta badge-cert-chip read-cert-done pilgrim-pill-done" data-action="openPilgrimBook" data-book="'+era.range[0]+'" aria-label="'+safe(era.label)+' 통독 완료 — 1장부터 다시 읽기">통독 완료</button>';
  const toggle='<button type="button" class="alt btn-compact pilgrim-era-toggle" data-action="togglePilgrimRange" data-era="'+era.id+'" aria-expanded="'+expanded+'">'+(expanded?'책 목록 접기':'책 목록 보기')+' · '+pr.totalBooks+'권</button>';
  return '<article class="pilgrim-era-card" data-era="'+era.id+'">'
    +'<div class="pilgrim-era-head"><i class="pilgrim-era-dot" data-era-dot="'+era.line+'"></i>'
    +'<span class="pilgrim-era-name">'+safe(era.label)+'</span>'
    +ctaBtn
    +'<span class="pilgrim-era-count">'+pr.doneBooks+'/'+pr.totalBooks+'권 읽음 · '+safe(nextText)+'</span></div>'
    +'<div class="progress pilgrim-era-bar" role="progressbar" aria-valuenow="'+pct+'" aria-valuemin="0" aria-valuemax="100" aria-label="'+safe(era.label)+' 진행률 '+pct+'%"><span data-pct="'+pct+'" data-bg="'+era.line+'" class="progress-fill"></span></div>'
    +toggle
    +(expanded?pilgrimRangeBookListHtml(era,current,selected,planMap):'')
    +'</article>';
}
/* 범위별 지도 안쪽 HTML: 범위 카드 8개. */
function pilgrimRangeMapInnerHtml(current,selected,planMap){
  return PILGRIM_MAP_ROWS.map(function(era){ return pilgrimRangeCardHtml(era,current,selected,planMap); }).join('');
}
/* 지도 종류: 활성 계획이 연대순 통독(chrono)이나 옛 시대 선택(custom)이면
 * 연대순 지도, 그 외(전체통독·구약·신약·없음)는 범위별 지도가 기본이다. */
function pilgrimMapMode(){
  try{
    const id=(typeof pilgrimCurrentProgramId==='function')?pilgrimCurrentProgramId():null;
    if(id==='chrono') return 'chrono';
    if(id==='malssumgil') return 'range';
    const p=(typeof pilgrimCurrentPlan==='function')?pilgrimCurrentPlan():((typeof getActivePlan==='function')?getActivePlan():null);
    if(p&&(p.planType==='chrono')) return 'chrono';
  }catch(e){}
  return 'range';
}
/* 시대 하나 진도: data.js의 chronoRanges·periods를 쓴다. 장 단위로 센다.
 * 읽은 분량은 전역 통독 기록 chapterRead 기준(범위별 지도와 같은 기준)이고,
 * 다음 본문은 연대순(chronoRanges 순서)으로 아직 안 읽은 첫 장이다. */
function pilgrimChronoPeriodProgress(pid){
  let total=0, done=0, next=null;
  for(const r of chronoRanges){
    if(r[3]!==pid) continue;
    const bi=r[0], maxC=books[bi]?books[bi][2]:0;
    for(let c=r[1];c<=Math.min(r[2],maxC);c++){
      total++;
      if(chapterRead[verseKey(bi,c)]) done++;
      else if(!next) next={book:bi, chapter:c};
    }
  }
  return {total:total, done:done, next:next};
}
/* 시대의 핵심 본문 범위 라벨: "창세기 1–11장", "여호수아기 1–24장 · 판관기 1–21장". */
function pilgrimChronoPeriodLabel(pid){
  const parts=[];
  for(const r of chronoRanges){
    if(r[3]!==pid) continue;
    parts.push(books[r[0]][0]+' '+r[1]+(r[2]>r[1]?'–'+r[2]:'')+unit(r[0]));
  }
  return parts.join(' · ');
}
/* 연대순 시대 카드 HTML: "시대 n · 이름" + 시대 색 점 + 진행 막대 +
 * 읽은 분량 + 다음 본문 + 책 목록 보기 토글. 이어서 읽기 버튼은
 * 책 목록 접기 버튼 위에 두지 않고 시대 이름 옆 알약 자리에 둔다.
 * 하나의 알약이 상태를 따라 바뀐다 —
 * 아직 안 읽었으면 금색 '이어서 읽기', 다 읽었으면 초록 '통독 완료'
 * (범위·시대 카드의 이어서 읽기/통독 완료 알약과 같은 버튼). */
function pilgrimChronoCardHtml(period,selected){
  const pr=pilgrimChronoPeriodProgress(period.id);
  const pct=pr.total?Math.round(pr.done/pr.total*100):0;
  const nextText=pr.next?('다음 본문: <b>'+safe(chLabel(pr.next.book,pr.next.chapter))+'</b>'):'이 시대 본문을 모두 읽었습니다';
  let firstBook=null;
  for(const r of chronoRanges){ if(r[3]===period.id){ firstBook=r[0]; break; } }
  const ctaBtn=pr.next
    ?'<button type="button" class="pilgrim-detail-cta badge-cert-chip read-cert-ready" data-action="openPilgrimBook" data-book="'+pr.next.book+'" aria-label="'+safe(chLabel(pr.next.book,pr.next.chapter))+' 이어서 읽기">이어서 읽기</button>'
    :(firstBook!=null?'<button type="button" class="pilgrim-detail-cta badge-cert-chip read-cert-done pilgrim-pill-done" data-action="openPilgrimBook" data-book="'+firstBook+'" aria-label="'+safe(period.name)+' 통독 완료 — 1장부터 다시 읽기">통독 완료</button>':'');
  const bookRows=pilgrimChronoBookProgress(period.id);
  const expanded=pilgrimExpandedPeriods.has(period.id);
  const toggle='<button type="button" class="alt btn-compact pilgrim-era-toggle" data-action="togglePilgrimPeriod" data-period="'+period.id+'" aria-expanded="'+expanded+'">'+(expanded?'책 목록 접기':'책 목록 보기')+' · '+bookRows.length+'권</button>';
  return '<article class="pilgrim-era-card" data-period="'+period.id+'">'
    +'<div class="pilgrim-era-head"><i class="pilgrim-era-dot" data-era-dot="'+period.color+'"></i>'
    +'<span class="pilgrim-era-name">'+period.id+'. '+safe(period.name)+'</span>'
    +ctaBtn
    +'<span class="pilgrim-era-count">'+pr.done+'/'+pr.total+'장 읽음</span></div>'
    +'<div class="progress pilgrim-era-bar" role="progressbar" aria-valuenow="'+pct+'" aria-valuemin="0" aria-valuemax="100" aria-label="'+safe(period.name)+' 진행률 '+pct+'%"><span data-pct="'+pct+'" data-bg="'+period.color+'" class="progress-fill"></span></div>'
    +'<p class="pilgrim-era-next">'+safe(pilgrimChronoPeriodLabel(period.id))+' · '+nextText+'</p>'
    +toggle
    +(expanded?pilgrimChronoBookListHtml(period,selected,bookRows):'')
    +'</article>';
}
/* 연대순 지도 안쪽 HTML: 12시대 카드를 순서대로. */
function pilgrimChronoMapInnerHtml(selected){
  return periods.map(function(p){ return pilgrimChronoCardHtml(p,selected); }).join('');
}
/* 지도 안쪽 HTML: 종류에 따라 범위별 지도나 연대순 지도를 낸다. */
function pilgrimMapInnerHtml(current,selected,planMap){
  return pilgrimMapMode()==='chrono'?pilgrimChronoMapInnerHtml(selected):pilgrimRangeMapInnerHtml(current,selected,planMap);
}
function renderPilgrimMap(){
  const box=$('pilgrimMap'); if(!box) return;
  /* 책 행의 인증서 발급 버튼이 바로 동작하게 완료된 권의 증표가 먼저
   * 수여되게 한다(상세 카드가 있을 때는 상세 카드 렌더가 하던 일). */
  try{ if(typeof checkBadgeAwards==='function') checkBadgeAwards(); }catch(e){}
  const mode=pilgrimMapMode();
  const current=pilgrimCurrentBook();
  const selected=(pilgrimSelectedBook!=null&&pilgrimSelectedBook>=0&&pilgrimSelectedBook<books.length)?pilgrimSelectedBook:(current==null?books.length-1:current);
  const ms=$('pilgrimMapMilestone'); if(ms) ms.textContent='전체 진도 · '+pilgrimMilestone(current);
  const nextEl=$('pilgrimMapNext');
  if(nextEl){
    nextEl.textContent=current==null
      ? '다음 읽을 곳 · 모두 읽었습니다'
      : '다음 읽을 곳 · '+chLabel(current,pilgrimFirstUnreadChapter(current));
  }
  const sub=$('pilgrimMapSubtitle');
  if(sub) sub.textContent=mode==='chrono'?'12시대 · 핵심 본문':'73권 · 여덟 범위';
  if(typeof box.setAttribute==='function') box.setAttribute('aria-label', mode==='chrono'?'연대순 순례 지도':'73권 순례 지도');
  /* 책 목록(펼치기)도 같은 모델을 쓰게 계획 집계를 한 번만 만든다. */
  let planMap=null;
  try{ const p=typeof getActivePlan==='function'?getActivePlan():null; planMap=planBookMap(p); }catch(e){ planMap=new Map(); }
  box.innerHTML=pilgrimMapInnerHtml(current,selected,planMap);
  // 색은 JS에서 입힌다(CSP: 인라인 style 속성을 쓰지 않는다).
  box.querySelectorAll('.pilgrim-era-dot').forEach(function(el){ el.style.background=el.getAttribute('data-era-dot')||''; });
}
/* 지도 책 행·범위/시대 알약의 "이어서 읽기": 그 책의 첫 안 읽은 장으로 읽기 화면에 들어간다.
 * 그 책을 포함한 계획이 있으면 그 계획 범위로, 없으면 계획 없이 전체 범위로 읽는다.
 * 활성 계획 자체는 바꾸지 않는다. */
function openPilgrimBook(bi){
  bi=+bi; if(!Number.isInteger(bi)||bi<0||bi>=books.length) return;
  const ch=pilgrimFirstUnreadChapter(bi);
  let planId='';
  try{
    const current=pilgrimCurrentPlan();
    const ordered=current?[current].concat((savedPlans||[]).filter(p=>p.id!==current.id)):(savedPlans||[]);
    for(const p of ordered){
      const seq=buildSeqForPlan(p);
      if(seq.some(function(it){ return +it.book===bi; })){ planId=p.id; break; }
    }
  }catch(e){}
  view('read', planId||undefined, 'continue');
  selectBook(bi);
  selectChapter(ch);
  renderReadPlanPreview();
}

function stats(){
  renderStatsTitles();
  renderPilgrimMap();
  renderBackupStatus();
  renderPlanItemProgress();
  renderWeeklySummary();
}
/* v199: 전체 누적은 순례 지도에서 빼고 환경 설정에서 관리한다. */
function renderOverallRecords(){
  if($('chartDetails')) $('chartDetails').open = window.innerWidth >= 760;
  renderStatsNumbers();
  bindChartRetry();
  if(typeof navigator !== 'undefined' && navigator.onLine === false && typeof Chart === 'undefined'){
    showChartLoadError('오프라인입니다. 차트는 인터넷에 연결된 뒤 다시 불러올 수 있습니다. 숫자 요약은 위에 그대로 보입니다.');
  } else {
    loadChartJs().then(function(){ updateCharts(); }).catch(function(){ /* 실패 안내는 로더가 표시한다 */ });
  }
}

/* 통계 숫자 요약(차트 없이 그린다). stats()에서 분리한 것으로, 계산은
 * 그대로 두고 그리는 순서만 앞으로 당겼다. */
function renderStatsNumbers(){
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


