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


function stats(){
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


