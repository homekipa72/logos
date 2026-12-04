/* certificate-images.js — 정적 인증서 이미지 연결 (생성 파일)
 * /certificates/ 폴더의 WebP 이미지와 증표 defId를 연결한다.
 * 원본: /certificates/index.json (86장). 폴더가 배포에 없으면 certificateImageForDef는 null을 돌려주고
 * 보관함은 썸네일 없이 기존 카드만 보여준다.
 */
'use strict';
const CERTIFICATE_IMAGE_MAP={
  'book_0':{full:'/certificates/logos-books-pentateuch/01-창세기-청록.webp',thumb:'/certificates/thumbs/logos-books-pentateuch/01-창세기-청록.webp'},
  'book_1':{full:'/certificates/logos-books-pentateuch/02-탈출기-빨강.webp',thumb:'/certificates/thumbs/logos-books-pentateuch/02-탈출기-빨강.webp'},
  'book_2':{full:'/certificates/logos-books-pentateuch/03-레위기-갈색.webp',thumb:'/certificates/thumbs/logos-books-pentateuch/03-레위기-갈색.webp'},
  'book_3':{full:'/certificates/logos-books-pentateuch/04-민수기-갈색.webp',thumb:'/certificates/thumbs/logos-books-pentateuch/04-민수기-갈색.webp'},
  'book_4':{full:'/certificates/logos-books-pentateuch/05-신명기-갈색.webp',thumb:'/certificates/thumbs/logos-books-pentateuch/05-신명기-갈색.webp'},
  'book_5':{full:'/certificates/logos-books-history/01-여호수아기-초록.webp',thumb:'/certificates/thumbs/logos-books-history/01-여호수아기-초록.webp'},
  'book_6':{full:'/certificates/logos-books-history/02-판관기-초록.webp',thumb:'/certificates/thumbs/logos-books-history/02-판관기-초록.webp'},
  'book_7':{full:'/certificates/logos-books-history/03-룻기-초록.webp',thumb:'/certificates/thumbs/logos-books-history/03-룻기-초록.webp'},
  'book_8':{full:'/certificates/logos-books-history/04-사무엘기-상권-보라.webp',thumb:'/certificates/thumbs/logos-books-history/04-사무엘기-상권-보라.webp'},
  'book_9':{full:'/certificates/logos-books-history/05-사무엘기-하권-보라.webp',thumb:'/certificates/thumbs/logos-books-history/05-사무엘기-하권-보라.webp'},
  'book_10':{full:'/certificates/logos-books-history/06-열왕기-상권-보라.webp',thumb:'/certificates/thumbs/logos-books-history/06-열왕기-상권-보라.webp'},
  'book_11':{full:'/certificates/logos-books-history/07-열왕기-하권-분열왕국.webp',thumb:'/certificates/thumbs/logos-books-history/07-열왕기-하권-분열왕국.webp'},
  'book_12':{full:'/certificates/logos-books-history/08-역대기-상권-보라.webp',thumb:'/certificates/thumbs/logos-books-history/08-역대기-상권-보라.webp'},
  'book_13':{full:'/certificates/logos-books-history/09-역대기-하권-보라.webp',thumb:'/certificates/thumbs/logos-books-history/09-역대기-하권-보라.webp'},
  'book_14':{full:'/certificates/logos-books-history/10-에즈라기-노랑.webp',thumb:'/certificates/thumbs/logos-books-history/10-에즈라기-노랑.webp'},
  'book_15':{full:'/certificates/logos-books-history/11-느헤미야기-노랑.webp',thumb:'/certificates/thumbs/logos-books-history/11-느헤미야기-노랑.webp'},
  'book_16':{full:'/certificates/logos-books-history/12-토빗기-파랑.webp',thumb:'/certificates/thumbs/logos-books-history/12-토빗기-파랑.webp'},
  'book_17':{full:'/certificates/logos-books-history/13-유딧기-파랑.webp',thumb:'/certificates/thumbs/logos-books-history/13-유딧기-파랑.webp'},
  'book_18':{full:'/certificates/logos-books-history/14-에스테르기-파랑.webp',thumb:'/certificates/thumbs/logos-books-history/14-에스테르기-파랑.webp'},
  'book_19':{full:'/certificates/logos-books-history/15-마카베오기-상권-주황.webp',thumb:'/certificates/thumbs/logos-books-history/15-마카베오기-상권-주황.webp'},
  'book_20':{full:'/certificates/logos-books-history/16-마카베오기-하권-주황.webp',thumb:'/certificates/thumbs/logos-books-history/16-마카베오기-하권-주황.webp'},
  'book_21':{full:'/certificates/logos-books-wisdom/01-욥기-보라.webp',thumb:'/certificates/thumbs/logos-books-wisdom/01-욥기-보라.webp'},
  'book_22':{full:'/certificates/logos-books-wisdom/02-시편-보라.webp',thumb:'/certificates/thumbs/logos-books-wisdom/02-시편-보라.webp'},
  'book_23':{full:'/certificates/logos-books-wisdom/03-잠언-보라.webp',thumb:'/certificates/thumbs/logos-books-wisdom/03-잠언-보라.webp'},
  'book_24':{full:'/certificates/logos-books-wisdom/04-코헬렛-노랑.webp',thumb:'/certificates/thumbs/logos-books-wisdom/04-코헬렛-노랑.webp'},
  'book_25':{full:'/certificates/logos-books-wisdom/05-아가-보라.webp',thumb:'/certificates/thumbs/logos-books-wisdom/05-아가-보라.webp'},
  'book_26':{full:'/certificates/logos-books-wisdom/06-지혜서-노랑.webp',thumb:'/certificates/thumbs/logos-books-wisdom/06-지혜서-노랑.webp'},
  'book_27':{full:'/certificates/logos-books-wisdom/07-집회서-노랑.webp',thumb:'/certificates/thumbs/logos-books-wisdom/07-집회서-노랑.webp'},
  'book_28':{full:'/certificates/logos-books-prophets/01-이사야서-파랑.webp',thumb:'/certificates/thumbs/logos-books-prophets/01-이사야서-파랑.webp'},
  'book_29':{full:'/certificates/logos-books-prophets/02-예레미야서-파랑.webp',thumb:'/certificates/thumbs/logos-books-prophets/02-예레미야서-파랑.webp'},
  'book_30':{full:'/certificates/logos-books-prophets/03-애가-파랑.webp',thumb:'/certificates/thumbs/logos-books-prophets/03-애가-파랑.webp'},
  'book_31':{full:'/certificates/logos-books-prophets/04-바룩서-파랑.webp',thumb:'/certificates/thumbs/logos-books-prophets/04-바룩서-파랑.webp'},
  'book_32':{full:'/certificates/logos-books-prophets/05-에제키엘서-파랑.webp',thumb:'/certificates/thumbs/logos-books-prophets/05-에제키엘서-파랑.webp'},
  'book_33':{full:'/certificates/logos-books-prophets/06-다니엘서-파랑.webp',thumb:'/certificates/thumbs/logos-books-prophets/06-다니엘서-파랑.webp'},
  'book_34':{full:'/certificates/logos-books-prophets/07-호세아서-파랑.webp',thumb:'/certificates/thumbs/logos-books-prophets/07-호세아서-파랑.webp'},
  'book_35':{full:'/certificates/logos-books-prophets/08-요엘서-파랑.webp',thumb:'/certificates/thumbs/logos-books-prophets/08-요엘서-파랑.webp'},
  'book_36':{full:'/certificates/logos-books-prophets/09-아모스서-파랑.webp',thumb:'/certificates/thumbs/logos-books-prophets/09-아모스서-파랑.webp'},
  'book_37':{full:'/certificates/logos-books-prophets/10-오바드야서-파랑.webp',thumb:'/certificates/thumbs/logos-books-prophets/10-오바드야서-파랑.webp'},
  'book_38':{full:'/certificates/logos-books-prophets/11-요나서-파랑.webp',thumb:'/certificates/thumbs/logos-books-prophets/11-요나서-파랑.webp'},
  'book_39':{full:'/certificates/logos-books-prophets/12-미카서-파랑.webp',thumb:'/certificates/thumbs/logos-books-prophets/12-미카서-파랑.webp'},
  'book_40':{full:'/certificates/logos-books-prophets/13-나훔서-파랑.webp',thumb:'/certificates/thumbs/logos-books-prophets/13-나훔서-파랑.webp'},
  'book_41':{full:'/certificates/logos-books-prophets/14-하바쿡서-파랑.webp',thumb:'/certificates/thumbs/logos-books-prophets/14-하바쿡서-파랑.webp'},
  'book_42':{full:'/certificates/logos-books-prophets/15-스바니야서-파랑.webp',thumb:'/certificates/thumbs/logos-books-prophets/15-스바니야서-파랑.webp'},
  'book_43':{full:'/certificates/logos-books-prophets/16-하까이서-노랑.webp',thumb:'/certificates/thumbs/logos-books-prophets/16-하까이서-노랑.webp'},
  'book_44':{full:'/certificates/logos-books-prophets/17-즈카르야서-노랑.webp',thumb:'/certificates/thumbs/logos-books-prophets/17-즈카르야서-노랑.webp'},
  'book_45':{full:'/certificates/logos-books-prophets/18-말라키서-노랑.webp',thumb:'/certificates/thumbs/logos-books-prophets/18-말라키서-노랑.webp'},
  'book_46':{full:'/certificates/logos-books-gospels/01-마태오-복음서-머스터드골드.webp',thumb:'/certificates/thumbs/logos-books-gospels/01-마태오-복음서-머스터드골드.webp'},
  'book_47':{full:'/certificates/logos-books-gospels/02-마르코-복음서-머스터드골드.webp',thumb:'/certificates/thumbs/logos-books-gospels/02-마르코-복음서-머스터드골드.webp'},
  'book_48':{full:'/certificates/logos-books-gospels/03-루카-복음서-머스터드골드.webp',thumb:'/certificates/thumbs/logos-books-gospels/03-루카-복음서-머스터드골드.webp'},
  'book_49':{full:'/certificates/logos-books-gospels/04-요한-복음서-머스터드골드.webp',thumb:'/certificates/thumbs/logos-books-gospels/04-요한-복음서-머스터드골드.webp'},
  'book_50':{full:'/certificates/logos-books-acts/01-사도행전-은백.webp',thumb:'/certificates/thumbs/logos-books-acts/01-사도행전-은백.webp'},
  'book_51':{full:'/certificates/logos-books-letters/01-로마서-은백.webp',thumb:'/certificates/thumbs/logos-books-letters/01-로마서-은백.webp'},
  'book_52':{full:'/certificates/logos-books-letters/02-코린토-1서-은백.webp',thumb:'/certificates/thumbs/logos-books-letters/02-코린토-1서-은백.webp'},
  'book_53':{full:'/certificates/logos-books-letters/03-코린토-2서-은백.webp',thumb:'/certificates/thumbs/logos-books-letters/03-코린토-2서-은백.webp'},
  'book_54':{full:'/certificates/logos-books-letters/04-갈라티아서-은백.webp',thumb:'/certificates/thumbs/logos-books-letters/04-갈라티아서-은백.webp'},
  'book_55':{full:'/certificates/logos-books-letters/05-에페소서-은백.webp',thumb:'/certificates/thumbs/logos-books-letters/05-에페소서-은백.webp'},
  'book_56':{full:'/certificates/logos-books-letters/06-필리피서-은백.webp',thumb:'/certificates/thumbs/logos-books-letters/06-필리피서-은백.webp'},
  'book_57':{full:'/certificates/logos-books-letters/07-콜로새서-은백.webp',thumb:'/certificates/thumbs/logos-books-letters/07-콜로새서-은백.webp'},
  'book_58':{full:'/certificates/logos-books-letters/08-테살로니카-1서-은백.webp',thumb:'/certificates/thumbs/logos-books-letters/08-테살로니카-1서-은백.webp'},
  'book_59':{full:'/certificates/logos-books-letters/09-테살로니카-2서-은백.webp',thumb:'/certificates/thumbs/logos-books-letters/09-테살로니카-2서-은백.webp'},
  'book_60':{full:'/certificates/logos-books-letters/10-티모테오-1서-은백.webp',thumb:'/certificates/thumbs/logos-books-letters/10-티모테오-1서-은백.webp'},
  'book_61':{full:'/certificates/logos-books-letters/11-티모테오-2서-은백.webp',thumb:'/certificates/thumbs/logos-books-letters/11-티모테오-2서-은백.webp'},
  'book_62':{full:'/certificates/logos-books-letters/12-티토서-은백.webp',thumb:'/certificates/thumbs/logos-books-letters/12-티토서-은백.webp'},
  'book_63':{full:'/certificates/logos-books-letters/13-필레몬서-은백.webp',thumb:'/certificates/thumbs/logos-books-letters/13-필레몬서-은백.webp'},
  'book_64':{full:'/certificates/logos-books-letters/14-히브리서-은백.webp',thumb:'/certificates/thumbs/logos-books-letters/14-히브리서-은백.webp'},
  'book_65':{full:'/certificates/logos-books-letters/15-야고보서-은백.webp',thumb:'/certificates/thumbs/logos-books-letters/15-야고보서-은백.webp'},
  'book_66':{full:'/certificates/logos-books-letters/16-베드로-1서-은백.webp',thumb:'/certificates/thumbs/logos-books-letters/16-베드로-1서-은백.webp'},
  'book_67':{full:'/certificates/logos-books-letters/17-베드로-2서-은백.webp',thumb:'/certificates/thumbs/logos-books-letters/17-베드로-2서-은백.webp'},
  'book_68':{full:'/certificates/logos-books-letters/18-요한-1서-은백.webp',thumb:'/certificates/thumbs/logos-books-letters/18-요한-1서-은백.webp'},
  'book_69':{full:'/certificates/logos-books-letters/19-요한-2서-은백.webp',thumb:'/certificates/thumbs/logos-books-letters/19-요한-2서-은백.webp'},
  'book_70':{full:'/certificates/logos-books-letters/20-요한-3서-은백.webp',thumb:'/certificates/thumbs/logos-books-letters/20-요한-3서-은백.webp'},
  'book_71':{full:'/certificates/logos-books-letters/21-유다서-은백.webp',thumb:'/certificates/thumbs/logos-books-letters/21-유다서-은백.webp'},
  'book_72':{full:'/certificates/logos-books-revelation/01-요한-묵시록-은백.webp',thumb:'/certificates/thumbs/logos-books-revelation/01-요한-묵시록-은백.webp'},
  'acts':{full:'/certificates/logos-range-certificates-era/06-사도행전-은백.webp',thumb:'/certificates/thumbs/logos-range-certificates-era/06-사도행전-은백.webp'},
  'all':{full:'/certificates/logos-final-certificates/01-성경-완독-인증.webp',thumb:'/certificates/thumbs/logos-final-certificates/01-성경-완독-인증.webp'},
  'chrono':{full:'/certificates/logos-range-certificates-era/11-연대기-보라.webp',thumb:'/certificates/thumbs/logos-range-certificates-era/11-연대기-보라.webp'},
  'epistles':{full:'/certificates/logos-range-certificates-era/07-서간-은백.webp',thumb:'/certificates/thumbs/logos-range-certificates-era/07-서간-은백.webp'},
  'gospels':{full:'/certificates/logos-range-certificates-era/05-복음서-머스터드골드.webp',thumb:'/certificates/thumbs/logos-range-certificates-era/05-복음서-머스터드골드.webp'},
  'history':{full:'/certificates/logos-range-certificates-era/02-역사서-초록.webp',thumb:'/certificates/thumbs/logos-range-certificates-era/02-역사서-초록.webp'},
  'nt':{full:'/certificates/logos-range-certificates-era/10-신약성경-머스터드골드.webp',thumb:'/certificates/thumbs/logos-range-certificates-era/10-신약성경-머스터드골드.webp'},
  'ot':{full:'/certificates/logos-range-certificates-era/09-구약성경-청록.webp',thumb:'/certificates/thumbs/logos-range-certificates-era/09-구약성경-청록.webp'},
  'pentateuch':{full:'/certificates/logos-range-certificates-era/01-모세오경-빨강.webp',thumb:'/certificates/thumbs/logos-range-certificates-era/01-모세오경-빨강.webp'},
  'plans':{full:'/certificates/logos-final-certificates/02-말씀의-길-완료-인증.webp',thumb:'/certificates/thumbs/logos-final-certificates/02-말씀의-길-완료-인증.webp'},
  'prophets':{full:'/certificates/logos-range-certificates-era/04-예언서-파랑.webp',thumb:'/certificates/thumbs/logos-range-certificates-era/04-예언서-파랑.webp'},
  'revelation':{full:'/certificates/logos-range-certificates-era/08-요한-묵시록-은백.webp',thumb:'/certificates/thumbs/logos-range-certificates-era/08-요한-묵시록-은백.webp'},
  'wisdom':{full:'/certificates/logos-range-certificates-era/03-시서와-지혜서-보라.webp',thumb:'/certificates/thumbs/logos-range-certificates-era/03-시서와-지혜서-보라.webp'},
};

/** 증표 정의 → 정적 인증서 이미지 (없으면 null) */
function certificateImageForDef(def){
  if(!def) return null;
  if(def.bookIndex!=null) return CERTIFICATE_IMAGE_MAP['book_'+def.bookIndex]||null;
  if(def.books==='all') return CERTIFICATE_IMAGE_MAP['all']||null;
  if(def.planComplete) return CERTIFICATE_IMAGE_MAP['plans']||null;
  return CERTIFICATE_IMAGE_MAP[def.id]||null;
}
try{
  window.certificateImageForDef = certificateImageForDef;
  window.CERTIFICATE_IMAGE_MAP = CERTIFICATE_IMAGE_MAP;
}catch(e){}
