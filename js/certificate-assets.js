/* certificate-assets.js — 증표(badge def) ↔ 인증서 이미지 연결, 값 칸 규격, 표시값 계산.
 * DOM·저장소·캔버스에 의존하지 않는 순수 모듈입니다. 그리기는 certificate-render.js가 맡습니다.
 * 이미지: /certificates/<폴더>/<파일>.webp (1600×1600, 불투명). 장수 86 = 권별 73 + 범위 11 + 최종 2.
 */
'use strict';
const CERT_IMAGE_ROOT='/certificates/';
const CERT_IMAGE_SIZE=1600;
const CERT_BOOK_IMAGES=["logos-books-pentateuch/01-창세기-청록","logos-books-pentateuch/02-탈출기-빨강","logos-books-pentateuch/03-레위기-갈색","logos-books-pentateuch/04-민수기-갈색","logos-books-pentateuch/05-신명기-갈색","logos-books-history/01-여호수아기-초록","logos-books-history/02-판관기-초록","logos-books-history/03-룻기-초록","logos-books-history/04-사무엘기-상권-보라","logos-books-history/05-사무엘기-하권-보라","logos-books-history/06-열왕기-상권-보라","logos-books-history/07-열왕기-하권-분열왕국","logos-books-history/08-역대기-상권-보라","logos-books-history/09-역대기-하권-보라","logos-books-history/10-에즈라기-노랑","logos-books-history/11-느헤미야기-노랑","logos-books-history/12-토빗기-파랑","logos-books-history/13-유딧기-파랑","logos-books-history/14-에스테르기-파랑","logos-books-history/15-마카베오기-상권-주황","logos-books-history/16-마카베오기-하권-주황","logos-books-wisdom/01-욥기-보라","logos-books-wisdom/02-시편-보라","logos-books-wisdom/03-잠언-보라","logos-books-wisdom/04-코헬렛-노랑","logos-books-wisdom/05-아가-보라","logos-books-wisdom/06-지혜서-노랑","logos-books-wisdom/07-집회서-노랑","logos-books-prophets/01-이사야서-파랑","logos-books-prophets/02-예레미야서-파랑","logos-books-prophets/03-애가-파랑","logos-books-prophets/04-바룩서-파랑","logos-books-prophets/05-에제키엘서-파랑","logos-books-prophets/06-다니엘서-파랑","logos-books-prophets/07-호세아서-파랑","logos-books-prophets/08-요엘서-파랑","logos-books-prophets/09-아모스서-파랑","logos-books-prophets/10-오바드야서-파랑","logos-books-prophets/11-요나서-파랑","logos-books-prophets/12-미카서-파랑","logos-books-prophets/13-나훔서-파랑","logos-books-prophets/14-하바쿡서-파랑","logos-books-prophets/15-스바니야서-파랑","logos-books-prophets/16-하까이서-노랑","logos-books-prophets/17-즈카르야서-노랑","logos-books-prophets/18-말라키서-노랑","logos-books-gospels/01-마태오-복음서-머스터드골드","logos-books-gospels/02-마르코-복음서-머스터드골드","logos-books-gospels/03-루카-복음서-머스터드골드","logos-books-gospels/04-요한-복음서-머스터드골드","logos-books-acts/01-사도행전-은백","logos-books-letters/01-로마서-은백","logos-books-letters/02-코린토-1서-은백","logos-books-letters/03-코린토-2서-은백","logos-books-letters/04-갈라티아서-은백","logos-books-letters/05-에페소서-은백","logos-books-letters/06-필리피서-은백","logos-books-letters/07-콜로새서-은백","logos-books-letters/08-테살로니카-1서-은백","logos-books-letters/09-테살로니카-2서-은백","logos-books-letters/10-티모테오-1서-은백","logos-books-letters/11-티모테오-2서-은백","logos-books-letters/12-티토서-은백","logos-books-letters/13-필레몬서-은백","logos-books-letters/14-히브리서-은백","logos-books-letters/15-야고보서-은백","logos-books-letters/16-베드로-1서-은백","logos-books-letters/17-베드로-2서-은백","logos-books-letters/18-요한-1서-은백","logos-books-letters/19-요한-2서-은백","logos-books-letters/20-요한-3서-은백","logos-books-letters/21-유다서-은백","logos-books-revelation/01-요한-묵시록-은백"];
const CERT_RANGE_IMAGES={"pentateuch": "01-모세오경-빨강", "history": "02-역사서-초록", "wisdom": "03-시서와-지혜서-보라", "prophets": "04-예언서-파랑", "gospels": "05-복음서-머스터드골드", "acts": "06-사도행전-은백", "epistles": "07-서간-은백", "revelation": "08-요한-묵시록-은백", "ot": "09-구약성경-청록", "nt": "10-신약성경-머스터드골드", "chrono": "11-연대기-보라"};
const CERT_FINAL_IMAGES={"all": "01-성경-완독-인증", "plans": "02-말씀의-길-완료-인증"};

/* 값 칸 규격(1600×1600 기준 좌표). 이미지에 박힌 시안용 샘플(이름·날짜·인증번호 등)을
 * cover 영역만큼 주변 배경색으로 덮고 같은 자리에 실제 값을 그립니다.
 * 규격이 있는 이미지만 이미지 인증서로 발급되고, 없으면 코드로 그린 기본 인증서로 대체됩니다.
 * 86장 전부 규격이 있습니다. 권별 73권은 'book' 공용 규격(라벨+값을 함께 덮고 가운데 다시 그림 —
 * inline형 권은 구절이 가려지고 라벨이 사라지는 대신 값이 보존됩니다, docs/CERTIFICATE-IMAGES.md),
 * 범위 11종은 "라벨 : 값" 3행이라 값 영역만 덮어 라벨을 살립니다. */
const CERT_IMAGE_LAYOUTS={
  all:{fields:[
    {kind:'name',  cover:[712,1171,485,52], x:721, y:1197, align:'left', size:40, weight:600, ink:'#f7edc1', maxW:470},
    {kind:'date',  fmt:'kr', cover:[712,1229,485,52], x:721, y:1254, align:'left', size:40, weight:600, ink:'#f7edc1', maxW:470},
    {kind:'period',fmt:'kr', cover:[712,1288,485,52], x:721, y:1313, align:'left', size:40, weight:600, ink:'#f7edc1', maxW:470},
    {kind:'no',    cover:[712,1347,485,48], x:721, y:1371, align:'left', size:40, weight:600, ink:'#f7edc1', maxW:470}
  ]},
  plans:{fields:[
    {kind:'planName', cover:[625,445,360,100], x:802, y:495, align:'center', size:76, weight:700, ink:'#f9e4b1', maxW:580},
    {kind:'name',  cover:[340,1136,310,50], x:488, y:1161, align:'center', size:40, weight:600, ink:'#f4e9c2', maxW:295},
    {kind:'date',  fmt:'dot', cover:[1000,1136,222,50], x:1111, y:1161, align:'center', size:40, weight:600, ink:'#f3e8c2', maxW:210},
    {kind:'no',    wrap:true, cover:[330,1262,320,92], x:485, y:1308, align:'center', size:36, weight:600, ink:'#f4e9c2', maxW:305},
    {kind:'period',fmt:'dot', cover:[900,1268,450,56], x:1119, y:1294, align:'center', size:36, weight:600, ink:'#f4e9c2', maxW:420},
    {kind:'footer',fmt:'dot', cover:[575,1462,450,42], x:800, y:1483, align:'center', size:22, weight:500, ink:'#d9c48f', maxW:430}
  ]},
  book:{fields:[
    {kind:'name', cover:[450,1080,700,115], x:800, y:1137, align:'center', size:40, weight:600, ink:'#f4e9c2', maxW:680},
    {kind:'date', cover:[450,1195,700,110], x:800, y:1250, align:'center', size:40, weight:600, ink:'#f4e9c2', maxW:680},
    {kind:'no', cover:[450,1280,700,95], x:800, y:1327, align:'center', size:36, weight:600, ink:'#f4e9c2', maxW:680}
  ]},
  pentateuch:{fields:[
    {kind:'name', cover:[730,1103,420,56], x:750, y:1131, align:'left', size:40, weight:600, ink:'#f4e9c2', maxW:400},
    {kind:'date', cover:[730,1181,420,56], x:750, y:1209, align:'left', size:40, weight:600, ink:'#f4e9c2', maxW:400},
    {kind:'no', cover:[730,1262,420,56], x:750, y:1290, align:'left', size:36, weight:600, ink:'#f4e9c2', maxW:400}
  ]},
  history:{fields:[
    {kind:'name', cover:[730,1161,420,56], x:750, y:1189, align:'left', size:40, weight:600, ink:'#f4e9c2', maxW:400},
    {kind:'date', cover:[730,1233,420,56], x:750, y:1261, align:'left', size:40, weight:600, ink:'#f4e9c2', maxW:400},
    {kind:'no', cover:[730,1309,420,56], x:750, y:1337, align:'left', size:36, weight:600, ink:'#f4e9c2', maxW:400}
  ]},
  wisdom:{fields:[
    {kind:'name', cover:[730,1204,420,56], x:750, y:1232, align:'left', size:40, weight:600, ink:'#f4e9c2', maxW:400},
    {kind:'date', cover:[730,1260,420,56], x:750, y:1288, align:'left', size:40, weight:600, ink:'#f4e9c2', maxW:400},
    {kind:'no', cover:[730,1318,420,56], x:750, y:1346, align:'left', size:36, weight:600, ink:'#f4e9c2', maxW:400}
  ]},
  prophets:{fields:[
    {kind:'name', cover:[730,1177,420,56], x:750, y:1205, align:'left', size:40, weight:600, ink:'#f4e9c2', maxW:400},
    {kind:'date', cover:[730,1242,420,56], x:750, y:1270, align:'left', size:40, weight:600, ink:'#f4e9c2', maxW:400},
    {kind:'no', cover:[730,1308,420,56], x:750, y:1336, align:'left', size:36, weight:600, ink:'#f4e9c2', maxW:400}
  ]},
  gospels:{fields:[
    {kind:'name', cover:[730,1195,420,56], x:750, y:1223, align:'left', size:40, weight:600, ink:'#f4e9c2', maxW:400},
    {kind:'date', cover:[730,1254,420,56], x:750, y:1282, align:'left', size:40, weight:600, ink:'#f4e9c2', maxW:400},
    {kind:'no', cover:[730,1315,420,56], x:750, y:1343, align:'left', size:36, weight:600, ink:'#f4e9c2', maxW:400}
  ]},
  acts:{fields:[
    {kind:'name', cover:[730,1027,420,56], x:750, y:1055, align:'left', size:40, weight:600, ink:'#f4e9c2', maxW:400},
    {kind:'date', cover:[730,1117,420,56], x:750, y:1145, align:'left', size:40, weight:600, ink:'#f4e9c2', maxW:400},
    {kind:'no', cover:[730,1210,420,56], x:750, y:1238, align:'left', size:36, weight:600, ink:'#f4e9c2', maxW:400}
  ]},
  epistles:{fields:[
    {kind:'name', cover:[730,1206,420,56], x:750, y:1234, align:'left', size:40, weight:600, ink:'#f4e9c2', maxW:400},
    {kind:'date', cover:[730,1268,420,56], x:750, y:1296, align:'left', size:40, weight:600, ink:'#f4e9c2', maxW:400},
    {kind:'no', cover:[730,1332,420,56], x:750, y:1360, align:'left', size:36, weight:600, ink:'#f4e9c2', maxW:400}
  ]},
  revelation:{fields:[
    {kind:'name', cover:[730,1053,420,56], x:750, y:1081, align:'left', size:40, weight:600, ink:'#f4e9c2', maxW:400},
    {kind:'date', cover:[730,1156,420,56], x:750, y:1184, align:'left', size:40, weight:600, ink:'#f4e9c2', maxW:400},
    {kind:'no', cover:[730,1264,420,56], x:750, y:1292, align:'left', size:36, weight:600, ink:'#f4e9c2', maxW:400}
  ]},
  chrono:{fields:[
    {kind:'name', cover:[730,1154,420,56], x:750, y:1182, align:'left', size:40, weight:600, ink:'#f4e9c2', maxW:400},
    {kind:'date', cover:[730,1235,420,56], x:750, y:1263, align:'left', size:40, weight:600, ink:'#f4e9c2', maxW:400},
    {kind:'no', cover:[730,1319,420,56], x:750, y:1347, align:'left', size:36, weight:600, ink:'#f4e9c2', maxW:400}
  ]},
  ot:{fields:[
    {kind:'name', cover:[730,1067,420,56], x:750, y:1095, align:'left', size:40, weight:600, ink:'#f4e9c2', maxW:400},
    {kind:'date', cover:[730,1132,420,56], x:750, y:1160, align:'left', size:40, weight:600, ink:'#f4e9c2', maxW:400},
    {kind:'no', cover:[730,1198,420,56], x:750, y:1226, align:'left', size:36, weight:600, ink:'#f4e9c2', maxW:400}
  ]},
  nt:{fields:[
    {kind:'name', cover:[730,1087,420,56], x:750, y:1115, align:'left', size:40, weight:600, ink:'#f4e9c2', maxW:400},
    {kind:'date', cover:[730,1152,420,56], x:750, y:1180, align:'left', size:40, weight:600, ink:'#f4e9c2', maxW:400},
    {kind:'no', cover:[730,1218,420,56], x:750, y:1246, align:'left', size:36, weight:600, ink:'#f4e9c2', maxW:400}
  ]},
};

function certificateImageKey(defId){
  const id=String(defId||'');
  const m=id.match(/^book_(\d+)$/);
  if(m) return CERT_BOOK_IMAGES[Number(m[1])]||null;
  if(CERT_FINAL_IMAGES[id]) return 'logos-final-certificates/'+CERT_FINAL_IMAGES[id];
  if(CERT_RANGE_IMAGES[id]) return 'logos-range-certificates-era/'+CERT_RANGE_IMAGES[id];
  return null;
}
function certificateImageUrl(defId){
  const key=certificateImageKey(defId); if(!key) return '';
  return CERT_IMAGE_ROOT+key.split('/').map(encodeURIComponent).join('/')+'.webp';
}
function certificateImageLayout(defId){
  const id=String(defId||'');
  if(/^book_\d+$/.test(id)) return CERT_IMAGE_LAYOUTS.book||null;
  return CERT_IMAGE_LAYOUTS[id]||null;
}

function parseCertificateDate(v){
  if(v==null||v==='') return null;
  const s=String(v), m=s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const d=m?new Date(Number(m[1]),Number(m[2])-1,Number(m[3])):new Date(v);
  return isNaN(d.getTime())?null:d;
}
function certificateDateText(v,fmt){
  const d=parseCertificateDate(v); if(!d) return '';
  const y=d.getFullYear(), mo=d.getMonth()+1, da=d.getDate();
  if(fmt==='kr') return y+'년 '+mo+'월 '+da+'일';
  return y+'.'+String(mo).padStart(2,'0')+'.'+String(da).padStart(2,'0');
}
function certificatePeriodText(start,end,fmt){
  const s=parseCertificateDate(start), e=parseCertificateDate(end);
  if(!s||!e) return '—';
  const n=(e.getFullYear()-s.getFullYear())*12+(e.getMonth()-s.getMonth())+1;
  if(n<1) return '—';
  if(fmt==='kr'){
    const head=s.getFullYear()+'년 '+(s.getMonth()+1)+'월 ~ ';
    const tail=(s.getFullYear()===e.getFullYear()?'':e.getFullYear()+'년 ')+(e.getMonth()+1)+'월';
    return head+tail+' ('+n+'개월)';
  }
  return certificateDateText(start,'dot')+' ~ '+certificateDateText(end,'dot');
}
/** 칸 종류별 표시 문자열. 값이 없으면 빈 문자열(그리는 쪽에서 '—'로 대체). */
function certificateFieldValue(field,meta){
  meta=meta||{};
  const rec=meta.certificateRecord||{}, award=meta.award||{};
  const completed=rec.completedAt||award.lastAt||rec.issuedAt||'';
  const issued=rec.issuedAt||completed;
  switch(field.kind){
    case 'name': return String(meta.memberName||'').trim()+(meta.baptismName?' '+String(meta.baptismName).trim():'');
    case 'date': return certificateDateText(completed,field.fmt);
    case 'no': return String(rec.certificateNo||award.certificateNo||'');
    case 'period': return certificatePeriodText(meta.periodStart||rec.periodStart,completed,field.fmt);
    case 'planName': return String(meta.planName||rec.planName||'말씀의 길').trim();
    case 'footer': return 'LOGOS 말씀의 길 · '+certificateDateText(issued,field.fmt||'dot')+' 발행';
    default: return '';
  }
}
/** 긴 인증번호를 하이픈 기준으로 가운데 근처에서 두 줄로 나눕니다. 하이픈이 없으면 한 줄. */
function certificateSplitNumber(text){
  const s=String(text||''), mid=s.length/2;
  let best=-1;
  for(let i=0;i<s.length;i++) if(s[i]==='-'&&(best<0||Math.abs(i-mid)<Math.abs(best-mid))) best=i;
  return best<=0?[s]:[s.slice(0,best),s.slice(best+1)];
}
/** 칸 너비에 맞는 글자 크기. measure(size,text)는 그 크기에서의 글자 폭을 돌려줍니다. */
function certificateFitSize(measure,text,size,maxW,minScale){
  const floor=Math.max(1,Math.floor(size*(minScale||0.45)));
  let s=size;
  while(s>floor&&measure(s,text)>maxW) s-=1;
  return s;
}
