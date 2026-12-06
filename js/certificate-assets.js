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
 * 86장 전부 규격이 있습니다. 권별 73권은 CERT_BOOK_LAYOUTS의 권별 제자리 규격(값 자리만 딱 맞게
 * 덮고 같은 자리·같은 크기·같은 색으로 다시 그림 — 라벨은 가리지 않습니다, docs/CERTIFICATE-IMAGES.md),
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
  pentateuch:{fields:[
    {kind:'name', cover:[670,1136,480,56], x:750, y:1164, align:'left', size:40, weight:600, ink:'#f4e9c2', maxW:400},
    {kind:'date', cover:[670,1226,480,56], x:750, y:1254, align:'left', size:40, weight:600, ink:'#f4e9c2', maxW:400},
    {kind:'no', cover:[670,1307,480,56], x:750, y:1335, align:'left', size:36, weight:600, ink:'#f4e9c2', maxW:400}
  ]},
  history:{fields:[
    {kind:'name', cover:[442,1259,196,71], x:454, y:1294, align:'left', size:48, weight:600, ink:'#5caa71', maxW:184},
    {kind:'date', cover:[857,1263,363,63], x:869, y:1294, align:'left', size:48, weight:600, ink:'#5eaa6f', maxW:351},
    {kind:'no', cover:[700,1394,366,42], x:712, y:1414, align:'left', size:38, weight:600, ink:'#69af79', maxW:354}
  ]},
  wisdom:{fields:[
    {kind:'name', cover:[556,1264,129,48], x:568, y:1287, align:'left', size:34, weight:600, ink:'#b9aeda', maxW:117},
    {kind:'date', cover:[972,1266,202,42], x:984, y:1286, align:'left', size:32, weight:600, ink:'#b5a2dc', maxW:190},
    {kind:'no', cover:[712,1391,332,40], x:724, y:1410, align:'left', size:40, weight:600, ink:'#180a49', maxW:320}
  ]},
  prophets:{fields:[
    {kind:'name', cover:[727,1283,135,51], x:739, y:1308, align:'left', size:36, weight:600, ink:'#6b9cdf', maxW:123},
    {kind:'date', cover:[728,1352,207,41], x:740, y:1372, align:'left', size:34, weight:600, ink:'#70a0de', maxW:195},
    {kind:'no', cover:[729,1414,316,40], x:741, y:1433, align:'left', size:38, weight:600, ink:'#6293d6', maxW:304}
  ]},
  gospels:{fields:[
    {kind:'name', cover:[785,1223,127,48], x:797, y:1246, align:'left', size:34, weight:600, ink:'#e4ddba', maxW:115},
    {kind:'date', cover:[786,1282,202,41], x:798, y:1302, align:'left', size:32, weight:600, ink:'#e5d8aa', maxW:190},
    {kind:'no', cover:[711,1338,343,41], x:723, y:1358, align:'left', size:40, weight:600, ink:'#e5d6a6', maxW:331}
  ]},
  acts:{fields:[
    {kind:'name', cover:[400,1200,194,71], x:412, y:1235, align:'left', size:56, weight:600, ink:'#e2e4e6', maxW:182},
    {kind:'date', cover:[905,1204,360,63], x:917, y:1235, align:'left', size:56, weight:600, ink:'#e2e4e7', maxW:348},
    {kind:'no', cover:[706,1360,372,42], x:718, y:1380, align:'left', size:44, weight:600, ink:'#fcfcfd', maxW:360}
  ]},
  epistles:{fields:[
    {kind:'name', cover:[785,1218,151,56], x:797, y:1245, align:'left', size:42, weight:600, ink:'#e3e6e7', maxW:139},
    {kind:'date', cover:[784,1295,227,45], x:796, y:1317, align:'left', size:38, weight:600, ink:'#d3d6d9', maxW:215},
    {kind:'no', cover:[726,1365,279,34], x:738, y:1381, align:'left', size:32, weight:600, ink:'#c2c8d0', maxW:267}
  ]},
  revelation:{fields:[
    {kind:'name', cover:[718,1121,164,57], x:800, y:1149, align:'center', size:46, weight:600, ink:'#e4eaee', maxW:152},
    {kind:'date', cover:[701,1236,197,39], x:800, y:1255, align:'center', size:36, weight:600, ink:'#dae0e7', maxW:185},
    {kind:'no', cover:[639,1333,322,39], x:800, y:1352, align:'center', size:36, weight:600, ink:'#cad1d8', maxW:310}
  ]},
  chrono:{fields:[
    {kind:'name', cover:[424,1267,183,66], x:436, y:1299, align:'left', size:52, weight:600, ink:'#c39be6', maxW:171},
    {kind:'date', cover:[927,1272,303,55], x:939, y:1299, align:'left', size:52, weight:600, ink:'#c59ae7', maxW:291},
    {kind:'no', cover:[687,1413,378,41], x:699, y:1433, align:'left', size:44, weight:600, ink:'#b994dd', maxW:366}
  ]},
  ot:{fields:[
    {kind:'name', cover:[829,1170,150,55], x:841, y:1197, align:'left', size:42, weight:600, ink:'#86c9c9', maxW:138},
    {kind:'date', cover:[784,1250,228,45], x:796, y:1272, align:'left', size:38, weight:600, ink:'#6fbdbc', maxW:216},
    {kind:'no', cover:[699,1320,383,45], x:711, y:1342, align:'left', size:42, weight:600, ink:'#6bbbbb', maxW:371}
  ]},
  nt:{fields:[
    {kind:'name', cover:[457,1157,161,59], x:469, y:1186, align:'left', size:46, weight:600, ink:'#e4d7ab', maxW:149},
    {kind:'date', cover:[905,1161,275,51], x:917, y:1186, align:'left', size:46, weight:600, ink:'#e7d197', maxW:263},
    {kind:'no', cover:[707,1251,326,38], x:719, y:1269, align:'left', size:38, weight:600, ink:'#dbd2a8', maxW:314}
  ]},
};
/* 권별 73권 제자리 규격(1600x1600 기준).
 * 각 권의 박힌 샘플 값(이름·날짜·번호) 자리만 딱 맞게 덮고 같은 자리·같은 크기·같은 색으로
 * 실제 발급 값을 다시 그립니다. cover는 박힌 값 bbox를 좌우 12px·상하 6px 확장한 크기입니다.
 * measurements/book-layouts-final.json 에서 생성 (scripts/combine-book-layouts.py).
 * book_12(역대기 상권, 흰 박스·진한 보라 글자), book_34(호세아서, split), book_46(마태오, split)은 수동 측정값입니다.
 * 범위 11개와 최종 2개는 CERT_IMAGE_LAYOUTS에 있습니다. */
// 권별 73권 제자리(in-place) 규격. combine-book-layouts.py가 book-layouts-final.json에서 생성.
// cover는 박힌 값 bbox + 여유(PAD_X=12, PAD_Y=6). 실제 값은 렌더 시 cover를 넓혀 제자리에 그린다.
// 권별 73권 제자리(in-place) 규격. combine-book-layouts.py가 book-layouts-final.json에서 생성.
// cover는 박힌 값 bbox + 여유(PAD_X=12, PAD_Y=6). 실제 값은 렌더 시 cover를 넓혀 제자리에 그린다.
// 권별 73권 제자리(in-place) 규격. combine-book-layouts.py가 book-layouts-final.json에서 생성.
// cover는 박힌 값 bbox + 여유(PAD_X=12, PAD_Y=6). 실제 값은 렌더 시 cover를 넓혀 제자리에 그린다.
const CERT_BOOK_LAYOUTS = {
  book_0:{fields:[{kind:'name', cover:[653,1194,301,47], x:804, y:1218, align:'center', size:36, weight:600, ink:'#bdebf1', maxW:289}, {kind:'date', cover:[611,1257,385,46], x:804, y:1280, align:'center', size:34, weight:600, ink:'#baecf1', maxW:373}, {kind:'no', cover:[545,1320,513,45], x:802, y:1342, align:'center', size:37, weight:600, ink:'#b9edf1', maxW:501}]},
  book_1:{fields:[{kind:'name', cover:[443,1192,170,56], x:528, y:1220, align:'center', size:48, weight:600, ink:'#f6fafc', maxW:158}, {kind:'date', cover:[885,1192,300,56], x:1035, y:1220, align:'center', size:48, weight:600, ink:'#f8fbfd', maxW:288}, {kind:'no', cover:[602,1299,404,37], x:804, y:1318, align:'center', size:28, weight:600, ink:'#f1f6fb', maxW:392}]},
  book_2:{fields:[{kind:'name', cover:[297,1187,158,53], x:376, y:1214, align:'center', size:46, weight:600, ink:'#efd7b7', maxW:146}, {kind:'date', cover:[664,1187,268,53], x:798, y:1214, align:'center', size:44, weight:600, ink:'#f0d1ad', maxW:256}, {kind:'no', cover:[1008,1187,416,53], x:1216, y:1214, align:'center', size:46, weight:600, ink:'#f1d3af', maxW:404}]},
  book_3:{fields:[{kind:'name', cover:[527,1193,142,47], x:598, y:1216, align:'center', size:40, weight:600, ink:'#e7dbc6', maxW:130}, {kind:'date', cover:[875,1193,236,47], x:993, y:1216, align:'center', size:38, weight:600, ink:'#ead9be', maxW:224}, {kind:'no', cover:[606,1266,387,64], x:800, y:1298, align:'center', size:40, weight:600, ink:'#ebd5b7', maxW:375}]},
  book_4:{fields:[{kind:'name', cover:[741,1110,120,40], x:801, y:1130, align:'center', size:32, weight:600, ink:'#f2f6fa', maxW:108}, {kind:'date', cover:[710,1189,182,52], x:801, y:1215, align:'center', size:28, weight:600, ink:'#f1f7fa', maxW:170}, {kind:'no', cover:[661,1265,281,52], x:802, y:1291, align:'center', size:28, weight:600, ink:'#f2f8fb', maxW:269}]},
  book_5:{fields:[{kind:'name', cover:[391,1127,148,40], x:465, y:1147, align:'center', size:32, weight:600, ink:'#ecf0f5', maxW:136}, {kind:'date', cover:[1055,1127,151,40], x:1130, y:1147, align:'center', size:32, weight:600, ink:'#ebeff6', maxW:139}, {kind:'no', cover:[973,1180,197,67], x:1072, y:1214, align:'center', size:48, weight:600, ink:'#f6fafd', maxW:185}]},
  book_6:{fields:[{kind:'name', cover:[354,1171,170,74], x:439, y:1208, align:'center', size:48, weight:600, ink:'#acd5a5', maxW:158}, {kind:'date', cover:[995,1173,279,70], x:1134, y:1208, align:'center', size:46, weight:600, ink:'#abd5a4', maxW:267}, {kind:'no', cover:[705,1192,334,56], x:872, y:1220, align:'center', size:34, weight:600, ink:'#f7f4da', maxW:322}]},
  book_7:{fields:[{kind:'name', cover:[719,1215,139,46], x:731, y:1238, align:'left', size:37, weight:600, ink:'#b0daae', maxW:127}, {kind:'date', cover:[719,1275,222,44], x:731, y:1297, align:'left', size:35, weight:600, ink:'#b2dab1', maxW:210}, {kind:'no', cover:[719,1334,349,44], x:731, y:1356, align:'left', size:35, weight:600, ink:'#bae3b5', maxW:337}]},
  book_8:{fields:[{kind:'name', cover:[715,1170,171,60], x:800, y:1200, align:'center', size:48, weight:600, ink:'#f9fcfe', maxW:159}, {kind:'date', cover:[340,1274,225,64], x:452, y:1306, align:'center', size:36, weight:600, ink:'#b185e6', maxW:213}, {kind:'no', cover:[945,1340,370,54], x:1130, y:1367, align:'center', size:38, weight:600, ink:'#ad84e0', maxW:358}]},
  book_9:{fields:[{kind:'name', cover:[463,1175,158,53], x:542, y:1202, align:'center', size:46, weight:600, ink:'#f6fafd', maxW:146}, {kind:'date', cover:[929,1175,257,53], x:1058, y:1202, align:'center', size:42, weight:600, ink:'#f9fcfe', maxW:245}, {kind:'no', cover:[607,1286,387,44], x:800, y:1308, align:'center', size:40, weight:600, ink:'#f8fbfe', maxW:375}]},
  book_10:{fields:[{kind:'name', cover:[448,1133,147,49], x:460, y:1158, align:'left', size:42, weight:600, ink:'#e0cff5', maxW:135}, {kind:'date', cover:[949,1197,246,51], x:961, y:1222, align:'left', size:40, weight:600, ink:'#cba2eb', maxW:234}, {kind:'no', cover:[606,1230,387,64], x:618, y:1262, align:'left', size:40, weight:600, ink:'#ccb0ed', maxW:375}]},
  book_11:{fields:[{kind:'name', cover:[327,1274,142,64], x:398, y:1306, align:'center', size:40, weight:600, ink:'#edf0f4', maxW:130}, {kind:'date', cover:[673,1275,246,64], x:796, y:1307, align:'center', size:40, weight:600, ink:'#ecf0f4', maxW:234}, {kind:'no', cover:[983,1275,387,64], x:1176, y:1307, align:'center', size:40, weight:600, ink:'#ecf0f4', maxW:375}]},
  book_12:{fields:[{kind:'name', cover:[348,1239,123,45], x:410, y:1262, align:'center', size:36, weight:600, ink:'#320e62', maxW:111}, {kind:'date', cover:[685,1241,215,40], x:792, y:1261, align:'center', size:30, weight:600, ink:'#320e62', maxW:203}, {kind:'no', cover:[1005,1240,346,41], x:1178, y:1260, align:'center', size:32, weight:600, ink:'#320e62', maxW:334}]},
  book_13:{fields:[{kind:'name', cover:[569,1154,464,46], x:801, y:1177, align:'center', size:38, weight:600, ink:'#e4d5f9', maxW:452}, {kind:'date', cover:[525,1229,203,44], x:626, y:1251, align:'center', size:32, weight:600, ink:'#e7d5fa', maxW:191}, {kind:'no', cover:[959,1216,316,56], x:1117, y:1244, align:'center', size:32, weight:600, ink:'#f4e9c2', maxW:304}]},
  book_14:{fields:[{kind:'name', cover:[725,1124,148,40], x:799, y:1144, align:'center', size:32, weight:600, ink:'#e7d5a2', maxW:136}, {kind:'date', cover:[490,1315,214,58], x:597, y:1344, align:'center', size:34, weight:600, ink:'#ded0a3', maxW:202}, {kind:'no', cover:[823,1315,334,58], x:990, y:1344, align:'center', size:34, weight:600, ink:'#e4ce91', maxW:322}]},
  book_15:{fields:[{kind:'name', cover:[613,1154,375,59], x:800, y:1184, align:'center', size:48, weight:600, ink:'#e7cb7c', maxW:363}, {kind:'date', cover:[390,1274,225,60], x:502, y:1304, align:'center', size:36, weight:600, ink:'#d7cba1', maxW:213}, {kind:'no', cover:[917,1271,370,62], x:1102, y:1302, align:'center', size:38, weight:600, ink:'#f4e9c2', maxW:358}]},
  book_16:{fields:[{kind:'name', cover:[609,1176,385,62], x:802, y:1207, align:'center', size:48, weight:600, ink:'#fafdff', maxW:373}, {kind:'date', cover:[472,1334,225,41], x:584, y:1354, align:'center', size:36, weight:600, ink:'#f7fbff', maxW:213}, {kind:'no', cover:[813,1312,387,64], x:1006, y:1344, align:'center', size:40, weight:600, ink:'#f8fbfe', maxW:375}]},
  book_17:{fields:[{kind:'name', cover:[354,1198,365,57], x:536, y:1226, align:'center', size:48, weight:600, ink:'#6ea8f3', maxW:353}, {kind:'date', cover:[930,1198,300,57], x:1080, y:1226, align:'center', size:48, weight:600, ink:'#67a5f4', maxW:288}, {kind:'no', cover:[847,1354,459,50], x:1076, y:1379, align:'center', size:48, weight:600, ink:'#f4e9c2', maxW:447}]},
  book_18:{fields:[{kind:'name', cover:[614,1213,371,60], x:800, y:1243, align:'center', size:48, weight:600, ink:'#95b9f4', maxW:359}, {kind:'date', cover:[460,1305,225,46], x:572, y:1328, align:'center', size:36, weight:600, ink:'#f4e9c2', maxW:213}, {kind:'no', cover:[841,1341,352,60], x:1017, y:1371, align:'center', size:36, weight:600, ink:'#94b8f1', maxW:340}]},
  book_19:{fields:[{kind:'name', cover:[281,1255,272,60], x:417, y:1285, align:'center', size:36, weight:600, ink:'#d28973', maxW:260}, {kind:'date', cover:[690,1256,214,58], x:797, y:1285, align:'center', size:34, weight:600, ink:'#d48873', maxW:202}, {kind:'no', cover:[1012,1256,334,58], x:1179, y:1285, align:'center', size:34, weight:600, ink:'#ce8873', maxW:322}]},
  book_20:{fields:[{kind:'name', cover:[627,1149,351,53], x:639, y:1176, align:'left', size:48, weight:600, ink:'#edecde', maxW:339}, {kind:'date', cover:[472,1237,193,40], x:484, y:1257, align:'left', size:30, weight:600, ink:'#e7e7de', maxW:181}, {kind:'no', cover:[876,1269,299,54], x:888, y:1296, align:'left', size:30, weight:600, ink:'#f4e9c2', maxW:287}]},
  book_21:{fields:[{kind:'name', cover:[624,1191,351,54], x:800, y:1218, align:'center', size:48, weight:600, ink:'#e4cfaf', maxW:339}, {kind:'date', cover:[378,1312,225,60], x:490, y:1342, align:'center', size:36, weight:600, ink:'#cdc1ed', maxW:213}, {kind:'no', cover:[866,1312,423,60], x:1078, y:1342, align:'center', size:36, weight:600, ink:'#b87af7', maxW:411}]},
  book_22:{fields:[{kind:'name', cover:[651,1139,298,45], x:800, y:1162, align:'center', size:40, weight:600, ink:'#eeebe1', maxW:286}, {kind:'date', cover:[693,1205,214,58], x:800, y:1234, align:'center', size:34, weight:600, ink:'#efece4', maxW:202}, {kind:'no', cover:[616,1279,370,62], x:801, y:1310, align:'center', size:38, weight:600, ink:'#f0ece1', maxW:358}]},
  book_23:{fields:[{kind:'name', cover:[665,1159,272,60], x:801, y:1189, align:'center', size:36, weight:600, ink:'#f4e9c2', maxW:260}, {kind:'date', cover:[516,1283,193,54], x:612, y:1310, align:'center', size:30, weight:600, ink:'#f4e9c2', maxW:181}, {kind:'no', cover:[835,1283,299,54], x:984, y:1310, align:'center', size:30, weight:600, ink:'#ded5f4', maxW:287}]},
  book_24:{fields:[{kind:'name', cover:[546,1106,511,49], x:802, y:1130, align:'center', size:44, weight:600, ink:'#e7dfb0', maxW:499}, {kind:'date', cover:[589,1168,419,46], x:798, y:1191, align:'center', size:38, weight:600, ink:'#eaddab', maxW:407}, {kind:'no', cover:[521,1227,562,46], x:802, y:1250, align:'center', size:40, weight:600, ink:'#e9dca9', maxW:550}]},
  book_25:{fields:[{kind:'name', cover:[337,1183,298,47], x:486, y:1206, align:'center', size:40, weight:600, ink:'#edf3fb', maxW:286}, {kind:'date', cover:[1030,1183,225,47], x:1142, y:1206, align:'center', size:36, weight:600, ink:'#f0f5fc', maxW:213}, {kind:'no', cover:[1030,1379,299,54], x:1180, y:1406, align:'center', size:30, weight:600, ink:'#f4e9c2', maxW:287}]},
  book_26:{fields:[{kind:'name', cover:[780,1191,238,48], x:899, y:1215, align:'center', size:39, weight:600, ink:'#d8d0ad', maxW:226}, {kind:'date', cover:[534,1269,185,40], x:626, y:1289, align:'center', size:30, weight:600, ink:'#ded1a8', maxW:173}, {kind:'no', cover:[961,1269,310,40], x:1116, y:1289, align:'center', size:30, weight:600, ink:'#dfd4a9', maxW:298}]},
  book_27:{fields:[{kind:'name', cover:[367,1169,351,55], x:542, y:1196, align:'center', size:48, weight:600, ink:'#f2de9e', maxW:339}, {kind:'date', cover:[914,1169,289,55], x:1058, y:1196, align:'center', size:48, weight:600, ink:'#f3dd99', maxW:277}, {kind:'no', cover:[586,1382,435,38], x:804, y:1401, align:'center', size:30, weight:600, ink:'#e8d7a5', maxW:423}]},
  book_28:{fields:[{kind:'name', cover:[746,1187,269,47], x:880, y:1210, align:'center', size:38, weight:600, ink:'#e8f1fc', maxW:257}, {kind:'date', cover:[782,1251,192,39], x:878, y:1270, align:'center', size:30, weight:600, ink:'#ebf4fd', maxW:180}, {kind:'no', cover:[701,1304,370,67], x:886, y:1338, align:'center', size:38, weight:600, ink:'#f4f8ff', maxW:358}]},
  book_29:{fields:[{kind:'name', cover:[332,1217,298,64], x:481, y:1249, align:'center', size:40, weight:600, ink:'#ebedf6', maxW:286}, {kind:'date', cover:[1000,1218,236,62], x:1118, y:1249, align:'center', size:38, weight:600, ink:'#edf2fa', maxW:224}, {kind:'no', cover:[671,1434,303,47], x:822, y:1458, align:'center', size:36, weight:600, ink:'#f5f9fd', maxW:291}]},
  book_30:{fields:[{kind:'name', cover:[555,1227,499,51], x:804, y:1252, align:'center', size:44, weight:600, ink:'#e4edfc', maxW:487}, {kind:'date', cover:[607,1296,392,45], x:803, y:1318, align:'center', size:36, weight:600, ink:'#e8f0fd', maxW:380}, {kind:'no', cover:[707,1362,353,44], x:884, y:1384, align:'center', size:36, weight:600, ink:'#edf4ff', maxW:341}]},
  book_31:{fields:[{kind:'name', cover:[633,1183,338,53], x:802, y:1210, align:'center', size:46, weight:600, ink:'#6aa6ec', maxW:326}, {kind:'date', cover:[496,1304,203,56], x:598, y:1332, align:'center', size:32, weight:600, ink:'#dbeafe', maxW:191}, {kind:'no', cover:[830,1303,334,58], x:997, y:1332, align:'center', size:34, weight:600, ink:'#dceafe', maxW:322}]},
  book_32:{fields:[{kind:'name', cover:[726,1152,339,54], x:738, y:1179, align:'left', size:46, weight:600, ink:'#76a8e7', maxW:327}, {kind:'date', cover:[390,1243,193,38], x:402, y:1262, align:'left', size:30, weight:600, ink:'#7faee8', maxW:181}, {kind:'no', cover:[959,1269,316,56], x:971, y:1297, align:'left', size:32, weight:600, ink:'#f4e9c2', maxW:304}]},
  book_33:{fields:[{kind:'name', cover:[218,1278,312,50], x:374, y:1303, align:'center', size:42, weight:600, ink:'#f7fafe', maxW:300}, {kind:'date', cover:[672,1278,246,50], x:795, y:1303, align:'center', size:40, weight:600, ink:'#f9fdff', maxW:234}, {kind:'no', cover:[993,1278,405,50], x:1196, y:1303, align:'center', size:42, weight:600, ink:'#f9fcff', maxW:393}]},
  book_34:{fields:[{kind:'name', cover:[333,1194,398,68], x:532, y:1228, align:'center', size:48, weight:600, ink:'#368bf4', maxW:386}, {kind:'date', cover:[902,1198,334,60], x:1069, y:1228, align:'center', size:48, weight:600, ink:'#368bf4', maxW:322}, {kind:'no', cover:[496,1343,610,64], x:801, y:1375, align:'center', size:48, weight:600, ink:'#368bf4', maxW:598}]},
  book_35:{fields:[{kind:'name', cover:[621,1189,365,57], x:804, y:1218, align:'center', size:48, weight:600, ink:'#f3f8fe', maxW:353}, {kind:'date', cover:[526,1309,171,50], x:612, y:1334, align:'center', size:26, weight:600, ink:'#94b7e3', maxW:159}, {kind:'no', cover:[861,1323,258,32], x:990, y:1339, align:'center', size:24, weight:600, ink:'#f4e9c2', maxW:246}]},
  book_36:{fields:[{kind:'name', cover:[679,1159,338,54], x:691, y:1186, align:'left', size:46, weight:600, ink:'#f9fcfe', maxW:326}, {kind:'date', cover:[426,1265,246,64], x:438, y:1297, align:'left', size:40, weight:600, ink:'#f3f8fd', maxW:234}, {kind:'no', cover:[860,1265,387,64], x:872, y:1297, align:'left', size:40, weight:600, ink:'#f7fbfe', maxW:375}]},
  book_37:{fields:[{kind:'name', cover:[772,1122,238,63], x:891, y:1154, align:'center', size:48, weight:600, ink:'#f6fbfe', maxW:226}, {kind:'date', cover:[684,1219,236,62], x:802, y:1250, align:'center', size:38, weight:600, ink:'#f7fbff', maxW:224}, {kind:'no', cover:[569,1312,459,72], x:798, y:1348, align:'center', size:48, weight:600, ink:'#f9fdff', maxW:447}]},
  book_38:{fields:[{kind:'name', cover:[612,1141,378,61], x:801, y:1172, align:'center', size:48, weight:600, ink:'#fafcfe', maxW:366}, {kind:'date', cover:[677,1243,246,64], x:800, y:1275, align:'center', size:40, weight:600, ink:'#f7fafe', maxW:234}, {kind:'no', cover:[606,1344,387,64], x:800, y:1376, align:'center', size:40, weight:600, ink:'#f8fbfe', maxW:375}]},
  book_39:{fields:[{kind:'name', cover:[618,1138,367,58], x:802, y:1167, align:'center', size:48, weight:600, ink:'#f0f9ff', maxW:355}, {kind:'date', cover:[397,1257,214,58], x:504, y:1286, align:'center', size:34, weight:600, ink:'#c8d9f4', maxW:202}, {kind:'no', cover:[923,1273,336,40], x:1091, y:1293, align:'center', size:34, weight:600, ink:'#ebf7ff', maxW:324}]},
  book_40:{fields:[{kind:'name', cover:[619,1140,365,56], x:802, y:1168, align:'center', size:48, weight:600, ink:'#83b3f3', maxW:353}, {kind:'date', cover:[485,1239,193,54], x:582, y:1266, align:'center', size:30, weight:600, ink:'#9ab8e4', maxW:181}, {kind:'no', cover:[856,1236,316,56], x:1014, y:1264, align:'center', size:32, weight:600, ink:'#83afeb', maxW:304}]},
  book_41:{fields:[{kind:'name', cover:[309,1157,351,56], x:484, y:1185, align:'center', size:48, weight:600, ink:'#99c3f6', maxW:339}, {kind:'date', cover:[345,1303,279,48], x:484, y:1327, align:'center', size:46, weight:600, ink:'#99c3f6', maxW:267}, {kind:'no', cover:[870,1138,459,72], x:1100, y:1174, align:'center', size:48, weight:600, ink:'#f4e9c2', maxW:447}]},
  book_42:{fields:[{kind:'name', cover:[622,1106,365,57], x:804, y:1134, align:'center', size:48, weight:600, ink:'#f9fcff', maxW:353}, {kind:'date', cover:[456,1243,236,42], x:574, y:1264, align:'center', size:38, weight:600, ink:'#f8fbfe', maxW:224}, {kind:'no', cover:[844,1223,370,62], x:1029, y:1254, align:'center', size:38, weight:600, ink:'#f4e9c2', maxW:358}]},
  book_43:{fields:[{kind:'name', cover:[412,1224,298,48], x:561, y:1248, align:'center', size:40, weight:600, ink:'#e5d9a5', maxW:286}, {kind:'date', cover:[457,1323,203,56], x:558, y:1351, align:'center', size:32, weight:600, ink:'#d6ceac', maxW:191}, {kind:'no', cover:[855,1322,334,58], x:1022, y:1351, align:'center', size:34, weight:600, ink:'#e4d59e', maxW:322}]},
  book_44:{fields:[{kind:'name', cover:[253,1299,325,68], x:416, y:1333, align:'center', size:44, weight:600, ink:'#f4e9c2', maxW:313}, {kind:'date', cover:[1053,1297,279,70], x:1192, y:1332, align:'center', size:46, weight:600, ink:'#f4e9c2', maxW:267}, {kind:'no', cover:[741,1425,253,30], x:868, y:1440, align:'center', size:24, weight:600, ink:'#e4ce81', maxW:241}]},
  book_45:{fields:[{kind:'name', cover:[583,1088,438,67], x:802, y:1122, align:'center', size:48, weight:600, ink:'#edcf80', maxW:426}, {kind:'date', cover:[693,1183,214,58], x:800, y:1212, align:'center', size:34, weight:600, ink:'#ebd589', maxW:202}, {kind:'no', cover:[631,1268,334,58], x:798, y:1297, align:'center', size:34, weight:600, ink:'#e1d19d', maxW:322}]},
  book_46:{fields:[{kind:'name', cover:[588,1120,429,67], x:802, y:1154, align:'center', size:48, weight:600, ink:'#e9cd8d', maxW:417}, {kind:'date', cover:[381,1298,199,40], x:480, y:1318, align:'center', size:30, weight:600, ink:'#e9cd8d', maxW:187}, {kind:'no', cover:[941,1298,330,39], x:1106, y:1318, align:'center', size:30, weight:600, ink:'#e9cd8d', maxW:318}]},
  book_47:{fields:[{kind:'name', cover:[602,1120,398,62], x:801, y:1151, align:'center', size:48, weight:600, ink:'#ecd6a0', maxW:386}, {kind:'date', cover:[310,1306,246,64], x:433, y:1338, align:'center', size:40, weight:600, ink:'#f4e9c2', maxW:234}, {kind:'no', cover:[953,1304,405,66], x:1156, y:1337, align:'center', size:42, weight:600, ink:'#f4e9c2', maxW:393}]},
  book_48:{fields:[{kind:'name', cover:[749,1122,298,46], x:761, y:1145, align:'left', size:40, weight:600, ink:'#e3d8b0', maxW:286}, {kind:'date', cover:[749,1187,214,43], x:761, y:1208, align:'left', size:34, weight:600, ink:'#e4d4a6', maxW:202}, {kind:'no', cover:[755,1251,301,41], x:767, y:1272, align:'left', size:33, weight:600, ink:'#e3d4a7', maxW:289}]},
  book_49:{fields:[{kind:'name', cover:[537,1130,530,52], x:802, y:1156, align:'center', size:44, weight:600, ink:'#e8d5a3', maxW:518}, {kind:'date', cover:[740,1192,225,46], x:852, y:1215, align:'center', size:36, weight:600, ink:'#e5d09c', maxW:213}, {kind:'no', cover:[736,1248,316,45], x:894, y:1270, align:'center', size:32, weight:600, ink:'#e2d1a2', maxW:304}]},
  book_50:{fields:[{kind:'name', cover:[332,1200,338,70], x:501, y:1235, align:'center', size:46, weight:600, ink:'#ecf1f7', maxW:326}, {kind:'date', cover:[970,1201,279,70], x:1110, y:1236, align:'center', size:46, weight:600, ink:'#e9ecf4', maxW:267}, {kind:'no', cover:[1135,1391,245,48], x:1258, y:1415, align:'center', size:24, weight:600, ink:'#f4e9c2', maxW:233}]},
  book_51:{fields:[{kind:'name', cover:[750,1125,282,45], x:762, y:1148, align:'left', size:37, weight:600, ink:'#ebf4fc', maxW:270}, {kind:'date', cover:[746,1197,203,41], x:758, y:1218, align:'left', size:32, weight:600, ink:'#edf6fc', maxW:191}, {kind:'no', cover:[751,1265,292,41], x:763, y:1286, align:'left', size:33, weight:600, ink:'#edf5fc', maxW:280}]},
  book_52:{fields:[{kind:'name', cover:[752,1102,285,46], x:764, y:1125, align:'left', size:38, weight:600, ink:'#f0f4f8', maxW:273}, {kind:'date', cover:[754,1172,214,42], x:766, y:1193, align:'left', size:34, weight:600, ink:'#f1f6f9', maxW:202}, {kind:'no', cover:[754,1239,316,41], x:766, y:1260, align:'left', size:32, weight:600, ink:'#eff3f7', maxW:304}]},
  book_53:{fields:[{kind:'name', cover:[603,1076,397,61], x:802, y:1106, align:'center', size:48, weight:600, ink:'#f4f9fb', maxW:385}, {kind:'date', cover:[411,1217,246,64], x:534, y:1249, align:'center', size:40, weight:600, ink:'#e8edf3', maxW:234}, {kind:'no', cover:[867,1215,405,66], x:1070, y:1248, align:'center', size:42, weight:600, ink:'#f2f7fb', maxW:393}]},
  book_54:{fields:[{kind:'name', cover:[458,1175,312,51], x:470, y:1200, align:'left', size:42, weight:600, ink:'#f4f7fa', maxW:300}, {kind:'date', cover:[1075,1160,236,62], x:1087, y:1191, align:'left', size:38, weight:600, ink:'#f4e9c2', maxW:224}, {kind:'no', cover:[688,1250,370,62], x:700, y:1281, align:'left', size:38, weight:600, ink:'#f4e9c2', maxW:358}]},
  book_55:{fields:[{kind:'name', cover:[728,1125,142,35], x:799, y:1142, align:'center', size:26, weight:600, ink:'#e3e7ef', maxW:130}, {kind:'date', cover:[307,1373,236,62], x:425, y:1404, align:'center', size:38, weight:600, ink:'#f4e9c2', maxW:224}, {kind:'no', cover:[973,1373,370,62], x:1158, y:1404, align:'center', size:38, weight:600, ink:'#f4e9c2', maxW:358}]},
  book_56:{fields:[{kind:'name', cover:[459,1143,141,39], x:530, y:1162, align:'center', size:30, weight:600, ink:'#f1f4f9', maxW:129}, {kind:'date', cover:[997,1143,143,39], x:1068, y:1162, align:'center', size:30, weight:600, ink:'#f1f3f7', maxW:131}, {kind:'no', cover:[910,1189,325,63], x:1072, y:1220, align:'center', size:48, weight:600, ink:'#fcfdfe', maxW:313}]},
  book_57:{fields:[{kind:'name', cover:[668,1110,272,45], x:804, y:1132, align:'center', size:36, weight:600, ink:'#e9edf3', maxW:260}, {kind:'date', cover:[510,1219,193,54], x:606, y:1246, align:'center', size:30, weight:600, ink:'#dbdfe7', maxW:181}, {kind:'no', cover:[842,1219,299,54], x:992, y:1246, align:'center', size:30, weight:600, ink:'#f3f6fa', maxW:287}]},
  book_58:{fields:[{kind:'name', cover:[839,1118,312,48], x:851, y:1142, align:'left', size:42, weight:600, ink:'#f0f4fa', maxW:300}, {kind:'date', cover:[617,1171,203,39], x:629, y:1190, align:'left', size:32, weight:600, ink:'#f0f4fa', maxW:191}, {kind:'no', cover:[618,1204,334,58], x:630, y:1233, align:'left', size:34, weight:600, ink:'#f0f5fb', maxW:322}]},
  book_59:{fields:[{kind:'name', cover:[594,1130,409,63], x:798, y:1162, align:'center', size:48, weight:600, ink:'#f4f8fc', maxW:397}, {kind:'date', cover:[346,1263,225,60], x:458, y:1293, align:'center', size:36, weight:600, ink:'#f4e9c2', maxW:213}, {kind:'no', cover:[970,1263,352,60], x:1146, y:1293, align:'center', size:36, weight:600, ink:'#f4e9c2', maxW:340}]},
  book_60:{fields:[{kind:'name', cover:[690,1112,219,54], x:800, y:1139, align:'center', size:47, weight:600, ink:'#eaeaeb', maxW:207}, {kind:'date', cover:[441,1302,214,58], x:548, y:1331, align:'center', size:34, weight:600, ink:'#f4e9c2', maxW:202}, {kind:'no', cover:[867,1302,334,58], x:1034, y:1331, align:'center', size:34, weight:600, ink:'#f2f7fb', maxW:322}]},
  book_61:{fields:[{kind:'name', cover:[333,1185,383,59], x:524, y:1214, align:'center', size:48, weight:600, ink:'#f0f6fb', maxW:371}, {kind:'date', cover:[935,1185,300,59], x:1085, y:1214, align:'center', size:48, weight:600, ink:'#eff3f7', maxW:288}, {kind:'no', cover:[605,1324,386,65], x:798, y:1356, align:'center', size:36, weight:600, ink:'#e4ebf4', maxW:374}]},
  book_62:{fields:[{kind:'name', cover:[618,1119,365,74], x:800, y:1156, align:'center', size:48, weight:600, ink:'#dadad9', maxW:353}, {kind:'date', cover:[500,1250,171,50], x:586, y:1275, align:'center', size:26, weight:600, ink:'#f4e9c2', maxW:159}, {kind:'no', cover:[874,1215,281,47], x:1014, y:1238, align:'center', size:28, weight:600, ink:'#dadad9', maxW:269}]},
  book_63:{fields:[{kind:'name', cover:[742,1102,325,51], x:754, y:1128, align:'left', size:44, weight:600, ink:'#edf2f7', maxW:313}, {kind:'date', cover:[781,1170,225,44], x:793, y:1192, align:'left', size:36, weight:600, ink:'#f0f4f9', maxW:213}, {kind:'no', cover:[540,1232,527,44], x:552, y:1254, align:'left', size:36, weight:600, ink:'#eef2f7', maxW:515}]},
  book_64:{fields:[{kind:'name', cover:[598,1103,404,63], x:800, y:1134, align:'center', size:48, weight:600, ink:'#f4f7fb', maxW:392}, {kind:'date', cover:[490,1224,193,54], x:586, y:1251, align:'center', size:30, weight:600, ink:'#dfe4ed', maxW:181}, {kind:'no', cover:[855,1224,299,54], x:1004, y:1251, align:'center', size:30, weight:600, ink:'#eff3f9', maxW:287}]},
  book_65:{fields:[{kind:'name', cover:[612,1116,378,59], x:801, y:1146, align:'center', size:48, weight:600, ink:'#edf2f8', maxW:366}, {kind:'date', cover:[423,1249,193,54], x:520, y:1276, align:'center', size:30, weight:600, ink:'#d5dbe5', maxW:181}, {kind:'no', cover:[929,1249,299,54], x:1078, y:1276, align:'center', size:30, weight:600, ink:'#f4e9c2', maxW:287}]},
  book_66:{fields:[{kind:'name', cover:[380,1155,312,49], x:392, y:1180, align:'left', size:42, weight:600, ink:'#f1f8fc', maxW:300}, {kind:'date', cover:[939,1138,246,64], x:951, y:1170, align:'left', size:40, weight:600, ink:'#e6ecf5', maxW:234}, {kind:'no', cover:[614,1239,370,62], x:626, y:1270, align:'left', size:38, weight:600, ink:'#f1f6fb', maxW:358}]},
  book_67:{fields:[{kind:'name', cover:[590,1110,421,64], x:800, y:1142, align:'center', size:48, weight:600, ink:'#edf1f8', maxW:409}, {kind:'date', cover:[615,1189,372,41], x:801, y:1210, align:'center', size:32, weight:600, ink:'#e6ebf6', maxW:360}, {kind:'no', cover:[556,1238,495,41], x:804, y:1258, align:'center', size:34, weight:600, ink:'#e7edf5', maxW:483}]},
  book_68:{fields:[{kind:'name', cover:[748,1104,285,46], x:760, y:1127, align:'left', size:38, weight:600, ink:'#edf0f4', maxW:273}, {kind:'date', cover:[748,1176,214,45], x:760, y:1198, align:'left', size:34, weight:600, ink:'#ebeff4', maxW:202}, {kind:'no', cover:[557,1243,500,53], x:569, y:1270, align:'left', size:46, weight:600, ink:'#edf0f5', maxW:488}]},
  book_69:{fields:[{kind:'name', cover:[614,1147,373,58], x:800, y:1176, align:'center', size:48, weight:600, ink:'#f3f7fb', maxW:361}, {kind:'date', cover:[707,1259,186,37], x:800, y:1278, align:'center', size:28, weight:600, ink:'#e5e9ed', maxW:174}, {kind:'no', cover:[641,1354,318,37], x:800, y:1372, align:'center', size:30, weight:600, ink:'#cdcdce', maxW:306}]},
  book_70:{fields:[{kind:'name', cover:[373,1125,421,44], x:584, y:1147, align:'center', size:34, weight:600, ink:'#e8edf3', maxW:409}, {kind:'date', cover:[531,1191,193,41], x:628, y:1212, align:'center', size:30, weight:600, ink:'#e8ecf1', maxW:181}, {kind:'no', cover:[980,1178,299,54], x:1130, y:1205, align:'center', size:30, weight:600, ink:'#f4e9c2', maxW:287}]},
  book_71:{fields:[{kind:'name', cover:[625,1156,351,55], x:800, y:1184, align:'center', size:48, weight:600, ink:'#f2f6fb', maxW:339}, {kind:'date', cover:[476,1281,182,52], x:567, y:1307, align:'center', size:28, weight:600, ink:'#dadee8', maxW:170}, {kind:'no', cover:[886,1296,281,34], x:1026, y:1313, align:'center', size:25, weight:600, ink:'#e9eef5', maxW:269}]},
  book_72:{fields:[{kind:'name', cover:[725,1097,351,55], x:737, y:1124, align:'left', size:48, weight:600, ink:'#edf2f6', maxW:339}, {kind:'date', cover:[602,1174,400,45], x:614, y:1196, align:'left', size:36, weight:600, ink:'#ebeff4', maxW:388}, {kind:'no', cover:[545,1239,515,44], x:557, y:1261, align:'left', size:36, weight:600, ink:'#ecf1f6', maxW:503}]},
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
  if(/^book_\d+$/.test(id)) return CERT_BOOK_LAYOUTS[id]||null;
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
