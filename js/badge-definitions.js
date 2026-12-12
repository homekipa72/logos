/* badge-definitions.js — 순례의 증표 정의·분류 (BADGE_DEFS·시대 탭·인증서 종류) */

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
  'weekly-master':'<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" stroke-width="2"/><path d="M21 33l8 8 14-17" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M32 14v5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  program40:'<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" stroke-width="2"/><path d="M18 46c9-2 11-12 14-18s7-10 13-10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M45 14v6M42 17h6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  book:'<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20h10c4 0 6 2 6 6v18c-2-2-4-3-6-3H20V20zm24 0H34c-4 0-6 2-6 6v18c2-2 4-3 6-3h10V20z" fill="none" stroke="currentColor" stroke-width="2"/></svg>'
};

function badgeIconHtml(def, unlocked){
  const key = def.bookIndex!=null ? 'book' : def.id;
  const svg = BADGE_SVG[key] || BADGE_SVG.book;
  const cls = unlocked ? 'badge-svg on' : 'badge-svg';
  return '<span class="'+cls+'" data-color="'+(def.accent&&unlocked?def.accent:'')+'">'+svg+'</span>';
}

/* v172: def.icon은 이모지가 아니라 BADGE_SVG의 키이다. 렌더링은
 * badgeIconHtml()이 단색 SVG를 그린다(남색·금빛 톤, .badge-svg). */
const BADGE_DEFS=[
  {id:'all', name:'전체 통독', icon:'all', accent:'#8B1E3F',
    sentence:'당신의 말씀은 제 발에 등불, 제 길에 빛입니다', ref:'시편 119,105', books:'all'},
  {id:'ot', name:'구약', icon:'ot', accent:'#4A5D23',
    sentence:'나는 너를 큰 민족이 되게 하고, 너에게 복을 내리며, 네 이름을 위대하게 하겠다', ref:'창세기 12,2', range:[0,45]},
  {id:'nt', name:'신약', icon:'nt', accent:'#1E4D7B',
    sentence:'말씀이 사람이 되시어 우리 가운데 사셨다', ref:'요한 1,14', range:[46,72]},
  {id:'chrono', name:'연대기', icon:'chrono', accent:'#C9A227',
    sentence:'과거에 하느님께서는 여러 번 여러 가지 모양으로 조상들에게 말씀하셨지만', ref:'히브리 1,1', chrono:true},
  {id:'pentateuch', name:'오경', icon:'pentateuch', accent:'#6B4F2A',
    sentence:'이스라엘아, 들어라! 주 우리 하느님은 한 분이신 주님이시다', ref:'신명 6,4', range:[0,4]},
  {id:'history', name:'역사서', icon:'history', accent:'#5C4B3A',
    sentence:'나와 내 집안은 주님을 섬길 것이다', ref:'여호 24,15', range:[5,20]},
  {id:'wisdom', name:'시서·지혜서', icon:'wisdom', accent:'#7A5C1E',
    sentence:'주님은 나의 목자, 나는 아쉬울 것 없어라', ref:'시편 23,1', range:[21,27]},
  {id:'prophets', name:'예언서', icon:'prophets', accent:'#B33A1A',
    sentence:'공정을 실천하고 신의를 사랑하며 겸손하게 네 하느님과 함께 걷는 것이 아니냐?', ref:'미카 6,8', range:[28,45]},
  {id:'gospels', name:'복음서', icon:'gospels', accent:'#172b43',
    sentence:'나를 따라오너라. 내가 너희를 사람 낚는 어부로 만들겠다', ref:'마태 4,19', range:[46,49]},
  {id:'acts', name:'사도행전', icon:'acts', accent:'#2E5A88',
    sentence:'성령께서 너희에게 내리시면 너희는 힘을 받아, 예루살렘과 온 유다와 사마리아, 그리고 땅 끝에 이르기까지 나의 증인이 될 것이다', ref:'사도 1,8', range:[50,50]},
  {id:'epistles', name:'서간', icon:'epistles', accent:'#3D4F6F',
    sentence:'사랑은 기다리며 사랑을 베풀고, 시기하지 않으며 자랑하지 않습니다', ref:'1코린 13,4', range:[51,71]},
  {id:'revelation', name:'묵시록', icon:'revelation', accent:'#5B2C6F',
    sentence:'보라, 내가 모든 것을 새롭게 만든다', ref:'묵시 21,5', range:[72,72]},
  {id:'plans', name:'말씀의 길 완료', icon:'plans', accent:'#8B6914',
    sentence:'주님께서 나에게 하신 말씀은 기쁨이 되고 내 마음 즐거움이 되었습니다', ref:'예레 15,16', planComplete:true},
  /* v177 성경통독 40주간: 주간 마스터(주 1개씩, 41주)와 완주 증서.
   * 수여는 프로그램 코드가 관리한다 (checkBadgeAwards 순회에서는 제외한다).
   * 진행률은 프로그램 상태의 발급 주 수 / 41주이다. */
  {id:'weekly-master', name:'주간 마스터', icon:'weekly-master', accent:'#8B6914',
    sentence:'말씀이 사람이 되시어 우리 가운데 사셨다', ref:'요한 1,14', program40:true, program40Weekly:true},
  {id:'program40-complete', name:'성경통독 40주간 완주', icon:'program40', accent:'#8B6914',
    sentence:'말씀이 사람이 되시어 우리 가운데 사셨다', ref:'요한 1,14', program40:true, program40Complete:true}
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
  /* v172: 권별 증표 아이콘은 이모지 배열이 아니라 단색 SVG 키 'book' 하나를 쓴다. */
  const icons=['book'];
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
  const map={ot:'OT',nt:'NT',chrono:'CHR',pentateuch:'PENT',history:'HIST',wisdom:'WIS',prophets:'PROP',gospels:'GOS',acts:'ACTS',epistles:'EPI',revelation:'REV','weekly-master':'WM40','program40-complete':'P40C'};
  if(def.id&&map[def.id]) return map[def.id];
  return String(def.id||'RNG').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,4)||'RNG';
}

function badgeCertificateKind(def){
  if(def&&def.books==='all') return '전체 성경 특별 인증서';
  if(def&&def.bookIndex!=null) return '권별 완독 인증서';
  if(def&&def.planComplete) return '통독 계획 완주 인증서';
  if(def&&def.program40Weekly) return '성경통독 40주간 주간 마스터';
  if(def&&def.program40Complete) return '성경통독 40주간 완주 인증서';
  return '범위 완독 인증서';
}

function certificateVaultCategory(def){ return def&&def.bookIndex!=null?'book':'range'; }

function certificateRecordCategory(record){
  if(!record) return 'range';
  const def=allBadgeDefs().find(d=>d.id===record.defId);
  if(def) return certificateVaultCategory(def);
  return record.category==='book'?'book':'range';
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
  if(def.id==='weekly-master') return '주간 마스터';
  if(def.id==='program40-complete') return '성경통독 40주간 완주 인증';
  return (def.name||'')+' 완독 인증';
}

try{
  window.defEraId = defEraId;
  window.allBadgeDefs = allBadgeDefs;
  window.certificateRecordCategory = certificateRecordCategory;
  window.certificateVaultCategory = certificateVaultCategory;
}catch(e){}
