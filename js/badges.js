/* badges.js — 순례의 증표 */
'use strict';
function badgeSafe(s){return String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function safe(s){ return (typeof window!=='undefined'&&typeof window.safe==='function')?window.safe(s):badgeSafe(s); }
/* ===== 말씀의 길 인증 배지 ===== */

const BADGE_SVG={
  all:'<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 28h24v16H20z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M24 28v-4c0-4 16-4 16 0v4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M32 22v6M29 18h6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  ot:'<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" stroke-width="2"/><path d="M14 42c8-14 28-14 36 0" fill="none" stroke="currentColor" stroke-width="2"/><path d="M32 18v8M28 22h8" stroke="currentColor" stroke-width="2"/><circle cx="40" cy="20" r="2" fill="currentColor"/></svg>',
  nt:'<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" stroke-width="2"/><path d="M32 20c6 0 10 5 10 10-2 8-10 14-10 14s-8-6-10-14c0-5 4-10 10-10z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M26 30h12" stroke="currentColor" stroke-width="1.5"/></svg>',
  chrono:'<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="32" cy="32" r="14" fill="none" stroke="currentColor" stroke-width="2"/><path d="M32 24v8l6 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  pentateuch:'<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" stroke-width="2"/><rect x="18" y="22" width="12" height="22" rx="1" fill="none" stroke="currentColor" stroke-width="2"/><rect x="34" y="22" width="12" height="22" rx="1" fill="none" stroke="currentColor" stroke-width="2"/><path d="M22 30h4M22 36h4M38 30h4M38 36h4" stroke="currentColor" stroke-width="1.5"/></svg>',
  history:'<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 40h32M20 40V28l12-8 12 8v12" fill="none" stroke="currentColor" stroke-width="2"/><path d="M28 40v-8h8v8" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  wisdom:'<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" stroke-width="2"/><path d="M22 36c0-8 6-14 10-14s10 6 10 14c-4 0-7 2-10 2s-6-2-10-2z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M32 22v4M26 40h12" stroke="currentColor" stroke-width="2"/></svg>',
  prophets:'<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" stroke-width="2"/><path d="M32 42c0-6 4-8 4-14a4 4 0 10-8 0c0 6 4 8 4 14z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M28 42h8" stroke="currentColor" stroke-width="2"/></svg>',
  gospels:'<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" stroke-width="2"/><path d="M32 16v32M20 28h24" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>',
  acts:'<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" stroke-width="2"/><path d="M32 18c8 6 12 12 12 20a12 12 0 11-24 0c0-8 4-14 12-20z" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  epistles:'<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" stroke-width="2"/><rect x="16" y="24" width="32" height="20" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 28l16 10 16-10" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  revelation:'<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" stroke-width="2"/><path d="M32 18l2.5 7.5H42l-6 5 2.5 8L32 33l-6.5 5.5 2.5-8-6-5h7.5z" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  plans:'<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 40l8-16 8 10 6-14 6 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="32" cy="22" r="3" fill="currentColor"/></svg>',
  book:'<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20h10c4 0 6 2 6 6v18c-2-2-4-3-6-3H20V20zm24 0H34c-4 0-6 2-6 6v18c2-2 4-3 6-3h10V20z" fill="none" stroke="currentColor" stroke-width="2"/></svg>'
};
function badgeIconHtml(def, unlocked){
  const key = def.bookIndex!=null ? 'book' : def.id;
  const svg = BADGE_SVG[key] || BADGE_SVG.book;
  const cls = unlocked ? 'badge-svg on' : 'badge-svg';
  return '<span class="'+cls+'" data-color="'+(def.accent&&unlocked?def.accent:'')+'">'+svg+'</span>';
}

const BADGE_DEFS=[
  {id:'all', name:'전체 통독', icon:'✝', accent:'#8B1E3F',
    sentence:'당신의 말씀은 제 발에 등불, 제 길에 빛입니다', ref:'시편 119,105', books:'all'},
  {id:'ot', name:'구약', icon:'🕯', accent:'#4A5D23',
    sentence:'나는 너를 큰 민족이 되게 하고, 너에게 복을 내리며, 네 이름을 위대하게 하겠다', ref:'창세기 12,2', range:[0,45]},
  {id:'nt', name:'신약', icon:'🕊', accent:'#1E4D7B',
    sentence:'말씀이 사람이 되시어 우리 가운데 사셨다', ref:'요한 1,14', range:[46,72]},
  {id:'chrono', name:'연대기', icon:'🕰', accent:'#C9A227',
    sentence:'과거에 하느님께서는 여러 번 여러 가지 모양으로 조상들에게 말씀하셨지만', ref:'히브리 1,1', chrono:true},
  {id:'pentateuch', name:'오경', icon:'📜', accent:'#6B4F2A',
    sentence:'이스라엘아, 들어라! 주 우리 하느님은 한 분이신 주님이시다', ref:'신명 6,4', range:[0,4]},
  {id:'history', name:'역사서', icon:'🏛', accent:'#5C4B3A',
    sentence:'나와 내 집안은 주님을 섬길 것이다', ref:'여호 24,15', range:[5,20]},
  {id:'wisdom', name:'시서·지혜서', icon:'🎶', accent:'#7A5C1E',
    sentence:'주님은 나의 목자, 나는 아쉬울 것 없어라', ref:'시편 23,1', range:[21,27]},
  {id:'prophets', name:'예언서', icon:'🔥', accent:'#B33A1A',
    sentence:'공정을 실천하고 신의를 사랑하며 겸손하게 네 하느님과 함께 걷는 것이 아니냐?', ref:'미카 6,8', range:[28,45]},
  {id:'gospels', name:'복음서', icon:'✝', accent:'#172b43',
    sentence:'나를 따라오너라. 내가 너희를 사람 낚는 어부로 만들겠다', ref:'마태 4,19', range:[46,49]},
  {id:'acts', name:'사도행전', icon:'🔥', accent:'#2E5A88',
    sentence:'성령께서 너희에게 내리시면 너희는 힘을 받아, 예루살렘과 온 유다와 사마리아, 그리고 땅 끝에 이르기까지 나의 증인이 될 것이다', ref:'사도 1,8', range:[50,50]},
  {id:'epistles', name:'서간', icon:'✉', accent:'#3D4F6F',
    sentence:'사랑은 기다리며 사랑을 베풀고, 시기하지 않으며 자랑하지 않습니다', ref:'1코린 13,4', range:[51,71]},
  {id:'revelation', name:'묵시록', icon:'⭐', accent:'#5B2C6F',
    sentence:'보라, 내가 모든 것을 새롭게 만든다', ref:'묵시 21,5', range:[72,72]},
  {id:'plans', name:'말씀의 길 완료', icon:'🏔', accent:'#8B6914',
    sentence:'주님께서 나에게 하신 말씀은 기쁨이 되고 내 마음 즐거움이 되었습니다', ref:'예레 15,16', planComplete:true}
];


const BOOK_CENTRAL_VERSES={
  '창세기': {sentence:'한처음에 하느님께서 하늘과 땅을 창조하셨다', ref:'창세 1,1'},
  '탈출기': {sentence:'나는 있는 나다', ref:'탈출 3,14'},
  '레위기': {sentence:'나 주 너희 하느님이 거룩하니 너희도 거룩한 사람이 되어야 한다', ref:'레위 19,2'},
  '민수기': {sentence:'주님께서 그대에게 복을 내리시고 그대를 지켜 주시리라', ref:'민수 6,24'},
  '신명기': {sentence:'이스라엘아, 들어라! 주 우리 하느님은 한 분이신 주님이시다', ref:'신명 6,4'},
  '여호수아기': {sentence:'나와 내 집안은 주님을 섬길 것이다', ref:'여호 24,15'},
  '판관기': {sentence:'그 시절에는 이스라엘에 임금이 없었다. 그래서 저마다 제 눈에 옳게 보이는 대로 하였다', ref:'판관 21,25'},
  '룻기': {sentence:'어머니께서 가시는 곳으로 저도 가고, 어머니께서 머무르시는 곳에 저도 머무르겠습니다', ref:'룻 1,16'},
  '사무엘기 상권': {sentence:'주님, 말씀하십시오. 당신 종이 듣고 있습니다', ref:'1사무 3,10'},
  '사무엘기 하권': {sentence:'네 집안과 네 나라가 내 앞에서 영원히 튼튼하게 서 있고, 네 왕좌가 영원히 튼튼하게 자리 잡을 것이다', ref:'2사무 7,16'},
  '열왕기 상권': {sentence:'주님께서 하느님이시라면 그분을 따르고, 바알이 하느님이라면 그를 따르십시오', ref:'1열왕 18,21'},
  '열왕기 하권': {sentence:'주님께서는 당신의 종 모든 예언자들을 통하여 이르시며 이스라엘과 유다를 경고하셨다', ref:'2열왕 17,13'},
  '역대기 상권': {sentence:'주님께 감사하여라, 그분은 좋으신 분, 주님의 자애는 영원하시다', ref:'1역대 16,34'},
  '역대기 하권': {sentence:'내 이름으로 불리는 내 백성이 스스로 낮추어 기도하며 나를 찾고 악한 길에서 돌아서면, 내가 하늘에서 듣고 그들의 죄를 용서하며 그들의 땅을 회복시켜 주겠다', ref:'2역대 7,14'},
  '에즈라기': {sentence:'주 이스라엘의 하느님, 당신께서는 의로우십니다', ref:'에즈 9,15'},
  '느헤미야기': {sentence:'주님 안에서 기뻐하는 것이 여러분의 힘입니다', ref:'느헤 8,10'},
  '토빗기': {sentence:'네가 싫어하는 일을 아무에게도 하지 마라', ref:'토빗 4,15'},
  '유딧기': {sentence:'당신께서는 약한 이들의 하느님이시며 보잘것없는 이들의 협조자이십니다', ref:'유딧 9,11'},
  '에스테르기': {sentence:'내가 죽어야 한다면 죽겠습니다', ref:'에스 4,16'},
  '마카베오기 상권': {sentence:'하늘에 계신 분께서는 많은 수로 구원하시든 적은 수로 구원하시든 아무런 차이가 없으십니다', ref:'1마카 3,18'},
  '마카베오기 하권': {sentence:'하늘에 계신 분께서 너희에게 자비를 베푸시어 너희를 다시 당신의 거룩한 곳으로 모아들이실 것이다', ref:'2마카 2,18'},
  '욥기': {sentence:'주님께서 주셨다가 주님께서 가져가시니 주님의 이름은 찬미받으소서', ref:'욥 1,21'},
  '시편': {sentence:'주님은 나의 목자, 나는 아쉬울 것 없어라', ref:'시편 23,1'},
  '잠언': {sentence:'주님을 경외함은 지식의 근본이다', ref:'잠언 1,7'},
  '코헬렛': {sentence:'허무로다, 허무! 코헬렛이 말한다. 허무로다, 허무! 모든 것이 허무로다!', ref:'코헬 1,2'},
  '아가': {sentence:'사랑은 죽음처럼 강하고 열정은 저승처럼 거세다', ref:'아가 8,6'},
  '지혜서': {sentence:'의인들의 영혼은 하느님의 손안에 있어 어떠한 고통도 겪지 않는다', ref:'지혜 3,1'},
  '집회서': {sentence:'모든 지혜는 주님에게서 오며 영원히 그분과 함께 있다', ref:'집회 1,1'},
  '이사야서': {sentence:'보아라, 젊은 여인이 잉태하여 아들을 낳고 그 이름을 임마누엘이라 할 것이다', ref:'이사 7,14'},
  '예레미야서': {sentence:'내가 너를 모태에서 빚기 전에 이미 알았고, 네가 태중에서 나오기 전에 내가 너를 성별하였다', ref:'예레 1,5'},
  '애가': {sentence:'주님의 자애는 다함이 없고 그분의 자비는 끝이 없기 때문이다', ref:'애가 3,22'},
  '바룩서': {sentence:'이스라엘아, 우리는 행복하다. 하느님 마음에 드는 것을 우리가 알기 때문이다', ref:'바룩 4,4'},
  '에제키엘서': {sentence:'나는 너희에게 새 마음을 주고 너희 안에 새 영을 넣어 주겠다', ref:'에제 36,26'},
  '다니엘서': {sentence:'지혜로운 이들은 창공의 빛처럼 빛나고, 많은 이를 의로움으로 이끈 이들은 별처럼 영원무궁토록 빛나리라', ref:'다니 12,3'},
  '호세아서': {sentence:'내가 바라는 것은 희생 제물이 아니라 신의요, 번제물이 아니라 하느님을 아는 지식이다', ref:'호세 6,6'},
  '요엘서': {sentence:'옷이 아니라 너희 마음을 찢어라', ref:'요엘 2,13'},
  '아모스서': {sentence:'공정이 물처럼 흐르게 하고 정의가 강물처럼 흐르게 하여라', ref:'아모 5,24'},
  '오바드야서': {sentence:'주님의 날이 모든 민족들에게 가까이 다가왔다', ref:'오바 1,15'},
  '요나서': {sentence:'구원은 주님의 것입니다', ref:'요나 2,10'},
  '미카서': {sentence:'주님께서 너에게 요구하시는 것이 무엇이냐? 공정을 실천하고 신의를 사랑하며 겸손하게 네 하느님과 함께 걷는 것이 아니냐?', ref:'미카 6,8'},
  '나훔서': {sentence:'주님께서는 좋으신 분, 환난의 날에 피난처가 되시며 당신께 피신하는 이들을 보살피신다', ref:'나훔 1,7'},
  '하바쿡서': {sentence:'의인은 성실함으로 살 것이다', ref:'하바 2,4'},
  '스바니야서': {sentence:'주 너의 하느님, 그분은 네 한가운데에 계신 승리의 용사이시다', ref:'스바 3,17'},
  '하까이서': {sentence:'이 집의 나중 영광이 이전 영광보다 클 것이다', ref:'하까 2,9'},
  '즈카르야서': {sentence:'무력으로도 아니고 힘으로도 아니며 오직 나의 영으로만 될 것이다', ref:'즈카 4,6'},
  '말라키서': {sentence:'해 뜨는 곳에서 해 지는 곳까지 내 이름이 민족들 사이에 크다', ref:'말라 1,11'},
  '마태오 복음서': {sentence:'보라, 내가 세상 끝 날까지 언제나 너희와 함께 있겠다', ref:'마태 28,20'},
  '마르코 복음서': {sentence:'때가 차서 하느님의 나라가 가까이 왔다. 회개하고 복음을 믿어라', ref:'마르 1,15'},
  '루카 복음서': {sentence:'사람의 아들은 잃은 이들을 찾아 구원하러 왔다', ref:'루카 19,10'},
  '요한 복음서': {sentence:'한처음에 말씀이 계셨다. 말씀은 하느님과 함께 계셨는데 말씀은 하느님이셨다', ref:'요한 1,1'},
  '사도행전': {sentence:'성령께서 너희에게 내리시면 너희는 힘을 받아, 예루살렘과 온 유다와 사마리아, 그리고 땅 끝에 이르기까지 나의 증인이 될 것이다', ref:'사도 1,8'},
  '로마 신자들에게 보낸 서간': {sentence:'의인은 믿음으로 살 것이다', ref:'로마 1,17'},
  '코린토 신자들에게 보낸 첫째 서간': {sentence:'그러므로 믿음과 희망과 사랑 이 세 가지는 계속됩니다. 그 가운데에서 으뜸은 사랑입니다', ref:'1코린 13,13'},
  '코린토 신자들에게 보낸 둘째 서간': {sentence:'나는 약할 때에 강합니다', ref:'2코린 12,10'},
  '갈라티아 신자들에게 보낸 서간': {sentence:'이제는 내가 사는 것이 아니라 그리스도께서 내 안에 사시는 것입니다', ref:'갈라 2,20'},
  '에페소 신자들에게 보낸 서간': {sentence:'주님도 한 분이시고 믿음도 하나이며 세례도 하나이고, 만물의 아버지이신 하느님도 한 분이십니다', ref:'에페 4,5-6'},
  '필리피 신자들에게 보낸 서간': {sentence:'나에게 힘을 주시는 분 안에서 나는 모든 것을 할 수 있습니다', ref:'필리 4,13'},
  '콜로새 신자들에게 보낸 서간': {sentence:'그분은 보이지 않는 하느님의 모상이시며 모든 피조물의 맏이이십니다', ref:'콜로 1,15'},
  '테살로니카 신자들에게 보낸 첫째 서간': {sentence:'언제나 기뻐하십시오. 끊임없이 기도하십시오. 모든 일에 감사하십시오', ref:'1테살 5,16-18'},
  '테살로니카 신자들에게 보낸 둘째 서간': {sentence:'일하기 싫어하는 자는 먹지도 마라', ref:'2테살 3,10'},
  '티모테오에게 보낸 첫째 서간': {sentence:'돈을 사랑하는 것이 모든 악의 뿌리입니다', ref:'1티모 6,10'},
  '티모테오에게 보낸 둘째 서간': {sentence:'나는 훌륭히 싸웠고 달릴 길을 다 달렸으며 믿음을 지켰습니다', ref:'2티모 4,7'},
  '티토에게 보낸 서간': {sentence:'우리 구원자 하느님의 호의와 인간 사랑이 나타나자, 그분께서는 우리를 구원해 주셨습니다', ref:'티토 3,4-5'},
  '필레몬에게 보낸 서간': {sentence:'그를 이제는 종이 아니라 종 이상으로, 곧 사랑하는 형제로 돌려보냅니다', ref:'필레 1,16'},
  '히브리인들에게 보낸 서간': {sentence:'믿음은 우리가 바라는 것들의 보증이며 보이지 않는 실체들의 확증입니다', ref:'히브 11,1'},
  '야고보 서간': {sentence:'실천이 없는 믿음은 죽은 것입니다', ref:'야고 2,17'},
  '베드로의 첫째 서간': {sentence:'여러분은 선택된 겨레이고 임금의 사제단이며 거룩한 민족이고 그분의 소유가 된 백성입니다', ref:'1베드 2,9'},
  '베드로의 둘째 서간': {sentence:'주님께는 하루가 천 년 같고 천 년이 하루 같습니다', ref:'2베드 3,8'},
  '요한의 첫째 서간': {sentence:'하느님은 사랑이십니다', ref:'1요한 4,8'},
  '요한의 둘째 서간': {sentence:'우리는 서로 사랑해야 합니다', ref:'2요한 1,5'},
  '요한의 셋째 서간': {sentence:'진리 안에서 살아간다는 소식을 듣는 것보다 나에게 더 큰 기쁨은 없습니다', ref:'3요한 1,4'},
  '유다 서간': {sentence:'성도들에게 단 한 번 전해진 믿음을 위하여 싸우십시오', ref:'유다 1,3'},
  '요한 묵시록': {sentence:'나는 알파이며 오메가이고 처음이며 마지막이며 시작이며 마침이다', ref:'묵시 22,13'}
};

const BOOK_BADGE_DEFS=(function(){
  const icons=['📖','📜','🕯','✝','🕊','⭐','🔥','✉','🏛','🎶'];
  return books.map((b,i)=>{
    const v=BOOK_CENTRAL_VERSES[b[0]]||{sentence:b[0]+'의 말씀을 마음에 새겼다', ref:b[0]};
    return {
      id:'book_'+i,
      name:b[0],
      icon:icons[i%icons.length],
      accent: i<46 ? '#4A5D23' : '#1E4D7B',
      sentence:v.sentence,
      ref:v.ref,
      bookIndex:i,
      group:'book'
    };
  });
})();

function allBadgeDefs(){ return BADGE_DEFS.concat(BOOK_BADGE_DEFS); }
/* 두 보관함(증표함·인증서함)이 공유하는 8개 성경 분류 탭.
 * 전체는 모든 증표·인증서를, 각 시대 탭은 그 시대의 범위 증표(인증서)와 권별 증표(인증서)를 보여준다.
 * 구약·신약·연대기·전체 통독·말씀의 길 완료는 한 시대에 속하지 않아 전체 탭에서만 보인다. */
const CERT_ERAS=[
  {id:'all', label:'전체', range:null, rangeDef:null},
  {id:'pentateuch', label:'모세오경', range:[0,4], rangeDef:'pentateuch'},
  {id:'history', label:'역사서', range:[5,20], rangeDef:'history'},
  {id:'wisdom', label:'지혜서', range:[21,27], rangeDef:'wisdom'},
  {id:'prophets', label:'예언서', range:[28,45], rangeDef:'prophets'},
  {id:'gospels', label:'복음서', range:[46,49], rangeDef:'gospels'},
  {id:'acts', label:'사도행전', range:[50,50], rangeDef:'acts'},
  {id:'epistles', label:'서간', range:[51,71], rangeDef:'epistles'},
  {id:'revelation', label:'묵시록', range:[72,72], rangeDef:'revelation'},
];
/** 증표 def가 속한 시대 id. 한 시대에 속하지 않으면 null(전체 탭 전용). */
function defEraId(def){
  if(!def) return null;
  if(typeof def.bookIndex==='number'){
    const bi=def.bookIndex;
    for(const e of CERT_ERAS){
      if(e.range && bi>=e.range[0] && bi<=e.range[1]) return e.id;
    }
    return null;
  }
  if(CERT_ERAS.some(e=>e.id===def.id)) return def.id;
  return null;
}
function badgesForTab(tab){
  if(tab==='book') return BOOK_BADGE_DEFS;
  return BADGE_DEFS;
}
/** 시대 탭에 속한 증표 def 목록. 범위 증표가 먼저, 권별 증표가 그 다음이다. */
function badgesForEra(era){
  const all=allBadgeDefs();
  const inEra=all.filter(d=>era==='all'||defEraId(d)===era);
  const range=inEra.filter(d=>d.bookIndex==null);
  const books=inEra.filter(d=>d.bookIndex!=null).sort((a,b)=>a.bookIndex-b.bookIndex);
  return range.concat(books);
}
let badgeTab='range';
let badgeEra='all';
let certEra='all';
let badgeAwards={};
let badgeCompleteSnap={};
let certificateRecords={};
let recognitionTab='badges';
let currentBadgeShare=null;
let badgesStateReady=false;
function ensureBadgeState(){
  if(badgesStateReady) return;
  try{ badgeTab=store.badgeTab||'range'; }catch(e){ badgeTab='range'; }
  try{ recognitionTab=normalizeRecognitionTab(store.recognitionTab||'badges'); }catch(e){ recognitionTab='badges'; }
  try{ badgeEra=(store.badgeEra&&CERT_ERAS.some(e=>e.id===store.badgeEra))?store.badgeEra:'all'; }catch(e){ badgeEra='all'; }
  try{ certEra=(store.certEra&&CERT_ERAS.some(e=>e.id===store.certEra))?store.certEra:'all'; }catch(e){ certEra='all'; }
  try{ badgeAwards=jget('badgeAwards_v1',{},isPlainObj); }catch(e){ badgeAwards={}; }
  try{ badgeCompleteSnap=jget('badgeCompleteSnap_v1',{},isPlainObj); }catch(e){ badgeCompleteSnap={}; }
  try{ certificateRecords=jget('pathCertificates_v1',{},isPlainObj); }catch(e){ certificateRecords={}; }
  let certificateCategoriesMigrated=false;
  Object.values(certificateRecords).forEach(r=>{ if(r&&r.defId){ const expected=certificateRecordCategory(r); if(r.category!==expected){ r.category=expected; certificateCategoriesMigrated=true; } } });
  // 인증서는 사용자가 「인증서 발급」을 누를 때만 생성한다.
  // 예전에 자동 이관된 pathCertificates_v1 기록은 그대로 유지한다.
  badgesStateReady=true;
  if(certificateCategoriesMigrated) saveBadgeState();
}


function isChapterDoneForBadge(bi,ch){
  return !!chapterRead[bi+':'+ch];
}
function booksFullyRead(from,to){
  for(let bi=from;bi<=to;bi++){
    const total=books[bi][2];
    for(let c=1;c<=total;c++) if(!isChapterDoneForBadge(bi,c)) return false;
  }
  return true;
}
function chronoFullyRead(){
  if(typeof chronoRanges==='undefined'||!chronoRanges||!chronoRanges.length) return false;
  for(const r of chronoRanges){
    const bi=r[0], from=r[1], to=r[2];
    for(let c=from;c<=to;c++) if(!isChapterDoneForBadge(bi,c)) return false;
  }
  return true;
}
function isBadgeComplete(def){
  if(def.planComplete){
    if(typeof savedPlans==='undefined'||!savedPlans||!savedPlans.length) return !!(badgeAwards.plans&&badgeAwards.plans.count);
    try{
      return savedPlans.some(p=>{
        if(typeof planProgress!=='function') return false;
        const pr=planProgress(p);
        return pr&&pr.total>0&&pr.done>=pr.total;
      }) || !!(badgeAwards.plans&&badgeAwards.plans.count);
    }catch(e){ return !!(badgeAwards.plans&&badgeAwards.plans.count); }
  }
  if(def.books==='all') return booksFullyRead(0,books.length-1);
  if(def.chrono) return chronoFullyRead();
  if(typeof def.bookIndex==='number') return booksFullyRead(def.bookIndex, def.bookIndex);
  if(def.range) return booksFullyRead(def.range[0],def.range[1]);
  return false;
}
function badgeProgress(def){
  if(def.planComplete){
    let done=0, total=0;
    try{
      if(typeof savedPlans!=='undefined'&&savedPlans&&savedPlans.length&&typeof planProgress==='function'){
        total=savedPlans.length;
        for(const p of savedPlans){
          const pr=planProgress(p);
          if(pr&&pr.total>0&&pr.done>=pr.total) done++;
        }
      }
    }catch(e){}
    const awardCount=(badgeAwards.plans&&badgeAwards.plans.count)||0;
    // 표시: 현재 완료 계획 수 / 보유 계획 수, 누적 수여는 awardCount
    if(!total){ return {done:awardCount, total:Math.max(1,awardCount), pct:awardCount?100:0}; }
    return {done:done, total:total, pct:Math.round(100*done/total)};
  }
  if(def.books==='all'){
    let d=0,t=0;
    for(let bi=0;bi<books.length;bi++){ const n=books[bi][2]; t+=n; for(let c=1;c<=n;c++) if(isChapterDoneForBadge(bi,c)) d++; }
    return {done:d,total:t,pct:t?Math.round(100*d/t):0};
  }
  if(def.chrono){
    if(typeof chronoRanges==='undefined'||!chronoRanges) return {done:0,total:1,pct:0};
    let d=0,t=0;
    for(const r of chronoRanges){ for(let c=r[1];c<=r[2];c++){ t++; if(isChapterDoneForBadge(r[0],c)) d++; } }
    return {done:d,total:t,pct:t?Math.round(100*d/t):0};
  }
  if(typeof def.bookIndex==='number'){
    const bi=def.bookIndex, n=books[bi][2]; let d=0;
    for(let c=1;c<=n;c++) if(isChapterDoneForBadge(bi,c)) d++;
    return {done:d,total:n,pct:n?Math.round(100*d/n):0};
  }
  if(def.range){
    let d=0,t=0;
    for(let bi=def.range[0];bi<=def.range[1];bi++){ const n=books[bi][2]; t+=n; for(let c=1;c<=n;c++) if(isChapterDoneForBadge(bi,c)) d++; }
    return {done:d,total:t,pct:t?Math.round(100*d/t):0};
  }
  return {done:0,total:1,pct:0};
}
function saveBadgeState(){ ensureBadgeState();
  store.badgeAwards_v1=JSON.stringify(badgeAwards);
  store.badgeCompleteSnap_v1=JSON.stringify(badgeCompleteSnap);
  store.pathCertificates_v1=JSON.stringify(certificateRecords);
}
function pilgrimageLabel(count){
  if(!count||count<1) return '';
  if(count===1) return '첫번째 순례';
  if(count===2) return '두번째 순례';
  if(count===3) return '세번째 순례';
  return count+'번째 순례';
}

/** 인증서 번호용 카테고리 코드: B=권별, R=범위, G=전체, P=계획 */
function certificateCategoryCode(def){
  if(!def) return 'X';
  if(def.books==='all') return 'G';
  if(def.bookIndex!=null) return 'B';
  if(def.planComplete) return 'P';
  return 'R';
}
/** 책/범위 짧은 코드 (인증번호 가독성) */
function certificateScopeCode(def){
  if(!def) return 'XX';
  if(def.books==='all') return 'ALL';
  if(def.planComplete) return 'PLAN';
  if(def.bookIndex!=null && typeof books!=='undefined' && books[def.bookIndex]){
    const code=String(books[def.bookIndex][3]||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,4);
    return code||('B'+String(def.bookIndex).padStart(2,'0'));
  }
  const map={ot:'OT',nt:'NT',chrono:'CHR',pentateuch:'PENT',history:'HIST',wisdom:'WIS',prophets:'PROP',gospels:'GOS',acts:'ACTS',epistles:'EPI',revelation:'REV'};
  if(def.id&&map[def.id]) return map[def.id];
  return String(def.id||'RNG').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,4)||'RNG';
}
function nextCertificateSeq(){
  let n=0;
  try{ n=parseInt(store.certificateSeq_v1||'0',10)||0; }catch(e){ n=0; }
  n+=1;
  try{ store.certificateSeq_v1=String(n); }catch(e){}
  return n;
}
function randomCertToken(len){
  len=len||4;
  try{
    const arr=new Uint8Array(Math.ceil(len/2)+2);
    crypto.getRandomValues(arr);
    return Array.from(arr).map(b=>b.toString(16).toUpperCase().padStart(2,'0')).join('').slice(0,len);
  }catch(e){
    return Math.random().toString(16).slice(2,2+len).toUpperCase().padEnd(len,'0');
  }
}
/** 체크 문자: 번호 본문 문자 합의 모듈로 위조·오타 간단 검증용 */
function certificateCheckChar(body){
  const s=String(body||'');
  let sum=0;
  for(let i=0;i<s.length;i++) sum+=(s.charCodeAt(i)*(i+1))%97;
  const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 혼동 문자 제외
  return alphabet[sum%alphabet.length];
}
/**
 * 고유 인증번호 (2026-12-04 개정 — 간단한 형식)
 * 형식: LOGOS-{YYYY}-{NNNN}
 * 예: LOGOS-2026-0001
 * - YYYY: 발급 연도(로컬)
 * - NNNN: 전역 순번 0 채움 4자리 (certificateSeq_v1, 기기 단조 증가)
 * - 기존 긴 형식(LOG-B-GN-20261203-0007-A3F2-K)은 새로 만들지 않는다.
 *   기존 기록의 번호는 그대로 두고, parseCertificateNo는 두 형식 모두 인정한다.
 * - 기기 내 certificateRecords 키와 충돌 시 재생성
 */
function makeBadgeCertificateNo(defId, issuedAt, def){
  ensureBadgeState();
  const date=new Date(issuedAt||Date.now());
  const year=String(date.getFullYear());
  for(let attempt=0; attempt<24; attempt++){
    const seqNum=nextCertificateSeq();
    const no='LOGOS-'+year+'-'+String(seqNum).padStart(4,'0');
    if(!certificateRecords[no]) return { certificateNo:no, seq:seqNum };
  }
  // 극히 드문 충돌: 타임스탬프 기반 폴백 (새 형식에 접미사만 붙인다)
  const seqNum=nextCertificateSeq();
  const fallback='LOGOS-'+year+'-'+String(seqNum).padStart(4,'0')+'-'+Date.now().toString(36).toUpperCase().slice(-4);
  return { certificateNo:fallback, seq:seqNum };
}
function parseCertificateNo(no){
  const s=String(no||'');
  // 새 형식: LOGOS-{YYYY}-{NNNN} (2026-12-04~). 접미사는 충돌 폴백용이다.
  let m=s.match(/^LOGOS-(\d{4})-(\d{4,})(?:-([A-Z0-9]+))?$/i);
  if(m) return { raw:s, valid:true, format:'new', year:m[1], seq:m[2] };
  // 구 형식: LOG-{CAT}-{SCOPE}-{YYYYMMDD}-{SEQ4}-{RAND4}-{CHK} (기존 기록용)
  m=s.match(/^LOG-([BRGPX])-([A-Z0-9]+)-(\d{8})-(\d{4})-([A-F0-9]{4})-([A-Z0-9])$/i);
  if(!m) return { raw:s, valid:false };
  const body=[m[1],m[2],m[3],m[4],m[5]].join('-').toUpperCase();
  const chk=m[6].toUpperCase();
  return {
    raw:s,
    valid:certificateCheckChar(body)===chk,
    format:'legacy',
    category:m[1].toUpperCase(),
    scope:m[2].toUpperCase(),
    ymd:m[3],
    seq:m[4],
    token:m[5].toUpperCase(),
    check:chk
  };
}
function badgeCertificateKind(def){
  if(def&&def.books==='all') return '전체 성경 특별 인증서';
  if(def&&def.bookIndex!=null) return '권별 완독 인증서';
  if(def&&def.planComplete) return '통독 계획 완주 인증서';
  return '범위 완독 인증서';
}
function certificateVaultCategory(def){ return def&&def.bookIndex!=null?'book':'range'; }
function certificateRecordCategory(record){
  if(!record) return 'range';
  const def=allBadgeDefs().find(d=>d.id===record.defId);
  if(def) return certificateVaultCategory(def);
  return record.category==='book'?'book':'range';
}
function saveCertificateRecord(def, award){
  let no=award.certificateNo;
  let seqNum=null;
  if(!no){
    const issued=makeBadgeCertificateNo(def.id,award.lastAt||Date.now(),def);
    no=issued.certificateNo||issued;
    seqNum=typeof issued==='object'?issued.seq:null;
  }
  certificateRecords[no]={certificateNo:no,defId:def.id,count:award.count||1,seq:seqNum,issuedAt:award.lastAt||new Date().toISOString(),kind:badgeCertificateKind(def),category:certificateVaultCategory(def)};
  saveBadgeState();
}
function awardBadge(def){ ensureBadgeState();
  const prev=badgeAwards[def.id]||{count:0};
  const count=(prev.count||0)+1;
  const now=new Date().toISOString();
  // 완독 시 증표만 자동 발급. 인증서는 사용자가 「인증서 발급」을 누를 때 생성한다.
  badgeAwards[def.id]={count, lastAt:now, firstAt:prev.firstAt||now};
  saveBadgeState();
  showBadgeModal(def,count,{fresh:true, mode:'badge'});
}
function checkBadgeAwards(){
  ensureBadgeState();
  const newly=[];
  // 계획 완료: 계획별로 처음 100%가 될 때 plans 배지 수여 횟수 증가
  try{
    if(typeof savedPlans!=='undefined'&&savedPlans&&typeof planProgress==='function'){
      for(const p of savedPlans){
        const pr=planProgress(p);
        const complete=pr&&pr.total>0&&pr.done>=pr.total;
        const key='planDone_'+p.id;
        const was=!!badgeCompleteSnap[key];
        if(complete&&!was){
          badgeCompleteSnap[key]=true;
          const def=BADGE_DEFS.find(b=>b.id==='plans');
          if(def){ awardBadge(def); try{ badgeAwards.plans.lastPlan={id:p.id,name:p.name||'',start:p.start||''}; }catch(e){} newly.push('plans'); }
        } else if(!complete){
          badgeCompleteSnap[key]=false;
        }
      }
    }
  }catch(e){}
  for(const def of allBadgeDefs()){
    if(def.planComplete) continue; // 위에서 처리
    const complete=isBadgeComplete(def);
    const was=!!badgeCompleteSnap[def.id];
    if(complete && !was){
      awardBadge(def);
      newly.push(def.id);
    }
    badgeCompleteSnap[def.id]=complete;
  }
  if(newly.length) saveBadgeState();
  return newly;
}
function certificateIssueCount(defId){
  return Object.values(certificateRecords).filter(r=>r&&r.defId===defId).length;
}
function badgeReadStats(def){
  const prog=badgeProgress(def);
  let versesDone=0, versesTotal=0;
  try{
    const vt=(typeof verseTotal!=='undefined'&&verseTotal)||{};
    const vr=(typeof verseRead!=='undefined'&&verseRead)||{};
    const addBook=function(bi){
      if(typeof books==='undefined'||!books[bi]) return;
      const n=books[bi][2]||0;
      for(let c=1;c<=n;c++){
        const key=(typeof verseKey==='function')?verseKey(bi,c):(bi+'/'+c);
        const total=Number(vt[key])||0;
        versesTotal+=total;
        const marked=vr[key];
        if(Array.isArray(marked)) versesDone+=marked.length;
        else if(total && typeof isChapterDoneForBadge==='function' && isChapterDoneForBadge(bi,c)) versesDone+=total;
      }
    };
    if(def.books==='all'){ for(let bi=0;bi<books.length;bi++) addBook(bi); }
    else if(typeof def.bookIndex==='number') addBook(def.bookIndex);
    else if(def.range){ for(let bi=def.range[0];bi<=def.range[1];bi++) addBook(bi); }
    else if(def.chrono && typeof chronoRanges!=='undefined' && chronoRanges){
      for(const r of chronoRanges){
        const bi=r[0];
        for(let c=r[1];c<=r[2];c++){
          const key=(typeof verseKey==='function')?verseKey(bi,c):(bi+'/'+c);
          const total=Number(vt[key])||0;
          versesTotal+=total;
          const marked=vr[key];
          if(Array.isArray(marked)) versesDone+=marked.length;
          else if(total && isChapterDoneForBadge(bi,c)) versesDone+=total;
        }
      }
    }
  }catch(e){}
  return {
    chaptersDone:prog.done||0,
    chaptersTotal:prog.total||0,
    versesDone:versesDone,
    versesTotal:versesTotal,
    pct:prog.pct||0
  };
}
function showBadgeModal(def,count,opts){ ensureBadgeState();
  const m=$('badgeModal'); if(!m) return;
  opts=opts||{};
  const mode=opts.mode==='certificate'?'certificate':'badge';
  const award=badgeAwards[def.id]||{};
  currentBadgeShare={def:def, count:count||0, award:Object.assign({},award), fresh:!!opts.fresh, mode:mode, certificateNo:opts.certificateNo||null};
  const badgePanel=$('badgeModalBadgePanel'), certPanel=$('badgeModalCertPanel');
  if(badgePanel) badgePanel.classList.toggle('hidden', mode!=='badge');
  if(certPanel) certPanel.classList.toggle('hidden', mode!=='certificate');
  if(mode==='badge'){
    if($('badgeModalIcon')){ const el=$('badgeModalIcon'); el.innerHTML=badgeIconHtml(def,true); el.style.color=def.accent||''; }
    if($('badgeModalTitle')) $('badgeModalTitle').textContent=def.name;
    if($('badgeModalSentence')) $('badgeModalSentence').innerHTML='「'+safe(def.sentence)+'」'+(def.ref?'<br><span class="small muted not-italic">— '+safe(def.ref)+'</span>':'');
    const prog=badgeProgress(def);
    const pil=pilgrimageLabel(count);
    const parts=[];
    if(opts.fresh) parts.push('증표를 받았습니다');
    if(pil) parts.push(pil);
    parts.push('진행 '+prog.pct+'%');
    const issued=certificateIssueCount(def.id);
    if(issued) parts.push('인증서 '+issued+'회 발급');
    if($('badgeModalMeta')) $('badgeModalMeta').textContent=parts.join(' · ');
    if($('badgeModalBar')) $('badgeModalBar').style.width=Math.min(100,prog.pct)+'%';
    const viewBtn=$('badgeViewCertBtn');
    if(viewBtn){ viewBtn.classList.toggle('hidden',!issued); viewBtn.setAttribute('data-arg',def.id); }
    // 다시 순례하기: 현재 완독의 인증서를 이미 발급받은 권(책)에만 보인다. 범위/전체/계획 증표에는 없다.
    // 발급 대기 상태(완독은 했는데 인증서를 아직 안 받은 경우)에는 다시 순례하면
    // 읽기 기록이 지워져 그 순례의 인증서를 발급할 수 없게 되므로 버튼을 숨긴다.
    const restartBtn=$('badgeRestartBtn');
    if(restartBtn){
      const canRestart=def.bookIndex!=null && isBadgeComplete(def) && !!(award&&award.count>0) && issued>0;
      restartBtn.classList.toggle('hidden',!canRestart);
      restartBtn.setAttribute('data-arg',def.id);
    }
    // 다시 순례 확인 박스 초기화 (모달을 열 때마다 숨긴 상태)
    const restartBox=$('badgeRestartConfirm'); if(restartBox) restartBox.classList.add('hidden');
    const seal=$('badgeModalSeal');
    if(seal){ seal.style.borderColor=def.accent||''; seal.style.boxShadow='0 0 0 6px '+(def.accent||'#C9A227')+'33, 0 8px 28px '+(def.accent||'#C9A227')+'55'; }
    const canIssue=!!(award&&award.count>0);
    const issueBtn=$('badgeIssueCertBtn');
    if(issueBtn){
      issueBtn.disabled=!canIssue;
      const kindLabel=def.bookIndex!=null?'권별 인증서':'범위 인증서';
      // 추가 발급 없음: 이미 발급된 경우 발급 버튼을 숨기고 '인증서 보기'를 쓴다.
      issueBtn.classList.toggle('hidden', !!issued);
      issueBtn.textContent=kindLabel+' 발급';
    }
    if($('badgeIssueHint')){
      // 발급 대기 상태에서는 다시 순례하기를 막고, 이미 다시 순례한 권은 복구를 안내한다.
      const kindWord=def.bookIndex!=null?'권':'범위';
      let hint;
      if(!canIssue) hint='이 증표를 아직 받지 않았습니다. 해당 범위를 모두 읽으면 증표가 발급됩니다.';
      else if(issued) hint='이미 발급된 인증서입니다. 인증서 보기에서 확인할 수 있습니다.';
      else if(!isBadgeComplete(def)) hint='다시 순례한 '+kindWord+'입니다. 끝까지 다시 읽으면 인증서를 발급할 수 있습니다.';
      else hint='완독 증표만 받은 상태입니다. 환경 설정의 나의 정보에 입력한 성명으로 인증서를 발급해 보관함에 저장할 수 있습니다. 인증서를 먼저 발급해 주세요. 발급한 뒤에 다시 순례할 수 있습니다.';
      $('badgeIssueHint').textContent=hint;
    }
  } else {
    renderBadgeCertificatePreview();
    // 삭제 확인 UI 초기화 (삭제 버튼 보이기, 확인 박스 숨기기)
    const delBtn=$('badgeDeleteCertBtn'); if(delBtn) delBtn.classList.remove('hidden');
    const confirmBox=$('badgeDeleteConfirm'); if(confirmBox) confirmBox.classList.add('hidden');
    if($('badgeCertPanelMeta')){
      const r=opts.certificateNo?certificateRecords[opts.certificateNo]:null;
      const parts=[badgeCertificateKind(def)];
      if(r&&r.seq!=null) parts.push('발급 순번 #'+r.seq);
      if(r&&r.count) parts.push(r.count+'회차');
      if(r&&r.certificateNo) parts.push(r.certificateNo);
      $('badgeCertPanelMeta').textContent=parts.join(' · ');
    }
  }
  m.classList.remove('hidden');
}
function storedCertificateIdentity(){
  const settingsName=$('settingsMemberName'), settingsBaptism=$('settingsMemberBaptism');
  let memberName=String(store.badgeCertificateName||'').trim();
  let baptismName=String(store.badgeCertificateBaptismName||'').trim();
  if(settingsName&&settingsName.value) memberName=String(settingsName.value).trim();
  if(settingsBaptism&&settingsBaptism.value) baptismName=String(settingsBaptism.value).trim();
  return { memberName:memberName, baptismName:baptismName };
}
/* 환경 설정 '나의 정보' 입력란에 저장된 이름을 채운다. */
function syncSettingsIdentity(){
  const n=$('settingsMemberName'), b=$('settingsMemberBaptism');
  if(n&&document.activeElement!==n) n.value=String(store.badgeCertificateName||'');
  if(b&&document.activeElement!==b) b.value=String(store.badgeCertificateBaptismName||'');
}
function badgeCertificateMeta(){
  const id=storedCertificateIdentity();
  const settingsName=$('settingsMemberName'), settingsBaptism=$('settingsMemberBaptism');
  const rec=currentBadgeShare&&currentBadgeShare.certificateNo?certificateRecords[currentBadgeShare.certificateNo]:null;
  // 이미 발급된 인증서는 발급 당시 성명 고정(수정 발급 없음, 재발급만)
  let memberName=id.memberName, baptismName=id.baptismName;
  if(rec&&rec.immutable){
    memberName=rec.memberName||memberName;
    baptismName=rec.baptismName||baptismName;
  } else {
    if(settingsName) memberName=String(settingsName.value||'').trim()||memberName;
    if(settingsBaptism) baptismName=String(settingsBaptism.value||'').trim()||baptismName;
  }
  return {
    memberName:memberName,
    baptismName:baptismName,
    award:currentBadgeShare&&currentBadgeShare.award||{},
    stats:rec?{
      chaptersDone:rec.chaptersDone,
      chaptersTotal:rec.chaptersTotal,
      versesDone:rec.versesDone,
      versesTotal:rec.versesTotal
    }:(currentBadgeShare&&currentBadgeShare.def?badgeReadStats(currentBadgeShare.def):null),
    planName:rec?rec.planName:'',
    periodStart:rec?rec.periodStart:'',
    certificateRecord:rec
  };
}
function updateVaultCertificateIdentity(){
  const settingsName=$('settingsMemberName');
  const settingsBaptism=$('settingsMemberBaptism');
  // 빈 입력란은 저장된 성명을 지우지 않는다. 이름 입력은 환경 설정 '나의 정보'뿐이다
  // (증표 상세 모달과 인증서함에는 입력란이 없다). 값이 있으면 쓰고, 비어 있으면 저장값을 유지한다.
  const active=document.activeElement;
  const pick=(input,stored)=>{
    if(input&&input.value) return String(input.value).trim();
    return String(stored||'').trim();
  };
  const n=pick(settingsName,store.badgeCertificateName);
  const b=pick(settingsBaptism,store.badgeCertificateBaptismName);
  store.badgeCertificateName=n;
  store.badgeCertificateBaptismName=b;
  // 입력란 동기화
  if(settingsName&&active!==settingsName) settingsName.value=n;
  if(settingsBaptism&&active!==settingsBaptism) settingsBaptism.value=b;
}
function updateBadgeCertificateIdentity(){ updateVaultCertificateIdentity(); renderBadgeCertificatePreview(); }
let certificatePreviewSeq=0;
let issuingCertificate=false; // 발급 중 재진입 방지 (중복 발급 잠금)
function renderBadgeCertificatePreview(){
  if(!currentBadgeShare) return;
  const img=$('badgeCertificatePreview');
  if(!img) return;
  const share=currentBadgeShare, def=share.def;
  let meta=null;
  // 1) 코드로 그린 기본 인증서를 먼저 넣어 src가 항상 채워지게 합니다.
  try{
    meta=badgeCertificateMeta();
    const cv=renderBadgeShareCanvas(def,share.count,meta);
    img.src=cv.toDataURL('image/png');
    img.alt=badgeCertificateKind(def)+' 미리보기';
    img.removeAttribute('data-source');
  }catch(e){ console.warn('certificate preview',e); img.removeAttribute('src'); }
  // 2) 디자인 이미지 규격이 있는 증표는 이미지 인증서로 교체합니다(실패하면 1)을 유지).
  if(!meta||typeof renderCertificateImageCanvas!=='function'||!certificateImageLayout(def.id)) return;
  const seq=++certificatePreviewSeq;
  renderCertificateImageCanvas(def,share.count,meta,{size:800}).then(cv=>{
    if(!cv||seq!==certificatePreviewSeq||currentBadgeShare!==share) return;
    img.src=cv.toDataURL('image/png');
    img.setAttribute('data-source','image');
  }).catch(e=>console.warn('certificate image preview',e));
}
/** 저장·공유용 캔버스: 디자인 이미지 인증서를 우선하고, 규격이 없거나 실패하면 기본 인증서로 대체 */
async function renderCertificateCanvas(def,count,meta,opts){
  try{
    if(typeof renderCertificateImageCanvas==='function'){
      const cv=await renderCertificateImageCanvas(def,count,meta,opts);
      if(cv) return cv;
    }
  }catch(e){ console.warn('certificate image render',e); }
  return renderBadgeShareCanvas(def,count,meta);
}
/** 발급 기록(r) 기반 표시값. badgeCertificateMeta()와 같은 모양이지만 currentBadgeShare에 의존하지 않고,
 * 발급 당시 기록에 고정된 성명·기간을 그대로 쓴다(기록은 immutable). */
function certificateMetaForRecord(r,def,award){
  const id=storedCertificateIdentity();
  return {
    memberName:(r&&r.memberName)||id.memberName,
    baptismName:(r&&r.baptismName)||id.baptismName,
    award:award||{},
    stats:r?{
      chaptersDone:r.chaptersDone,
      chaptersTotal:r.chaptersTotal,
      versesDone:r.versesDone,
      versesTotal:r.versesTotal
    }:(def?badgeReadStats(def):null),
    planName:r?r.planName:'',
    periodStart:r?r.periodStart:'',
    certificateRecord:r||null
  };
}
/** 발급 시점에 인증서 기록에 함께 남기는 부가 정보(계획 이름·기간 시작) */
function certificateExtraInfo(def,award){
  const out={};
  if(!def) return out;
  if(def.planComplete){
    let p=award&&award.lastPlan;
    if(!p){
      try{
        const list=(typeof completedPlans!=='undefined'&&Array.isArray(completedPlans))?completedPlans:[];
        const done=list.filter(x=>x&&x.completedAt).sort((a,b)=>new Date(b.completedAt)-new Date(a.completedAt))[0];
        if(done) p={name:done.name,start:done.start};
      }catch(e){}
    }
    if(p){ out.planName=p.name||''; out.periodStart=p.start||''; }
  } else if(def.books==='all'){
    // 앱에 기록된 첫 권별 증표 수여일부터를 통독 기간의 시작으로 봅니다.
    let first=null;
    BOOK_BADGE_DEFS.forEach(d=>{ const a=badgeAwards[d.id]; if(a&&a.firstAt&&(!first||new Date(a.firstAt)<new Date(first))) first=a.firstAt; });
    if(first) out.periodStart=first;
  }
  return out;
}
/** 발급된 인증서가 있으면 가장 최근 것을 엽니다(증표 → 인증서). */
/* 해당 증표로 발급된 인증서 중 가장 최근 기록. 없으면 null. */
function latestCertificateRecord(defId){
  const rows=Object.values(certificateRecords).filter(r=>r&&r.defId===defId).sort((a,b)=>new Date(b.issuedAt)-new Date(a.issuedAt));
  return rows[0]||null;
}
function openLatestCertificate(defId){
  ensureBadgeState();
  const row=latestCertificateRecord(defId);
  if(!row){ if(typeof toast==='function') toast('아직 발급된 인증서가 없습니다.'); return; }
  openCertificateRecord(row.certificateNo);
}
/** 인증서 화면에서 같은 증표의 상세로 돌아갑니다(인증서 → 증표). */
function viewBadgeFromCertificate(){
  const def=currentBadgeShare&&currentBadgeShare.def;
  if(def) openBadgeDetail(def.id);
}
function closeBadgeModal(){
  const m=$('badgeModal'); if(m) m.classList.add('hidden');
  const confirmBox=$('badgeDeleteConfirm'); if(confirmBox) confirmBox.classList.add('hidden');
  const restartBox=$('badgeRestartConfirm'); if(restartBox) restartBox.classList.add('hidden');
  currentBadgeShare=null;
  // 닫기는 모달만 닫는다. 화면 전환은 하지 않는다 (인증서함으로 자동 이동하지 않음).
}
/* 인증서 삭제: 바로 지우지 않고 모달 안에서 한 번 더 확인한다. */
function requestDeleteCertificateRecord(){
  const box=$('badgeDeleteConfirm');
  if(box) box.classList.remove('hidden');
  const delBtn=$('badgeDeleteCertBtn'); if(delBtn) delBtn.classList.add('hidden');
}
function cancelDeleteCertificateRecord(){
  const box=$('badgeDeleteConfirm');
  if(box) box.classList.add('hidden');
  const delBtn=$('badgeDeleteCertBtn'); if(delBtn) delBtn.classList.remove('hidden');
}
function confirmDeleteCertificateRecord(){
  ensureBadgeState();
  const no=currentBadgeShare&&currentBadgeShare.certificateNo;
  if(!no||!certificateRecords[no]){ cancelDeleteCertificateRecord(); return; }
  delete certificateRecords[no];
  saveBadgeState();
  if(typeof toast==='function') toast('인증서를 삭제했습니다.');
  cancelDeleteCertificateRecord();
  closeBadgeModal();
  renderCertificateVault();
}
/* 다시 순례하기: 바로 초기화하지 않고 모달 안에서 한 번 더 확인한다 (삭제 확인과 같은 패턴). */
function requestRestartPilgrimage(){
  const box=$('badgeRestartConfirm');
  if(box) box.classList.remove('hidden');
  const btn=$('badgeRestartBtn'); if(btn) btn.classList.add('hidden');
}
function cancelRestartPilgrimage(){
  const box=$('badgeRestartConfirm');
  if(box) box.classList.add('hidden');
  const btn=$('badgeRestartBtn'); if(btn) btn.classList.remove('hidden');
}
function confirmRestartPilgrimage(){
  const def=currentBadgeShare&&currentBadgeShare.def;
  if(!def||typeof def.bookIndex!=='number'){ cancelRestartPilgrimage(); return; }
  // 게이팅: 현재 완독의 인증서를 아직 발급받지 않았다면 다시 순례할 수 없다.
  // 발급 대기 상태에서 기록을 지우면 그 순례의 인증서를 발급할 수 없게 된다.
  if(certificateIssueCount(def.id)===0){
    if(typeof toast==='function') toast('인증서를 먼저 발급해 주세요. 발급한 뒤에 다시 순례할 수 있습니다.');
    cancelRestartPilgrimage(); return;
  }
  restartPilgrimage(def.id);
}
/* 완독한 권을 처음부터 다시 읽을 수 있게 읽기 기록을 초기화한다.
 * 왜 필요한가: 증표 수여는 badgeCompleteSnap[def.id]가 false→true로 바뀔 때만
 * awardBadge()로 횟수를 올리는데, isBadgeComplete()가 보는 전역 기록(chapterRead_v1)은
 * 완료되면 다시 미완료로 돌아가는 일이 없다. 계획을 해제해도 mirrorChapterDoneGlobal()은
 * 전역 기록에 더하기만 하고 지우지 않는다. 다시 순례할 방법이 없어서 횟수는 ×1에서 멈춘다.
 * 그래서 완독한 권에 한해 기록을 지우고, 다시 끝까지 읽으면 false→true 전이가 생겨
 * 횟수가 1 오른다. 증표 횟수(badgeAwards)와 발급된 인증서 기록은 그대로 둔다.
 * 참고: 책 한 권을 다시 걸으면 그 책이 속한 범위도 다시 완독 상태가 되어, 범위 증표
 * 횟수도 함께 오를 수 있다. 기존 스냅샷 로직의 자연스러운 결과다. */
function restartPilgrimage(defId){
  ensureBadgeState();
  const def=allBadgeDefs().find(b=>b.id===defId);
  if(!def||typeof def.bookIndex!=='number') return;
  const bi=def.bookIndex, total=(typeof books!=='undefined'&&books[bi])?books[bi][2]:0;
  const keyFor=c=>(typeof verseKey==='function')?verseKey(bi,c):(bi+':'+c);
  // 1) 해당 권의 전역 읽기 기록(장·구절)을 지우고 저장한다.
  for(let c=1;c<=total;c++){
    const key=keyFor(c);
    if(typeof chapterRead!=='undefined'&&chapterRead) delete chapterRead[key];
    if(typeof verseRead!=='undefined'&&verseRead) delete verseRead[key];
  }
  if(typeof saveVerseData==='function') saveVerseData();
  // 2) 저장된 모든 계획에서 이 권의 장 표시를 지우고, 누적 통계도 함께 지운다.
  let plansChanged=false;
  try{
    if(typeof savedPlans!=='undefined'&&Array.isArray(savedPlans)&&typeof planState==='function'){
      for(const p of savedPlans){
        const st=planState(p.id); if(!st) continue;
        for(let c=1;c<=total;c++){
          const key=keyFor(c);
          if(st.chapters&&st.chapters[key]){ delete st.chapters[key]; plansChanged=true; }
          if(st.verses&&st.verses[key]){ delete st.verses[key]; plansChanged=true; }
          if(typeof cumulativeReading!=='undefined'&&cumulativeReading){
            const uid=String(p.id)+'|'+key;
            if(cumulativeReading[uid]){ delete cumulativeReading[uid]; plansChanged=true; }
          }
        }
      }
      if(plansChanged){
        if(typeof savePlanReadingState==='function') savePlanReadingState();
        if(typeof persistCumulativeReading==='function') persistCumulativeReading();
      }
    }
  }catch(e){}
  // 3) 완독 스냅샷만 false로 되돌린다. 증표 횟수와 발급된 인증서는 건드리지 않는다.
  badgeCompleteSnap[def.id]=false;
  saveBadgeState();
  // 4) 모달을 닫고 증표함·읽기 화면을 다시 그린 뒤 안내한다.
  closeBadgeModal();
  try{ renderBadges(); }catch(e){}
  try{ if(typeof renderReadPlanPreview==='function') renderReadPlanPreview(); }catch(e){}
  if(typeof toast==='function') toast('다시 순례를 시작합니다. 처음부터 다시 읽어 주세요.');
}
/* ===== 인증서 상태 관리 (관리자용) =====
 * 상태는 pathCertificates_v1 기록에 저장한다. 무효화·재발급해도 기록 자체는 남는다.
 * valid(유효, 기본) / invalid(무효) / reissued(재발급으로 대체됨) */
function certificateStatus(r){ return (r&&r.status)||'valid'; }
function certificateStatusLabel(status){
  if(status==='invalid') return '무효';
  if(status==='reissued') return '재발급됨';
  return '유효';
}
function setCertificateStatus(no, status){
  ensureBadgeState();
  const r=certificateRecords[no]; if(!r) return false;
  r.status=status;
  saveBadgeState();
  renderCertificateVault();
  return true;
}
function reissueCertificateRecord(no){
  ensureBadgeState();
  const old=certificateRecords[no]; if(!old) return null;
  const def=allBadgeDefs().find(d=>d.id===old.defId); if(!def) return null;
  const now=new Date().toISOString();
  const issued=makeBadgeCertificateNo(def.id,now,def);
  const newNo=issued.certificateNo||issued;
  const seqNum=typeof issued==='object'&&issued.seq!=null?issued.seq:null;
  const stats=badgeReadStats(def);
  const extra=certificateExtraInfo(def,badgeAwards[def.id]||{});
  certificateRecords[newNo]={
    certificateNo:newNo,
    defId:def.id,
    count:certificateIssueCount(def.id)+1,
    seq:seqNum,
    issuedAt:now,
    completedAt:old.completedAt||now,
    kind:badgeCertificateKind(def),
    category:certificateVaultCategory(def),
    title:certificateDisplayTitle(def),
    memberName:old.memberName||'',
    baptismName:old.baptismName||'',
    chaptersDone:stats.chaptersDone,
    chaptersTotal:stats.chaptersTotal,
    versesDone:stats.versesDone,
    versesTotal:stats.versesTotal,
    planName:old.planName||extra.planName||'',
    periodStart:old.periodStart||extra.periodStart||'',
    immutable:true,
    status:'valid',
    reissuedFrom:no
  };
  old.status='reissued';
  saveBadgeState();
  renderCertificateVault();
  return newNo;
}
function getCertificateRecords(){ ensureBadgeState(); return certificateRecords; }
/* 통독 화면 '나의 성경 통독 현황' 행의 인증서 상태.
 * 미완료 권은 빈 문자열(버튼 없음). 완료 권은 발급 가능/발급 완료를 보여준다. */
function readBookCertHtml(defId, done, total){
  if(!(total>0)||done<total) return '';
  const rec=latestCertificateRecord(defId);
  if(rec){
    const d=rec.issuedAt?new Date(rec.issuedAt).toLocaleDateString('ko-KR'):'';
    return '<div class="read-book-cert"><span class="badge-cert-chip read-cert-done">발급 완료'+(d?' · '+safe(d):'')+'</span>'+
      '<button type="button" class="badge-cert-chip read-cert-done" data-action="openLatestCertificate" data-arg="'+safe(defId)+'">인증서 보기</button></div>';
  }
  return '<div class="read-book-cert"><span class="badge-cert-chip read-cert-ready">발급 가능</span>'+
    '<button type="button" class="badge-cert-chip read-cert-ready" data-action="issueCertificateFromRead" data-arg="'+safe(defId)+'">인증서 발급하기</button></div>';
}
/* 통독 화면 '나의 성경 통독 현황'에서 바로 발급한다.
 * 이름이 없으면 발급하지 않고 환경 설정의 나의 정보로 안내한다. */
function issueCertificateFromRead(defId){
  ensureBadgeState();
  try{ checkBadgeAwards(); }catch(e){}
  const def=allBadgeDefs().find(b=>b.id===defId); if(!def) return;
  const id=storedCertificateIdentity();
  if(!id.memberName){
    if(typeof toast==='function') toast('인증서 발급 전 환경 설정의 나의 정보에 성명을 입력해 주세요.');
    try{ view('settings'); }catch(e){}
    return;
  }
  currentBadgeShare={def:def, count:(badgeAwards[def.id]&&badgeAwards[def.id].count)||0, award:Object.assign({},badgeAwards[def.id]||{}), fresh:false, mode:'badge', certificateNo:null};
  issueCertificateFromBadge();
}
function issueCertificateFromBadge(){
  ensureBadgeState();
  if(!currentBadgeShare||!currentBadgeShare.def) return;
  const def=currentBadgeShare.def;
  const award=badgeAwards[def.id];
  if(!award||!award.count){ if(typeof toast==='function') toast('먼저 해당 범위의 증표를 받아야 합니다.'); return; }
  // 발급 직전 성명 필수(세례명은 선택). 환경 설정 '나의 정보'에 입력한 값을 사용.
  const id=storedCertificateIdentity();
  if(!id.memberName){
    if(typeof toast==='function') toast('인증서 발급 전 환경 설정의 나의 정보에 성명을 입력해 주세요.');
    try{ closeBadgeModal(); }catch(e){}
    try{ view('settings'); }catch(e){}
    return;
  }
  // 실제 범위 완독 재확인 (권별·범위 독립 판정) — 통독 기록 기준. 증표만으로는 안 된다.
  // (plans는 isBadgeComplete 안에서 계획 완료 기록이 없을 때 증표로 떨어진다.)
  if(!isBadgeComplete(def)){
    if(typeof toast==='function') toast('해당 범위의 본문을 모두 읽은 뒤에 인증서를 발급할 수 있습니다.');
    return;
  }
  // 추가 발급 없음: 이미 발급된 인증서가 있으면 새로 만들지 않고 기존 인증서를 연다.
  const existing=latestCertificateRecord(def.id);
  if(existing){
    if(typeof toast==='function') toast('이미 발급된 인증서입니다.');
    currentBadgeShare={def:def, count:existing.count||1, award:Object.assign({},award,{certificateNo:existing.certificateNo,lastAt:existing.issuedAt}), fresh:false, mode:'certificate', certificateNo:existing.certificateNo};
    showBadgeModal(def, existing.count||1, {mode:'certificate', certificateNo:existing.certificateNo});
    try{
      certEra=defEraId(def)||'all';
      try{ store.certEra=certEra; }catch(e){}
      renderCertificateVault();
    }catch(e){}
    return;
  }
  // 중복 발급 방지: 발급 중에 다시 들어오면 무시한다.
  if(issuingCertificate) return;
  issuingCertificate=true;
  let no=null, issueIndex=0, seqNum=null, now='';
  try{
  issueIndex=certificateIssueCount(def.id)+1;
  now=new Date().toISOString();
  const issued=makeBadgeCertificateNo(def.id,now,def);
  no=issued.certificateNo||issued;
  seqNum=typeof issued==='object'&&issued.seq!=null?issued.seq:null;
  const stats=badgeReadStats(def);
  const extra=certificateExtraInfo(def,award);
  const kind=badgeCertificateKind(def);
  const category=certificateVaultCategory(def);
  // 로그인 계정이 있으면 기록에 남긴다 (관리자 상세 보기에서 확인). 로컬 발급은 비워 둔다.
  const account=(typeof window!=='undefined'&&window.cloudAccount&&window.cloudAccount.user)||null;
  // 첫 발급만 여기에 온다. 이미 발급된 기록이 있으면 위 가드에서 기존 인증서를 연다.
  certificateRecords[no]={
    certificateNo:no,
    defId:def.id,
    count:issueIndex,
    seq:seqNum,
    issuedAt:now,
    completedAt:award.lastAt||now,
    kind:kind,
    category:category,
    title:certificateDisplayTitle(def),
    memberName:id.memberName,
    baptismName:id.baptismName||'',
    memberId:account&&account.id?String(account.id):'',
    memberEmail:account&&account.email?String(account.email):'',
    chaptersDone:stats.chaptersDone,
    chaptersTotal:stats.chaptersTotal,
    versesDone:stats.versesDone,
    versesTotal:stats.versesTotal,
    planName:extra.planName||'',
    periodStart:extra.periodStart||'',
    immutable:true
  };
  saveBadgeState();
  }finally{
    issuingCertificate=false;
  }
  if(typeof toast==='function'){
    const seqHint=seqNum!=null?(' · 발급 순번 #'+seqNum):'';
    toast(certificateDisplayTitle(def)+seqHint);
  }
  currentBadgeShare={def:def, count:issueIndex, award:Object.assign({},award,{certificateNo:no,lastAt:now}), fresh:false, mode:'certificate', certificateNo:no};
  showBadgeModal(def, issueIndex, {mode:'certificate', certificateNo:no});
  // 발급 후 해당 시대 인증서함에 보관되도록 시대 탭 맞춤 (모달은 유지해 공유·저장 가능)
  try{
    certEra=defEraId(def)||'all';
    try{ store.certEra=certEra; }catch(e){}
    renderCertificateVault();
  }catch(e){}
}
function certificateDisplayTitle(def){
  if(!def) return '완독 인증';
  if(def.books==='all') return '신구약 전체 완독 인증';
  if(def.bookIndex!=null) return (def.name||'')+' 완독 인증';
  if(def.id==='ot') return '구약성경 완독 인증';
  if(def.id==='nt') return '신약성경 완독 인증';
  if(def.id==='pentateuch') return '모세오경 완독 인증';
  if(def.id==='history') return '역사서 완독 인증';
  if(def.id==='wisdom') return '시서와 지혜서 완독 인증';
  if(def.id==='prophets') return '예언서 완독 인증';
  if(def.id==='gospels') return '복음서 완독 인증';
  if(def.id==='acts') return '사도행전 완독 인증';
  if(def.id==='epistles') return '서간 완독 인증';
  if(def.id==='revelation') return '요한 묵시록 완독 인증';
  return (def.name||'')+' 완독 인증';
}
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
function wrapBadgeText(ctx, text, maxW){
  const chars=String(text||'').split('');
  let line='', lines=[];
  for(const ch of chars){
    const test=line+ch;
    if(ctx.measureText(test).width>maxW && line){
      lines.push(line);
      line=ch;
    } else line=test;
  }
  if(line) lines.push(line);
  return lines;
}
/** Logos 인증서 Canvas — 아이보리·골드 가톨릭 클래식 정사각형 공유 카드 */
function renderBadgeShareCanvas(def, count, meta){
  const W=1080, H=1080;
  const cv=document.createElement('canvas'); cv.width=W; cv.height=H;
  const ctx=cv.getContext('2d');
  const isGrand=!!(def&&def.books==='all');
  const isBook=!!(def&&def.bookIndex!=null);
  const navy='#182d49', gold='#b88b35', paleGold='#e7d4a5', ink='#30271d';
  meta=meta||{};
  const rec=meta.certificateRecord||null, award=meta.award||{};
  const memberName=meta.memberName||'', baptismName=meta.baptismName||'';
  const certTitle=certificateDisplayTitle(def), kind=badgeCertificateKind(def);
  const completedAt=rec&&rec.completedAt||award.lastAt;
  const issuedAt=rec&&rec.issuedAt||award.lastAt;
  const certNo=(rec&&rec.certificateNo)||award.certificateNo||'';
  const issueCount=rec&&rec.count||count||0, seqNum=rec&&rec.seq;
  const dateText=d=>d?new Date(d).toLocaleDateString('ko-KR'):'—';
  const center=(txt,y,font,color)=>{ctx.textAlign='center';ctx.fillStyle=color;ctx.font=font;ctx.fillText(txt,W/2,y);};
  const fitLines=(txt,x,y,maxW,lineH,font,color,maxLines=2)=>{
    ctx.font=font;ctx.fillStyle=color;ctx.textAlign='center';
    const lines=wrapBadgeText(ctx,String(txt||''),maxW).slice(0,maxLines);
    lines.forEach((line,i)=>ctx.fillText(line,x,y+i*lineH));
    return y+lines.length*lineH;
  };
  // Warm ivory paper with a subtle center glow.
  const bg=ctx.createRadialGradient(W*.48,H*.38,30,W*.5,H*.5,H*.82);
  bg.addColorStop(0,'#fffef9'); bg.addColorStop(.68,'#f7f0e2'); bg.addColorStop(1,'#e9dcc2');
  ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  // Fine paper grain-like lines, restrained so text remains legible.
  ctx.strokeStyle='rgba(166,126,55,.055)';ctx.lineWidth=1;
  for(let y=90;y<H-70;y+=22){ctx.beginPath();ctx.moveTo(70,y);ctx.lineTo(W-70,y);ctx.stroke();}
  // Double frame and corner ornaments.
  ctx.strokeStyle=gold;ctx.lineWidth=7;ctx.strokeRect(28,28,W-56,H-56);
  ctx.strokeStyle='rgba(184,139,53,.65)';ctx.lineWidth=2;ctx.strokeRect(48,48,W-96,H-96);
  ctx.strokeStyle=gold;ctx.lineWidth=3;
  [[68,68,1,1],[W-68,68,-1,1],[68,H-68,1,-1],[W-68,H-68,-1,-1]].forEach(([x,y,sx,sy])=>{
    ctx.beginPath();ctx.moveTo(x,y+sy*42);ctx.quadraticCurveTo(x,y,x+sx*42,y);ctx.stroke();
    ctx.beginPath();ctx.arc(x+sx*13,y+sy*13,5,0,Math.PI*2);ctx.stroke();
  });
  // Cross and LOGOS wordmark.
  ctx.save();ctx.strokeStyle=navy;ctx.lineWidth=7;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(W/2,78);ctx.lineTo(W/2,116);ctx.moveTo(W/2-17,91);ctx.lineTo(W/2+17,91);ctx.stroke();ctx.restore();
  center('LOGOS',151,'700 34px Georgia, "Noto Serif KR", serif',navy);
  center('말씀의 길 · 가톨릭 성경 통독',180,'500 17px "Noto Sans KR", sans-serif','#85704b');
  // Gold ribbon label.
  const ribbonY=205;
  ctx.fillStyle=isGrand?navy:(isBook?'#a77b2e':'#243b59');
  ctx.beginPath();ctx.moveTo(235,ribbonY);ctx.lineTo(845,ribbonY);ctx.lineTo(820,ribbonY+66);ctx.lineTo(260,ribbonY+66);ctx.closePath();ctx.fill();
  ctx.strokeStyle=paleGold;ctx.lineWidth=2;ctx.stroke();
  center(isGrand?'성경 전체 완독 인증':(isBook?'성경 권별 완독 인증':'성경 범위 완독 인증'),ribbonY+43,'600 29px "Noto Serif KR", serif','#fff8e8');
  // Seal medallion.
  const mx=W/2,my=370;ctx.save();ctx.shadowColor='rgba(80,55,18,.18)';ctx.shadowBlur=14;ctx.shadowOffsetY=5;
  ctx.beginPath();ctx.arc(mx,my,66,0,Math.PI*2);ctx.fillStyle='#fdf8e9';ctx.fill();ctx.restore();
  ctx.beginPath();ctx.arc(mx,my,65,0,Math.PI*2);ctx.strokeStyle=gold;ctx.lineWidth=6;ctx.stroke();
  ctx.beginPath();ctx.arc(mx,my,54,0,Math.PI*2);ctx.strokeStyle=paleGold;ctx.lineWidth=2;ctx.stroke();
  ctx.strokeStyle=navy;ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(mx,my-25);ctx.lineTo(mx,my+20);ctx.moveTo(mx-19,my-10);ctx.lineTo(mx+19,my-10);ctx.stroke();
  center('✦',my+48,'18px Georgia, serif',gold);
  // Award title and completion statement.
  const titleY=480;
  fitLines(certTitle,W/2,titleY,850,54,'700 43px "Noto Serif KR", serif',ink,2);
  center(isGrand?'성경 73권의 통독 여정을 완주하였습니다':(isBook?'성경 한 권을 처음부터 끝까지 읽었습니다':'성경의 해당 범위를 모두 읽었습니다'),titleY+58,'500 20px "Noto Sans KR", sans-serif','#79694f');
  // Recipient name on a clear certificate line.
  center('이 인증서는',590,'400 18px "Noto Sans KR", sans-serif','#8a795d');
  const identity=memberName?(memberName+(baptismName?' · '+baptismName+' 세례명':'')):'말씀을 읽고 마음에 새긴 이';
  fitLines(identity,W/2,642,820,46,'700 34px "Noto Serif KR", serif',navy,2);
  ctx.strokeStyle='rgba(184,139,53,.7)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(300,665);ctx.lineTo(780,665);ctx.stroke();
  // Dates and reading scope.
  center('완독일  '+dateText(completedAt)+'     ·     발급일  '+dateText(issuedAt),710,'500 18px "Noto Sans KR", sans-serif','#6f624e');
  let detail='';
  if(isBook&&def&&def.name) detail=def.name+' 전체';
  else if(isGrand) detail='구약성경 · 신약성경 전체';
  else detail=(def&&def.name)||'성경 통독 범위';
  center(detail,748,'600 19px "Noto Sans KR", sans-serif',navy);
  if(meta.stats&&(meta.stats.chaptersDone||meta.stats.versesDone)){
    const st=meta.stats;center('읽은 장 '+(st.chaptersDone||0)+(st.chaptersTotal?' / '+st.chaptersTotal:'')+'장',778,'400 15px "Noto Sans KR", sans-serif','#88785e');
  }
  // Scripture motto panel.
  const qx=130,qy=808,qw=820,qh=116;
  ctx.fillStyle='rgba(255,253,247,.88)';roundRect(ctx,qx,qy,qw,qh,13);ctx.fill();
  ctx.strokeStyle='rgba(184,139,53,.48)';ctx.lineWidth=1.5;roundRect(ctx,qx,qy,qw,qh,13);ctx.stroke();
  const quote=def&&def.sentence?('「'+def.sentence+'」'):'“주님의 말씀은 내 발에 등불이요, 내 길에 빛이니이다.”';
  fitLines(quote,W/2,qy+43,qw-70,27,'500 18px "Noto Serif KR", serif',ink,2);
  if(def&&def.ref) center('— '+def.ref,qy+94,'400 14px "Noto Sans KR", sans-serif','#88785e');
  // Footer signature, issue number.
  center('LOGOS 성경 통독 인증 드림',963,'600 20px "Noto Serif KR", serif','#9b742f');
  const footer=[seqNum!=null?'발급 순번 #'+seqNum:'',issueCount?issueCount+'회차':'',certNo].filter(Boolean).join('  ·  ');
  center(footer||kind,994,'400 12px "Noto Sans KR", sans-serif','#8b7b62');
  return cv;
}

function roundRect(ctx,x,y,w,h,r){
  const rr=Math.min(r,w/2,h/2);
  ctx.beginPath();
  ctx.moveTo(x+rr,y);
  ctx.arcTo(x+w,y,x+w,y+h,rr);
  ctx.arcTo(x+w,y+h,x,y+h,rr);
  ctx.arcTo(x,y+h,x,y,rr);
  ctx.arcTo(x,y,x+w,y,rr);
  ctx.closePath();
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
      if(navigator.canShare && navigator.canShare({files:[file]})){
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

function setBadgeEra(era){ ensureBadgeState();
  badgeEra=CERT_ERAS.some(e=>e.id===era)?era:'all';
  try{ store.badgeEra=badgeEra; }catch(e){}
  renderBadges();
}
function setBadgeTab(tab){ ensureBadgeState();
  // 구버전 호환: 범위/권별 탭은 이제 시대 탭으로 통합되어 전체 탭을 보여준다.
  setBadgeEra('all');
}
function renderBadges(){ ensureBadgeState();
  setRecognitionTab(recognitionTab);
  const grid=$('badgeGrid'); if(!grid) return;
  const fullList=badgesForEra(badgeEra);
  // 증표함 검색·상태 필터는 삭제됐다 (2026-12-04 직전 패키지의 되돌림). 범위·권별 모두 항상 보인다.
  const rangeList=fullList.filter(d=>d.bookIndex==null);
  const bookFull=fullList.filter(d=>d.bookIndex!=null);
  const bookList=bookFull;
  const list=rangeList.concat(bookList);
  let unlocked=0, total=fullList.length, shownUnlocked=0;
  const near=[];
  // 시대 탭 UI 상태
  document.querySelectorAll('[data-badge-era]').forEach(btn=>{
    btn.classList.toggle('on', btn.getAttribute('data-badge-era')===badgeEra);
  });
  // 전체 탭 기준 획득 수는 fullList로 집계
  fullList.forEach(def=>{
    const award=badgeAwards[def.id];
    if(award&&award.count>0) unlocked++;
  });
  const eraLabel=(CERT_ERAS.find(e=>e.id===badgeEra)||{}).label||'전체';
  const html=list.map(def=>{
    const prog=badgeProgress(def);
    const award=badgeAwards[def.id];
    const has=award&&award.count>0;
    if(has) shownUnlocked++;
    const complete=isBadgeComplete(def);
    const inProgress=!complete && prog.done>0;
    const isNear=!has && prog.pct>=80 && prog.pct<100;
    if(isNear) near.push({def,prog});
    const countLabel=has?pilgrimageLabel(award.count):'';
    // 상태 문구: 미시작 / 순례 중 / 완료(유지) / 재순례 — 인증서 문장(sentence)과 별도로 상태만 표시
    let line;
    if(has && complete) line=pilgrimageLabel(award.count)+' · 유지';
    else if(has && !complete) line='이전 완주 · 다시 걷는 중';
    else if(inProgress) line=isNear?'곧 받을 수 있습니다 · 말씀의 길 순례 중':'말씀의 길 순례 중';
    else line='아직 걸어보지 않은 길';
    const cls='badge-card '+(has?'unlocked':'locked')+(inProgress&&!has?' pilgrim':'')+(isNear?' near':'')+(def.bookIndex!=null?' badge-book':'');
    // 인증서와 동일한 sentence를 카드에도 노출(권별·범위 공통)
    const verseSnippet=def.sentence
      ? ('<span class="badge-verse small muted">「'+safe(def.sentence.length>28?def.sentence.slice(0,28)+'…':def.sentence)+'」</span>')
      : '';
    return '<button type="button" class="'+cls+'" data-badge="'+def.id+'" data-action="openBadgeDetail" data-arg="'+def.id+'" data-border-color="'+(has&&def.accent?def.accent+'88':'')+'" aria-label="'+safe(def.name)+' · '+safe(line)+' · '+prog.pct+'%">'+
      (has?'<span class="badge-count">'+countLabel+'</span>':'')+
      '<span class="badge-ico" aria-hidden="true">'+(has||inProgress?badgeIconHtml(def,true):badgeIconHtml(def,false))+'</span>'+
      '<span class="badge-name">'+safe(def.name)+'</span>'+
      verseSnippet+
      '<span class="badge-line">'+line+'</span>'+
      '<span class="badge-mini-bar" aria-hidden="true"><span data-pct="'+prog.pct+'" class="progress-fill"></span></span>'+
      '<span class="small muted">'+prog.pct+'%</span>'+
      '</button>';
  }).join('');
  grid.innerHTML=html||'<p class="muted small">표시할 증표가 없습니다.</p>';
  if($('badgeSummary')){
    $('badgeSummary').textContent='획득 '+unlocked+' · 전체 '+total+' ('+eraLabel+')';
  }
  const nearBox=$('badgeNear');
  if(nearBox){
    if(near.length){
      nearBox.classList.remove('hidden');
      const show=near.slice(0,5).map(n=>safe(n.def.name)+' '+n.prog.pct+'%').join(' · ');
      nearBox.innerHTML='<b>거의 다 왔습니다</b> · '+show+(near.length>5?' 외 '+(near.length-5)+'개':'');
    } else {
      nearBox.classList.add('hidden');
      nearBox.innerHTML='';
    }
  }
}
function openBadgeDetail(id){ ensureBadgeState();
  const def=allBadgeDefs().find(b=>b.id===id); if(!def) return;
  const award=badgeAwards[id];
  const prog=badgeProgress(def);
  const complete=isBadgeComplete(def);
  const inProgress=!complete && prog.done>0;
  if(award&&award.count){
    showBadgeModal(def, award.count, {fresh:false, mode:'badge'});
    if($('badgeModalMeta')){
      const d=award.lastAt?new Date(award.lastAt).toLocaleDateString('ko-KR'):'';
      const parts=[];
      if(d) parts.push(d+' 기록');
      parts.push(pilgrimageLabel(award.count));
      if(complete) parts.push('진행 '+prog.pct+'% · 유지 중');
      else parts.push('진행 '+prog.pct+'% · 말씀의 길 순례 중');
      const issued=certificateIssueCount(def.id);
      if(issued) parts.push('인증서 '+issued+'회');
      $('badgeModalMeta').textContent=parts.join(' · ');
    }
  } else {
    showBadgeModal(def, 0, {fresh:false, mode:'badge'});
    if($('badgeModalMeta')){
      const status=complete?'완료 · 증표 발급 가능'
        : (inProgress?'말씀의 길 순례 중':'아직 걸어보지 않은 길');
      $('badgeModalMeta').textContent='진행 '+prog.done+' / '+prog.total+' ('+prog.pct+'%) · '+status;
    }
    if($('badgeModalSentence')) $('badgeModalSentence').innerHTML='「'+safe(def.sentence)+'」'+(def.ref?'<br><span class="small muted not-italic">— '+safe(def.ref)+'</span>':'');
  }
}



/* ===== 말씀의 길 인증서 보관함 ===== */
/* 두 보관함은 '나의 증표함'과 '나의 인증서함' 두 영역이다.
 * 구버전 값('certificates-range'/'certificates-book')은 'certificates'로 통합한다. */
function normalizeRecognitionTab(tab){
  if(tab==='certificates'||tab==='certificates-book'||tab==='certificates-range'||tab==='range'||tab==='book') return 'certificates';
  return 'badges';
}
function isCertificateRecognitionTab(tab){
  return tab==='certificates';
}
function setRecognitionTab(tab){
  // renderBadges()가 이 함수를 부르고, 이 함수가 다시 renderBadges()를 부르므로
  // 탭이 바뀌지 않았는데 다시 그리면 무한 재귀(RangeError)가 된다.
  // 탭 전환이 아닐 때는 패널·버튼 상태만 맞추고 다시 그리지 않는다.
  const next=normalizeRecognitionTab(tab);
  const changed=next!==recognitionTab;
  recognitionTab=next;
  try{store.recognitionTab=recognitionTab;}catch(e){}
  const badgePanel=$('myBadgesPanel'), certPanel=$('certificateVaultPanel');
  const showCert=isCertificateRecognitionTab(recognitionTab);
  if(badgePanel) badgePanel.classList.toggle('hidden',showCert);
  if(certPanel) certPanel.classList.toggle('hidden',!showCert);
  document.querySelectorAll('[data-recognition-tab]').forEach(b=>{
    b.classList.toggle('on', b.getAttribute('data-recognition-tab')===recognitionTab);
  });
  if(!changed) return;
  if(showCert) renderCertificateVault();
  else renderBadges();
}
function setCertEra(era){ ensureBadgeState();
  certEra=CERT_ERAS.some(e=>e.id===era)?era:'all';
  try{ store.certEra=certEra; }catch(e){}
  document.querySelectorAll('[data-cert-era]').forEach(b=>{
    b.classList.toggle('on', b.getAttribute('data-cert-era')===certEra);
  });
  renderCertificateVault();
}
function setCertificateFilter(tab){
  // 구버전 호환: 범위/권별 필터는 시대 탭으로 통합되어 전체 탭을 보여준다.
  setCertEra('all');
}
/** 범위/권별 증표 → 해당 시대의 인증서함으로 이동 */
function openCertificateVaultForDef(def){
  const era=defEraId(def)||'all';
  if(typeof view==='function') view('badges');
  setCertEra(era);
  setRecognitionTab('certificates');
}
/* 인증서함 검색·상태 필터는 삭제됐다 (2026-12-04 직전 패키지의 되돌림). 시대 탭 필터만 남는다. */
function renderCertificateVault(){
  ensureBadgeState();
  const grid=$('certificateVaultGrid'); if(!grid) return;
  const eraLabel=(CERT_ERAS.find(e=>e.id===certEra)||{}).label||'전체';
  if($('certificateVaultTitle')) $('certificateVaultTitle').textContent='나의 인증서함'+(certEra==='all'?'':' · '+eraLabel);
  if($('certificateVaultDesc')) $('certificateVaultDesc').textContent=certEra==='all'
    ? '발급된 말씀의 길 인증서를 모아보고 저장·공유할 수 있습니다.'
    : eraLabel+' 범위의 인증서를 모아보고 저장·공유할 수 있습니다.';
  // 시대 탭 UI 상태
  document.querySelectorAll('[data-cert-era]').forEach(b=>{
    b.classList.toggle('on', b.getAttribute('data-cert-era')===certEra);
  });
  let rows=Object.values(certificateRecords).sort((a,b)=>new Date(b.issuedAt)-new Date(a.issuedAt));
  // 시대 필터: 해당 시대의 증표로 발급한 인증서만 보인다. 전체 탭은 전부 보인다.
  if(certEra!=='all'){
    rows=rows.filter(r=>{
      const def=allBadgeDefs().find(d=>d.id===r.defId);
      return def&&defEraId(def)===certEra;
    });
  }
  const totalRecords=rows.length;
  // 범위 인증서가 먼저, 권별 인증서가 그 다음이다. 각 그룹 안에서는 최신 발급 순.
  const isRangeRow=r=>{ const def=allBadgeDefs().find(d=>d.id===r.defId); return def&&def.bookIndex==null; };
  rows.sort((a,b)=>{
    const ra=isRangeRow(a)?0:1, rb=isRangeRow(b)?0:1;
    if(ra!==rb) return ra-rb;
    return new Date(b.issuedAt)-new Date(a.issuedAt);
  });
  if($('certificateVaultSummary')) $('certificateVaultSummary').textContent='보관 '+totalRecords+'개';
  if(!rows.length){
    grid.innerHTML='<p class="small muted">아직 발급된 '+(certEra==='all'?'':'('+eraLabel+') ')+'인증서가 없습니다. 해당 증표를 받은 뒤 「인증서 발급」을 누르면 이곳에 보관됩니다.</p>';
    return;
  }
  grid.innerHTML=rows.map(r=>{
    const def=allBadgeDefs().find(d=>d.id===r.defId); if(!def) return '';
    const date=r.issuedAt?new Date(r.issuedAt).toLocaleDateString('ko-KR'):'';
    const kind=r.kind||badgeCertificateKind(def);
    const round=r.count?(r.count+'회차'):'';
    const seqLine=r.seq!=null?('발급 순번 #'+r.seq):'';
    const mid=[kind, seqLine, round].filter(Boolean).join(' · ');
    // 관리자 무효화·재발급 상태는 인증서함에서도 칩으로 표시한다(기록은 그대로 남는다).
    const status=certificateStatus(r);
    const statusChip=status!=='valid'?('<span class="badge-cert-chip cert-status-'+status+'">'+safe(certificateStatusLabel(status))+'</span>'):'';
    // 증표 아이콘·디자인 썸네일은 표시하지 않고, 발급된 인증서 이미지 전체를 보여 준다.
    // 먼저 기본 캔버스를 넣어두고, 아래에서 이미지 합성으로 교체한다.
    const award=Object.assign({},badgeAwards[r.defId]||{},{count:r.count,lastAt:r.completedAt||r.issuedAt,certificateNo:r.certificateNo});
    const meta=certificateMetaForRecord(r,def,award);
    let baseSrc='';
    try{ baseSrc=renderBadgeShareCanvas(def,r.count||1,meta).toDataURL('image/png'); }catch(e){ baseSrc=''; }
    return '<button type="button" class="badge-card unlocked certificate-vault-card'+(status!=='valid'?' cert-invalid':'')+'" data-action="openCertificateRecord" data-arg="'+safe(r.certificateNo)+'">'+
      '<img class="cert-vault-full" loading="lazy" decoding="async" alt="'+safe(def.name)+' 인증서"'+(baseSrc?' src="'+baseSrc+'"':'')+'>'+
      '<span class="badge-name">'+safe(def.name)+'</span>'+
      '<span class="badge-line">'+safe(mid)+'</span>'+
      '<span class="small muted">'+safe(date)+' · '+safe(r.certificateNo)+'</span>'+
      '<span class="badge-line">열어서 공유·저장</span>'+statusChip+'</button>';
  }).join('');
  // 카드마다 해당 발급 기록의 실제 인증서 이미지(합성)로 교체한다. 합성 실패 시 기본 캔버스를 유지한다.
  grid.querySelectorAll('.cert-vault-full').forEach(im=>{
    const card=im.closest('button'); const no=card?card.getAttribute('data-arg'):'';
    const r=no?certificateRecords[no]:null; if(!r) return;
    const def=allBadgeDefs().find(d=>d.id===r.defId); if(!def) return;
    const award=Object.assign({},badgeAwards[r.defId]||{},{count:r.count,lastAt:r.completedAt||r.issuedAt,certificateNo:r.certificateNo});
    const meta=certificateMetaForRecord(r,def,award);
    renderCertificateCanvas(def,r.count||1,meta,{size:480}).then(cv=>{
      if(!cv||!im.isConnected) return;
      try{ im.src=cv.toDataURL('image/png'); }catch(e){}
    }).catch(e=>console.warn('certificate vault image',e));
  });
}
function openCertificateRecord(no){
  ensureBadgeState(); const r=certificateRecords[no]; if(!r) return;
  const def=allBadgeDefs().find(d=>d.id===r.defId); if(!def) return;
  const award=Object.assign({},badgeAwards[r.defId]||{},{count:r.count,lastAt:r.completedAt||r.issuedAt,certificateNo:r.certificateNo});
  currentBadgeShare={def:def,count:r.count||1,award:award,fresh:false,mode:'certificate',certificateNo:no};
  showBadgeModal(def,r.count||1,{mode:'certificate',certificateNo:no});
}

/* 전역 노출 + 클릭 위임 (app.js ACTIONS와 이중 연결 — 인증 탭 회귀 방지) */
try{
  window.openBadgeDetail = openBadgeDetail;
  window.makeBadgeCertificateNo = makeBadgeCertificateNo;
  window.parseCertificateNo = parseCertificateNo;
  window.closeBadgeModal = closeBadgeModal;
  window.setBadgeTab = setBadgeTab;
  window.setBadgeEra = setBadgeEra;
  window.setCertEra = setCertEra;
  window.defEraId = defEraId;
  window.renderBadges = renderBadges;
  window.checkBadgeAwards = checkBadgeAwards;
  window.shareBadge = shareBadge;
  window.updateBadgeCertificateIdentity = updateBadgeCertificateIdentity;
  window.updateVaultCertificateIdentity = updateVaultCertificateIdentity;
  window.syncSettingsIdentity = syncSettingsIdentity;
  window.issueCertificateFromBadge = issueCertificateFromBadge;
  window.issueCertificateFromRead = issueCertificateFromRead;
  window.readBookCertHtml = readBookCertHtml;
  window.latestCertificateRecord = latestCertificateRecord;
  window.setCertificateFilter = setCertificateFilter;
  window.setRecognitionTab = setRecognitionTab;
  window.openCertificateVaultForDef = openCertificateVaultForDef;
  window.openCertificateRecord = openCertificateRecord;
  window.openLatestCertificate = openLatestCertificate;
  window.viewBadgeFromCertificate = viewBadgeFromCertificate;
  window.requestDeleteCertificateRecord = requestDeleteCertificateRecord;
  window.confirmDeleteCertificateRecord = confirmDeleteCertificateRecord;
  window.cancelDeleteCertificateRecord = cancelDeleteCertificateRecord;
  window.requestRestartPilgrimage = requestRestartPilgrimage;
  window.confirmRestartPilgrimage = confirmRestartPilgrimage;
  window.cancelRestartPilgrimage = cancelRestartPilgrimage;
  window.restartPilgrimage = restartPilgrimage;
  window.certificateStatus = certificateStatus;
  window.certificateStatusLabel = certificateStatusLabel;
  window.setCertificateStatus = setCertificateStatus;
  window.reissueCertificateRecord = reissueCertificateRecord;
  window.getCertificateRecords = getCertificateRecords;
  window.allBadgeDefs = allBadgeDefs;
  window.certificateRecordCategory = certificateRecordCategory;
  window.certificateVaultCategory = certificateVaultCategory;
  window.renderCertificateVault = renderCertificateVault;
}catch(e){}
if(!window.__badgeClickBound){
  window.__badgeClickBound = true;
  document.addEventListener('click', function(e){
    const el = e.target && e.target.closest && e.target.closest('[data-action="openBadgeDetail"]');
    if(!el) return;
    const id = el.getAttribute('data-arg') || el.getAttribute('data-badge') || '';
    if(!id) return;
    try{ openBadgeDetail(id); }catch(err){ console.warn('openBadgeDetail', err); }
  });
}
