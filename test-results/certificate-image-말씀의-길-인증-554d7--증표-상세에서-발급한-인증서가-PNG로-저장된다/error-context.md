# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: certificate-image.spec.js >> 말씀의 길 인증서 이미지 연결 >> 증표 상세에서 발급한 인증서가 PNG로 저장된다
- Location: test/certificate-image.spec.js:35:3

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: page.waitForEvent: Test timeout of 30000ms exceeded.
=========================== logs ===========================
waiting for event "download"
============================================================
```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - link "본문으로 건너뛰기" [ref=e2] [cursor=pointer]:
    - /url: "#main"
  - generic [ref=e3]:
    - complementary [ref=e4]:
      - generic [ref=e5]:
        - generic [ref=e6]:
          - text: Logos
          - generic [ref=e7]: 가톨릭 성경 통독
        - button "기록 동기화 및 로그인" [ref=e9] [cursor=pointer]: 동기화
    - main [ref=e10]:
      - generic [ref=e11]:
        - generic [ref=e12]: SIGNS ALONG THE WAY
        - heading "말씀의 길 인증" [level=1] [ref=e13]
        - paragraph [ref=e14]: 각 범위를 모두 읽으면 말씀의 흔적이 남습니다. 증표와 인증서로 여정을 간직하고 나눕니다.
        - group "인증 보기 선택" [ref=e15]:
          - button "나의 증표함" [ref=e16] [cursor=pointer]
          - button "나의 인증서함" [ref=e17] [cursor=pointer]
        - generic [ref=e18]:
          - generic [ref=e19]:
            - heading "나의 증표함" [level=3] [ref=e20]
            - generic [ref=e21]: 획득 2 · 전체 86 (전체)
          - group "성경 분류" [ref=e22]:
            - button "전체" [ref=e23] [cursor=pointer]
            - button "모세오경" [ref=e24] [cursor=pointer]
            - button "역사서" [ref=e25] [cursor=pointer]
            - button "지혜서" [ref=e26] [cursor=pointer]
            - button "예언서" [ref=e27] [cursor=pointer]
            - button "복음서" [ref=e28] [cursor=pointer]
            - button "사도행전" [ref=e29] [cursor=pointer]
            - button "서간" [ref=e30] [cursor=pointer]
            - button "묵시록" [ref=e31] [cursor=pointer]
          - generic [ref=e32]:
            - button "전체 통독 · 말씀의 길 순례 중 · 4%" [ref=e33] [cursor=pointer]:
              - generic [ref=e41]: 전체 통독
              - generic [ref=e42]: 「당신의 말씀은 제 발에 등불, 제 길에 빛입니다」
              - generic [ref=e43]: 말씀의 길 순례 중
              - generic [ref=e46]: 4%
            - button "구약 · 말씀의 길 순례 중 · 5%" [ref=e47] [cursor=pointer]:
              - generic [ref=e55]: 구약
              - generic [ref=e56]: 「나는 너를 큰 민족이 되게 하고, 너에게 복을 내리…」
              - generic [ref=e57]: 말씀의 길 순례 중
              - generic [ref=e60]: 5%
            - button "신약 · 아직 걸어보지 않은 길 · 0%" [ref=e61] [cursor=pointer]:
              - generic [ref=e67]: 신약
              - generic [ref=e68]: 「말씀이 사람이 되시어 우리 가운데 사셨다」
              - generic [ref=e69]: 아직 걸어보지 않은 길
              - generic [ref=e71]: 0%
            - button "연대기 · 말씀의 길 순례 중 · 13%" [ref=e72] [cursor=pointer]:
              - generic [ref=e79]: 연대기
              - generic [ref=e80]: 「과거에 하느님께서는 여러 번 여러 가지 모양으로 조…」
              - generic [ref=e81]: 말씀의 길 순례 중
              - generic [ref=e84]: 13%
            - button "오경 · 말씀의 길 순례 중 · 27%" [ref=e85] [cursor=pointer]:
              - generic [ref=e93]: 오경
              - generic [ref=e94]: 「이스라엘아, 들어라! 주 우리 하느님은 한 분이신 …」
              - generic [ref=e95]: 말씀의 길 순례 중
              - generic [ref=e98]: 27%
            - button "역사서 · 아직 걸어보지 않은 길 · 0%" [ref=e99] [cursor=pointer]:
              - generic [ref=e106]: 역사서
              - generic [ref=e107]: 「나와 내 집안은 주님을 섬길 것이다」
              - generic [ref=e108]: 아직 걸어보지 않은 길
              - generic [ref=e110]: 0%
            - button "시서·지혜서 · 아직 걸어보지 않은 길 · 0%" [ref=e111] [cursor=pointer]:
              - generic [ref=e118]: 시서·지혜서
              - generic [ref=e119]: 「주님은 나의 목자, 나는 아쉬울 것 없어라」
              - generic [ref=e120]: 아직 걸어보지 않은 길
              - generic [ref=e122]: 0%
            - button "예언서 · 아직 걸어보지 않은 길 · 0%" [ref=e123] [cursor=pointer]:
              - generic [ref=e129]: 예언서
              - generic [ref=e130]: 「공정을 실천하고 신의를 사랑하며 겸손하게 네 하느님…」
              - generic [ref=e131]: 아직 걸어보지 않은 길
              - generic [ref=e133]: 0%
            - button "복음서 · 아직 걸어보지 않은 길 · 0%" [ref=e134] [cursor=pointer]:
              - generic [ref=e140]: 복음서
              - generic [ref=e141]: 「나를 따라오너라. 내가 너희를 사람 낚는 어부로 만…」
              - generic [ref=e142]: 아직 걸어보지 않은 길
              - generic [ref=e144]: 0%
            - button "사도행전 · 아직 걸어보지 않은 길 · 0%" [ref=e145] [cursor=pointer]:
              - generic [ref=e151]: 사도행전
              - generic [ref=e152]: 「성령께서 너희에게 내리시면 너희는 힘을 받아, 예루…」
              - generic [ref=e153]: 아직 걸어보지 않은 길
              - generic [ref=e155]: 0%
            - button "서간 · 아직 걸어보지 않은 길 · 0%" [ref=e156] [cursor=pointer]:
              - generic [ref=e163]: 서간
              - generic [ref=e164]: 「사랑은 기다리며 사랑을 베풀고, 시기하지 않으며 자…」
              - generic [ref=e165]: 아직 걸어보지 않은 길
              - generic [ref=e167]: 0%
            - button "묵시록 · 아직 걸어보지 않은 길 · 0%" [ref=e168] [cursor=pointer]:
              - generic [ref=e174]: 묵시록
              - generic [ref=e175]: 「보라, 내가 모든 것을 새롭게 만든다」
              - generic [ref=e176]: 아직 걸어보지 않은 길
              - generic [ref=e178]: 0%
            - button "말씀의 길 완료 · 첫번째 순례 · 유지 · 100%" [ref=e179] [cursor=pointer]:
              - generic [ref=e180]: 첫번째 순례
              - generic [ref=e187]: 말씀의 길 완료
              - generic [ref=e188]: 「주님께서 나에게 하신 말씀은 기쁨이 되고 내 마음 …」
              - generic [ref=e189]: 첫번째 순례 · 유지
              - generic [ref=e192]: 100%
            - button "창세기 · 두번째 순례 · 유지 · 100%" [ref=e193] [cursor=pointer]:
              - generic [ref=e194]: 두번째 순례
              - generic [ref=e200]: 창세기
              - generic [ref=e201]: 「한처음에 하느님께서 하늘과 땅을 창조하셨다」
              - generic [ref=e202]: 두번째 순례 · 유지
              - generic [ref=e205]: 100%
            - button "탈출기 · 아직 걸어보지 않은 길 · 0%" [ref=e206] [cursor=pointer]:
              - generic [ref=e212]: 탈출기
              - generic [ref=e213]: 「나는 있는 나다」
              - generic [ref=e214]: 아직 걸어보지 않은 길
              - generic [ref=e216]: 0%
            - button "레위기 · 아직 걸어보지 않은 길 · 0%" [ref=e217] [cursor=pointer]:
              - generic [ref=e223]: 레위기
              - generic [ref=e224]: 「나 주 너희 하느님이 거룩하니 너희도 거룩한 사람이…」
              - generic [ref=e225]: 아직 걸어보지 않은 길
              - generic [ref=e227]: 0%
            - button "민수기 · 아직 걸어보지 않은 길 · 0%" [ref=e228] [cursor=pointer]:
              - generic [ref=e234]: 민수기
              - generic [ref=e235]: 「주님께서 그대에게 복을 내리시고 그대를 지켜 주시리…」
              - generic [ref=e236]: 아직 걸어보지 않은 길
              - generic [ref=e238]: 0%
            - button "신명기 · 아직 걸어보지 않은 길 · 0%" [ref=e239] [cursor=pointer]:
              - generic [ref=e245]: 신명기
              - generic [ref=e246]: 「이스라엘아, 들어라! 주 우리 하느님은 한 분이신 …」
              - generic [ref=e247]: 아직 걸어보지 않은 길
              - generic [ref=e249]: 0%
            - button "여호수아기 · 아직 걸어보지 않은 길 · 0%" [ref=e250] [cursor=pointer]:
              - generic [ref=e256]: 여호수아기
              - generic [ref=e257]: 「나와 내 집안은 주님을 섬길 것이다」
              - generic [ref=e258]: 아직 걸어보지 않은 길
              - generic [ref=e260]: 0%
            - button "판관기 · 아직 걸어보지 않은 길 · 0%" [ref=e261] [cursor=pointer]:
              - generic [ref=e267]: 판관기
              - generic [ref=e268]: 「그 시절에는 이스라엘에 임금이 없었다. 그래서 저마…」
              - generic [ref=e269]: 아직 걸어보지 않은 길
              - generic [ref=e271]: 0%
            - button "룻기 · 아직 걸어보지 않은 길 · 0%" [ref=e272] [cursor=pointer]:
              - generic [ref=e278]: 룻기
              - generic [ref=e279]: 「어머니께서 가시는 곳으로 저도 가고, 어머니께서 머…」
              - generic [ref=e280]: 아직 걸어보지 않은 길
              - generic [ref=e282]: 0%
            - button "사무엘기 상권 · 아직 걸어보지 않은 길 · 0%" [ref=e283] [cursor=pointer]:
              - generic [ref=e289]: 사무엘기 상권
              - generic [ref=e290]: 「주님, 말씀하십시오. 당신 종이 듣고 있습니다」
              - generic [ref=e291]: 아직 걸어보지 않은 길
              - generic [ref=e293]: 0%
            - button "사무엘기 하권 · 아직 걸어보지 않은 길 · 0%" [ref=e294] [cursor=pointer]:
              - generic [ref=e300]: 사무엘기 하권
              - generic [ref=e301]: 「네 집안과 네 나라가 내 앞에서 영원히 튼튼하게 서…」
              - generic [ref=e302]: 아직 걸어보지 않은 길
              - generic [ref=e304]: 0%
            - button "열왕기 상권 · 아직 걸어보지 않은 길 · 0%" [ref=e305] [cursor=pointer]:
              - generic [ref=e311]: 열왕기 상권
              - generic [ref=e312]: 「주님께서 하느님이시라면 그분을 따르고, 바알이 하느…」
              - generic [ref=e313]: 아직 걸어보지 않은 길
              - generic [ref=e315]: 0%
            - button "열왕기 하권 · 아직 걸어보지 않은 길 · 0%" [ref=e316] [cursor=pointer]:
              - generic [ref=e322]: 열왕기 하권
              - generic [ref=e323]: 「주님께서는 당신의 종 모든 예언자들을 통하여 이르시…」
              - generic [ref=e324]: 아직 걸어보지 않은 길
              - generic [ref=e326]: 0%
            - button "역대기 상권 · 아직 걸어보지 않은 길 · 0%" [ref=e327] [cursor=pointer]:
              - generic [ref=e333]: 역대기 상권
              - generic [ref=e334]: 「주님께 감사하여라, 그분은 좋으신 분, 주님의 자애…」
              - generic [ref=e335]: 아직 걸어보지 않은 길
              - generic [ref=e337]: 0%
            - button "역대기 하권 · 아직 걸어보지 않은 길 · 0%" [ref=e338] [cursor=pointer]:
              - generic [ref=e344]: 역대기 하권
              - generic [ref=e345]: 「내 이름으로 불리는 내 백성이 스스로 낮추어 기도하…」
              - generic [ref=e346]: 아직 걸어보지 않은 길
              - generic [ref=e348]: 0%
            - button "에즈라기 · 아직 걸어보지 않은 길 · 0%" [ref=e349] [cursor=pointer]:
              - generic [ref=e355]: 에즈라기
              - generic [ref=e356]: 「주 이스라엘의 하느님, 당신께서는 의로우십니다」
              - generic [ref=e357]: 아직 걸어보지 않은 길
              - generic [ref=e359]: 0%
            - button "느헤미야기 · 아직 걸어보지 않은 길 · 0%" [ref=e360] [cursor=pointer]:
              - generic [ref=e366]: 느헤미야기
              - generic [ref=e367]: 「주님 안에서 기뻐하는 것이 여러분의 힘입니다」
              - generic [ref=e368]: 아직 걸어보지 않은 길
              - generic [ref=e370]: 0%
            - button "토빗기 · 아직 걸어보지 않은 길 · 0%" [ref=e371] [cursor=pointer]:
              - generic [ref=e377]: 토빗기
              - generic [ref=e378]: 「네가 싫어하는 일을 아무에게도 하지 마라」
              - generic [ref=e379]: 아직 걸어보지 않은 길
              - generic [ref=e381]: 0%
            - button "유딧기 · 아직 걸어보지 않은 길 · 0%" [ref=e382] [cursor=pointer]:
              - generic [ref=e388]: 유딧기
              - generic [ref=e389]: 「당신께서는 약한 이들의 하느님이시며 보잘것없는 이들…」
              - generic [ref=e390]: 아직 걸어보지 않은 길
              - generic [ref=e392]: 0%
            - button "에스테르기 · 아직 걸어보지 않은 길 · 0%" [ref=e393] [cursor=pointer]:
              - generic [ref=e399]: 에스테르기
              - generic [ref=e400]: 「내가 죽어야 한다면 죽겠습니다」
              - generic [ref=e401]: 아직 걸어보지 않은 길
              - generic [ref=e403]: 0%
            - button "마카베오기 상권 · 아직 걸어보지 않은 길 · 0%" [ref=e404] [cursor=pointer]:
              - generic [ref=e410]: 마카베오기 상권
              - generic [ref=e411]: 「하늘에 계신 분께서는 많은 수로 구원하시든 적은 수…」
              - generic [ref=e412]: 아직 걸어보지 않은 길
              - generic [ref=e414]: 0%
            - button "마카베오기 하권 · 아직 걸어보지 않은 길 · 0%" [ref=e415] [cursor=pointer]:
              - generic [ref=e421]: 마카베오기 하권
              - generic [ref=e422]: 「하늘에 계신 분께서 너희에게 자비를 베푸시어 너희를…」
              - generic [ref=e423]: 아직 걸어보지 않은 길
              - generic [ref=e425]: 0%
            - button "욥기 · 아직 걸어보지 않은 길 · 0%" [ref=e426] [cursor=pointer]:
              - generic [ref=e432]: 욥기
              - generic [ref=e433]: 「주님께서 주셨다가 주님께서 가져가시니 주님의 이름은…」
              - generic [ref=e434]: 아직 걸어보지 않은 길
              - generic [ref=e436]: 0%
            - button "시편 · 아직 걸어보지 않은 길 · 0%" [ref=e437] [cursor=pointer]:
              - generic [ref=e443]: 시편
              - generic [ref=e444]: 「주님은 나의 목자, 나는 아쉬울 것 없어라」
              - generic [ref=e445]: 아직 걸어보지 않은 길
              - generic [ref=e447]: 0%
            - button "잠언 · 아직 걸어보지 않은 길 · 0%" [ref=e448] [cursor=pointer]:
              - generic [ref=e454]: 잠언
              - generic [ref=e455]: 「주님을 경외함은 지식의 근본이다」
              - generic [ref=e456]: 아직 걸어보지 않은 길
              - generic [ref=e458]: 0%
            - button "코헬렛 · 아직 걸어보지 않은 길 · 0%" [ref=e459] [cursor=pointer]:
              - generic [ref=e465]: 코헬렛
              - generic [ref=e466]: 「허무로다, 허무! 코헬렛이 말한다. 허무로다, 허무…」
              - generic [ref=e467]: 아직 걸어보지 않은 길
              - generic [ref=e469]: 0%
            - button "아가 · 아직 걸어보지 않은 길 · 0%" [ref=e470] [cursor=pointer]:
              - generic [ref=e476]: 아가
              - generic [ref=e477]: 「사랑은 죽음처럼 강하고 열정은 저승처럼 거세다」
              - generic [ref=e478]: 아직 걸어보지 않은 길
              - generic [ref=e480]: 0%
            - button "지혜서 · 아직 걸어보지 않은 길 · 0%" [ref=e481] [cursor=pointer]:
              - generic [ref=e487]: 지혜서
              - generic [ref=e488]: 「의인들의 영혼은 하느님의 손안에 있어 어떠한 고통도…」
              - generic [ref=e489]: 아직 걸어보지 않은 길
              - generic [ref=e491]: 0%
            - button "집회서 · 아직 걸어보지 않은 길 · 0%" [ref=e492] [cursor=pointer]:
              - generic [ref=e498]: 집회서
              - generic [ref=e499]: 「모든 지혜는 주님에게서 오며 영원히 그분과 함께 있…」
              - generic [ref=e500]: 아직 걸어보지 않은 길
              - generic [ref=e502]: 0%
            - button "이사야서 · 아직 걸어보지 않은 길 · 0%" [ref=e503] [cursor=pointer]:
              - generic [ref=e509]: 이사야서
              - generic [ref=e510]: 「보아라, 젊은 여인이 잉태하여 아들을 낳고 그 이름…」
              - generic [ref=e511]: 아직 걸어보지 않은 길
              - generic [ref=e513]: 0%
            - button "예레미야서 · 아직 걸어보지 않은 길 · 0%" [ref=e514] [cursor=pointer]:
              - generic [ref=e520]: 예레미야서
              - generic [ref=e521]: 「내가 너를 모태에서 빚기 전에 이미 알았고, 네가 …」
              - generic [ref=e522]: 아직 걸어보지 않은 길
              - generic [ref=e524]: 0%
            - button "애가 · 아직 걸어보지 않은 길 · 0%" [ref=e525] [cursor=pointer]:
              - generic [ref=e531]: 애가
              - generic [ref=e532]: 「주님의 자애는 다함이 없고 그분의 자비는 끝이 없기…」
              - generic [ref=e533]: 아직 걸어보지 않은 길
              - generic [ref=e535]: 0%
            - button "바룩서 · 아직 걸어보지 않은 길 · 0%" [ref=e536] [cursor=pointer]:
              - generic [ref=e542]: 바룩서
              - generic [ref=e543]: 「이스라엘아, 우리는 행복하다. 하느님 마음에 드는 …」
              - generic [ref=e544]: 아직 걸어보지 않은 길
              - generic [ref=e546]: 0%
            - button "에제키엘서 · 아직 걸어보지 않은 길 · 0%" [ref=e547] [cursor=pointer]:
              - generic [ref=e553]: 에제키엘서
              - generic [ref=e554]: 「나는 너희에게 새 마음을 주고 너희 안에 새 영을 …」
              - generic [ref=e555]: 아직 걸어보지 않은 길
              - generic [ref=e557]: 0%
            - button "다니엘서 · 아직 걸어보지 않은 길 · 0%" [ref=e558] [cursor=pointer]:
              - generic [ref=e564]: 다니엘서
              - generic [ref=e565]: 「지혜로운 이들은 창공의 빛처럼 빛나고, 많은 이를 …」
              - generic [ref=e566]: 아직 걸어보지 않은 길
              - generic [ref=e568]: 0%
            - button "호세아서 · 아직 걸어보지 않은 길 · 0%" [ref=e569] [cursor=pointer]:
              - generic [ref=e575]: 호세아서
              - generic [ref=e576]: 「내가 바라는 것은 희생 제물이 아니라 신의요, 번제…」
              - generic [ref=e577]: 아직 걸어보지 않은 길
              - generic [ref=e579]: 0%
            - button "요엘서 · 아직 걸어보지 않은 길 · 0%" [ref=e580] [cursor=pointer]:
              - generic [ref=e586]: 요엘서
              - generic [ref=e587]: 「옷이 아니라 너희 마음을 찢어라」
              - generic [ref=e588]: 아직 걸어보지 않은 길
              - generic [ref=e590]: 0%
            - button "아모스서 · 아직 걸어보지 않은 길 · 0%" [ref=e591] [cursor=pointer]:
              - generic [ref=e597]: 아모스서
              - generic [ref=e598]: 「공정이 물처럼 흐르게 하고 정의가 강물처럼 흐르게 …」
              - generic [ref=e599]: 아직 걸어보지 않은 길
              - generic [ref=e601]: 0%
            - button "오바드야서 · 아직 걸어보지 않은 길 · 0%" [ref=e602] [cursor=pointer]:
              - generic [ref=e608]: 오바드야서
              - generic [ref=e609]: 「주님의 날이 모든 민족들에게 가까이 다가왔다」
              - generic [ref=e610]: 아직 걸어보지 않은 길
              - generic [ref=e612]: 0%
            - button "요나서 · 아직 걸어보지 않은 길 · 0%" [ref=e613] [cursor=pointer]:
              - generic [ref=e619]: 요나서
              - generic [ref=e620]: 「구원은 주님의 것입니다」
              - generic [ref=e621]: 아직 걸어보지 않은 길
              - generic [ref=e623]: 0%
            - button "미카서 · 아직 걸어보지 않은 길 · 0%" [ref=e624] [cursor=pointer]:
              - generic [ref=e630]: 미카서
              - generic [ref=e631]: 「주님께서 너에게 요구하시는 것이 무엇이냐? 공정을 …」
              - generic [ref=e632]: 아직 걸어보지 않은 길
              - generic [ref=e634]: 0%
            - button "나훔서 · 아직 걸어보지 않은 길 · 0%" [ref=e635] [cursor=pointer]:
              - generic [ref=e641]: 나훔서
              - generic [ref=e642]: 「주님께서는 좋으신 분, 환난의 날에 피난처가 되시며…」
              - generic [ref=e643]: 아직 걸어보지 않은 길
              - generic [ref=e645]: 0%
            - button "하바쿡서 · 아직 걸어보지 않은 길 · 0%" [ref=e646] [cursor=pointer]:
              - generic [ref=e652]: 하바쿡서
              - generic [ref=e653]: 「의인은 성실함으로 살 것이다」
              - generic [ref=e654]: 아직 걸어보지 않은 길
              - generic [ref=e656]: 0%
            - button "스바니야서 · 아직 걸어보지 않은 길 · 0%" [ref=e657] [cursor=pointer]:
              - generic [ref=e663]: 스바니야서
              - generic [ref=e664]: 「주 너의 하느님, 그분은 네 한가운데에 계신 승리의…」
              - generic [ref=e665]: 아직 걸어보지 않은 길
              - generic [ref=e667]: 0%
            - button "하까이서 · 아직 걸어보지 않은 길 · 0%" [ref=e668] [cursor=pointer]:
              - generic [ref=e674]: 하까이서
              - generic [ref=e675]: 「이 집의 나중 영광이 이전 영광보다 클 것이다」
              - generic [ref=e676]: 아직 걸어보지 않은 길
              - generic [ref=e678]: 0%
            - button "즈카르야서 · 아직 걸어보지 않은 길 · 0%" [ref=e679] [cursor=pointer]:
              - generic [ref=e685]: 즈카르야서
              - generic [ref=e686]: 「무력으로도 아니고 힘으로도 아니며 오직 나의 영으로…」
              - generic [ref=e687]: 아직 걸어보지 않은 길
              - generic [ref=e689]: 0%
            - button "말라키서 · 아직 걸어보지 않은 길 · 0%" [ref=e690] [cursor=pointer]:
              - generic [ref=e696]: 말라키서
              - generic [ref=e697]: 「해 뜨는 곳에서 해 지는 곳까지 내 이름이 민족들 …」
              - generic [ref=e698]: 아직 걸어보지 않은 길
              - generic [ref=e700]: 0%
            - button "마태오 복음서 · 아직 걸어보지 않은 길 · 0%" [ref=e701] [cursor=pointer]:
              - generic [ref=e707]: 마태오 복음서
              - generic [ref=e708]: 「보라, 내가 세상 끝 날까지 언제나 너희와 함께 있…」
              - generic [ref=e709]: 아직 걸어보지 않은 길
              - generic [ref=e711]: 0%
            - button "마르코 복음서 · 아직 걸어보지 않은 길 · 0%" [ref=e712] [cursor=pointer]:
              - generic [ref=e718]: 마르코 복음서
              - generic [ref=e719]: 「때가 차서 하느님의 나라가 가까이 왔다. 회개하고 …」
              - generic [ref=e720]: 아직 걸어보지 않은 길
              - generic [ref=e722]: 0%
            - button "루카 복음서 · 아직 걸어보지 않은 길 · 0%" [ref=e723] [cursor=pointer]:
              - generic [ref=e729]: 루카 복음서
              - generic [ref=e730]: 「사람의 아들은 잃은 이들을 찾아 구원하러 왔다」
              - generic [ref=e731]: 아직 걸어보지 않은 길
              - generic [ref=e733]: 0%
            - button "요한 복음서 · 아직 걸어보지 않은 길 · 0%" [ref=e734] [cursor=pointer]:
              - generic [ref=e740]: 요한 복음서
              - generic [ref=e741]: 「한처음에 말씀이 계셨다. 말씀은 하느님과 함께 계셨…」
              - generic [ref=e742]: 아직 걸어보지 않은 길
              - generic [ref=e744]: 0%
            - button "사도행전 · 아직 걸어보지 않은 길 · 0%" [ref=e745] [cursor=pointer]:
              - generic [ref=e751]: 사도행전
              - generic [ref=e752]: 「성령께서 너희에게 내리시면 너희는 힘을 받아, 예루…」
              - generic [ref=e753]: 아직 걸어보지 않은 길
              - generic [ref=e755]: 0%
            - button "로마 신자들에게 보낸 서간 · 아직 걸어보지 않은 길 · 0%" [ref=e756] [cursor=pointer]:
              - generic [ref=e762]: 로마 신자들에게 보낸 서간
              - generic [ref=e763]: 「의인은 믿음으로 살 것이다」
              - generic [ref=e764]: 아직 걸어보지 않은 길
              - generic [ref=e766]: 0%
            - button "코린토 신자들에게 보낸 첫째 서간 · 아직 걸어보지 않은 길 · 0%" [ref=e767] [cursor=pointer]:
              - generic [ref=e773]: 코린토 신자들에게 보낸 첫째 서간
              - generic [ref=e774]: 「그러므로 믿음과 희망과 사랑 이 세 가지는 계속됩니…」
              - generic [ref=e775]: 아직 걸어보지 않은 길
              - generic [ref=e777]: 0%
            - button "코린토 신자들에게 보낸 둘째 서간 · 아직 걸어보지 않은 길 · 0%" [ref=e778] [cursor=pointer]:
              - generic [ref=e784]: 코린토 신자들에게 보낸 둘째 서간
              - generic [ref=e785]: 「나는 약할 때에 강합니다」
              - generic [ref=e786]: 아직 걸어보지 않은 길
              - generic [ref=e788]: 0%
            - button "갈라티아 신자들에게 보낸 서간 · 아직 걸어보지 않은 길 · 0%" [ref=e789] [cursor=pointer]:
              - generic [ref=e795]: 갈라티아 신자들에게 보낸 서간
              - generic [ref=e796]: 「이제는 내가 사는 것이 아니라 그리스도께서 내 안에…」
              - generic [ref=e797]: 아직 걸어보지 않은 길
              - generic [ref=e799]: 0%
            - button "에페소 신자들에게 보낸 서간 · 아직 걸어보지 않은 길 · 0%" [ref=e800] [cursor=pointer]:
              - generic [ref=e806]: 에페소 신자들에게 보낸 서간
              - generic [ref=e807]: 「주님도 한 분이시고 믿음도 하나이며 세례도 하나이고…」
              - generic [ref=e808]: 아직 걸어보지 않은 길
              - generic [ref=e810]: 0%
            - button "필리피 신자들에게 보낸 서간 · 아직 걸어보지 않은 길 · 0%" [ref=e811] [cursor=pointer]:
              - generic [ref=e817]: 필리피 신자들에게 보낸 서간
              - generic [ref=e818]: 「나에게 힘을 주시는 분 안에서 나는 모든 것을 할 …」
              - generic [ref=e819]: 아직 걸어보지 않은 길
              - generic [ref=e821]: 0%
            - button "콜로새 신자들에게 보낸 서간 · 아직 걸어보지 않은 길 · 0%" [ref=e822] [cursor=pointer]:
              - generic [ref=e828]: 콜로새 신자들에게 보낸 서간
              - generic [ref=e829]: 「그분은 보이지 않는 하느님의 모상이시며 모든 피조물…」
              - generic [ref=e830]: 아직 걸어보지 않은 길
              - generic [ref=e832]: 0%
            - button "테살로니카 신자들에게 보낸 첫째 서간 · 아직 걸어보지 않은 길 · 0%" [ref=e833] [cursor=pointer]:
              - generic [ref=e839]: 테살로니카 신자들에게 보낸 첫째 서간
              - generic [ref=e840]: 「언제나 기뻐하십시오. 끊임없이 기도하십시오. 모든 …」
              - generic [ref=e841]: 아직 걸어보지 않은 길
              - generic [ref=e843]: 0%
            - button "테살로니카 신자들에게 보낸 둘째 서간 · 아직 걸어보지 않은 길 · 0%" [ref=e844] [cursor=pointer]:
              - generic [ref=e850]: 테살로니카 신자들에게 보낸 둘째 서간
              - generic [ref=e851]: 「일하기 싫어하는 자는 먹지도 마라」
              - generic [ref=e852]: 아직 걸어보지 않은 길
              - generic [ref=e854]: 0%
            - button "티모테오에게 보낸 첫째 서간 · 아직 걸어보지 않은 길 · 0%" [ref=e855] [cursor=pointer]:
              - generic [ref=e861]: 티모테오에게 보낸 첫째 서간
              - generic [ref=e862]: 「돈을 사랑하는 것이 모든 악의 뿌리입니다」
              - generic [ref=e863]: 아직 걸어보지 않은 길
              - generic [ref=e865]: 0%
            - button "티모테오에게 보낸 둘째 서간 · 아직 걸어보지 않은 길 · 0%" [ref=e866] [cursor=pointer]:
              - generic [ref=e872]: 티모테오에게 보낸 둘째 서간
              - generic [ref=e873]: 「나는 훌륭히 싸웠고 달릴 길을 다 달렸으며 믿음을 …」
              - generic [ref=e874]: 아직 걸어보지 않은 길
              - generic [ref=e876]: 0%
            - button "티토에게 보낸 서간 · 아직 걸어보지 않은 길 · 0%" [ref=e877] [cursor=pointer]:
              - generic [ref=e883]: 티토에게 보낸 서간
              - generic [ref=e884]: 「우리 구원자 하느님의 호의와 인간 사랑이 나타나자,…」
              - generic [ref=e885]: 아직 걸어보지 않은 길
              - generic [ref=e887]: 0%
            - button "필레몬에게 보낸 서간 · 아직 걸어보지 않은 길 · 0%" [ref=e888] [cursor=pointer]:
              - generic [ref=e894]: 필레몬에게 보낸 서간
              - generic [ref=e895]: 「그를 이제는 종이 아니라 종 이상으로, 곧 사랑하는…」
              - generic [ref=e896]: 아직 걸어보지 않은 길
              - generic [ref=e898]: 0%
            - button "히브리인들에게 보낸 서간 · 아직 걸어보지 않은 길 · 0%" [ref=e899] [cursor=pointer]:
              - generic [ref=e905]: 히브리인들에게 보낸 서간
              - generic [ref=e906]: 「믿음은 우리가 바라는 것들의 보증이며 보이지 않는 …」
              - generic [ref=e907]: 아직 걸어보지 않은 길
              - generic [ref=e909]: 0%
            - button "야고보 서간 · 아직 걸어보지 않은 길 · 0%" [ref=e910] [cursor=pointer]:
              - generic [ref=e916]: 야고보 서간
              - generic [ref=e917]: 「실천이 없는 믿음은 죽은 것입니다」
              - generic [ref=e918]: 아직 걸어보지 않은 길
              - generic [ref=e920]: 0%
            - button "베드로의 첫째 서간 · 아직 걸어보지 않은 길 · 0%" [ref=e921] [cursor=pointer]:
              - generic [ref=e927]: 베드로의 첫째 서간
              - generic [ref=e928]: 「여러분은 선택된 겨레이고 임금의 사제단이며 거룩한 …」
              - generic [ref=e929]: 아직 걸어보지 않은 길
              - generic [ref=e931]: 0%
            - button "베드로의 둘째 서간 · 아직 걸어보지 않은 길 · 0%" [ref=e932] [cursor=pointer]:
              - generic [ref=e938]: 베드로의 둘째 서간
              - generic [ref=e939]: 「주님께는 하루가 천 년 같고 천 년이 하루 같습니다」
              - generic [ref=e940]: 아직 걸어보지 않은 길
              - generic [ref=e942]: 0%
            - button "요한의 첫째 서간 · 아직 걸어보지 않은 길 · 0%" [ref=e943] [cursor=pointer]:
              - generic [ref=e949]: 요한의 첫째 서간
              - generic [ref=e950]: 「하느님은 사랑이십니다」
              - generic [ref=e951]: 아직 걸어보지 않은 길
              - generic [ref=e953]: 0%
            - button "요한의 둘째 서간 · 아직 걸어보지 않은 길 · 0%" [ref=e954] [cursor=pointer]:
              - generic [ref=e960]: 요한의 둘째 서간
              - generic [ref=e961]: 「우리는 서로 사랑해야 합니다」
              - generic [ref=e962]: 아직 걸어보지 않은 길
              - generic [ref=e964]: 0%
            - button "요한의 셋째 서간 · 아직 걸어보지 않은 길 · 0%" [ref=e965] [cursor=pointer]:
              - generic [ref=e971]: 요한의 셋째 서간
              - generic [ref=e972]: 「진리 안에서 살아간다는 소식을 듣는 것보다 나에게 …」
              - generic [ref=e973]: 아직 걸어보지 않은 길
              - generic [ref=e975]: 0%
            - button "유다 서간 · 아직 걸어보지 않은 길 · 0%" [ref=e976] [cursor=pointer]:
              - generic [ref=e982]: 유다 서간
              - generic [ref=e983]: 「성도들에게 단 한 번 전해진 믿음을 위하여 싸우십시…」
              - generic [ref=e984]: 아직 걸어보지 않은 길
              - generic [ref=e986]: 0%
            - button "요한 묵시록 · 아직 걸어보지 않은 길 · 0%" [ref=e987] [cursor=pointer]:
              - generic [ref=e993]: 요한 묵시록
              - generic [ref=e994]: 「나는 알파이며 오메가이고 처음이며 마지막이며 시작이…」
              - generic [ref=e995]: 아직 걸어보지 않은 길
              - generic [ref=e997]: 0%
        - generic [ref=e998]:
          - heading "안내" [level=3] [ref=e999]
          - paragraph [ref=e1000]: · 완료 기준은 이 기기에 기록된 장 단위 읽음입니다 (계획 삭제와 무관). · 연대기 증표는 앱의 12시대 범위에 포함된 장들을 모두 읽었을 때 수여됩니다. · 증표를 누르면 문장·완료일·횟수를 보고, 마음에 남는 문장을 공유할 수 있습니다.
    - dialog "말씀의 길 완료" [ref=e1001]:
      - generic [ref=e1003]:
        - img "통독 계획 완주 인증서 미리보기" [ref=e1004]
        - paragraph [ref=e1005]: "통독 계획 완주 인증서 · 발급 순번 #1 · 1회차 · LOGOS-2026-0001"
        - generic [ref=e1006]:
          - paragraph [ref=e1007]: 버튼 하나로 공유하거나 저장할 수 있습니다. 공유가 안 되는 기기에서는 바로 저장됩니다.
          - generic [ref=e1008]:
            - button "공유·저장" [ref=e1009] [cursor=pointer]
            - button "삭제" [ref=e1010] [cursor=pointer]
            - button "닫기" [ref=e1011] [cursor=pointer]
    - navigation "주요 메뉴" [ref=e1012]:
      - button "말씀" [ref=e1013] [cursor=pointer]
      - button "말씀의 길" [ref=e1017] [cursor=pointer]
      - button "노트" [ref=e1021] [cursor=pointer]
      - button "인증" [ref=e1025] [cursor=pointer]
      - button "통계" [ref=e1029] [cursor=pointer]
      - button "사용방법" [ref=e1033] [cursor=pointer]
      - button "설정" [ref=e1037] [cursor=pointer]
      - text: "\x02"
  - generic: "말씀의 길 완료 완독 인증 · 발급 순번 #1"
```

# Test source

```ts
  1  | 'use strict';
  2  | /**
  3  |  * 인증서 이미지 연결 E2E: 증표 → 인증서 발급 → 미리보기(PNG) → 저장 → 삭제 확인.
  4  |  * 86개 증표 전부 디자인 이미지 규격이 있어 이미지 인증서로 발급됩니다.
  5  |  * (v93 재구축: 권별 73권도 제자리 규격으로 이미지 합성, 인증서 모달은 공유·저장·삭제·닫기)
  6  |  */
  7  | const { test, expect } = require('@playwright/test');
  8  | 
  9  | const AWARD = { count: 1, firstAt: '2026-11-30T09:00:00.000Z', lastAt: '2026-11-30T09:00:00.000Z' };
  10 | const PNG = /^data:image\/png;base64,/;
  11 | 
  12 | test.describe('말씀의 길 인증서 이미지 연결', () => {
  13 |   test.beforeEach(async ({ page }) => {
  14 |     await page.setViewportSize({ width: 390, height: 844 });
  15 |     await page.addInitScript(() => {
  16 |       if (sessionStorage.getItem('__certSeeded')) return;
  17 |       sessionStorage.setItem('__certSeeded', '1');
  18 |       const midnight = new Date(); midnight.setHours(24, 0, 0, 0);
  19 |       localStorage.setItem('onboardHideUntil_v1', String(midnight.getTime()));
  20 |       localStorage.setItem('badgeCertificateName', '김요한');
  21 |       localStorage.setItem('badgeCertificateBaptismName', '요한');
  22 |       const award = { count: 1, firstAt: '2026-11-30T09:00:00.000Z', lastAt: '2026-11-30T09:00:00.000Z' };
  23 |       localStorage.setItem('badgeAwards_v1', JSON.stringify({
  24 |         plans: Object.assign({ lastPlan: { id: 'p1', name: '새해 통독', start: '2026-01-01' } }, award),
  25 |         book_0: award,
  26 |       }));
  27 |       // 권별 인증서는 통독 기록 기준으로 발급한다. 창세기 50장을 모두 읽은 것으로 심는다.
  28 |       const genesisRead = {};
  29 |       for (let c = 1; c <= 50; c++) genesisRead['0:' + c] = true;
  30 |       localStorage.setItem('chapterRead_v1', JSON.stringify(genesisRead));
  31 |     });
  32 |     await page.goto('/', { waitUntil: 'domcontentloaded' });
  33 |   });
  34 | 
  35 |   test('증표 상세에서 발급한 인증서가 PNG로 저장된다', async ({ page }) => {
  36 |     await page.evaluate(() => { view('badges'); openBadgeDetail('plans'); });
  37 | 
  38 |     await page.locator('#badgeIssueCertBtn').click();
  39 |     const preview = page.locator('#badgeCertificatePreview');
  40 |     await expect(preview).toHaveAttribute('src', PNG);
  41 |     await expect(preview).toHaveAttribute('data-source', 'image'); // 디자인 이미지로 교체됨
  42 |     const size = await preview.evaluate(async img => { await img.decode(); return [img.naturalWidth, img.naturalHeight]; });
  43 |     expect(size).toEqual([800, 800]);
  44 | 
  45 |     const [download] = await Promise.all([
> 46 |       page.waitForEvent('download'),
     |            ^ Error: page.waitForEvent: Test timeout of 30000ms exceeded.
  47 |       page.locator('#badgeShareSaveBtn').click(),
  48 |     ]);
  49 |     expect(download.suggestedFilename()).toMatch(/^logos-.*\.png$/);
  50 |   });
  51 | 
  52 |   test('권별 증표도 이미지 인증서로 발급된다 (제자리 규격)', async ({ page }) => {
  53 |     await page.evaluate(() => { view('badges'); openBadgeDetail('book_0'); });
  54 |     await page.locator('#badgeIssueCertBtn').click();
  55 |     const preview = page.locator('#badgeCertificatePreview');
  56 |     await expect(preview).toHaveAttribute('src', PNG);
  57 |     await expect(preview).toHaveAttribute('data-source', 'image'); // 권별도 제자리 규격으로 이미지 합성
  58 |     const size = await preview.evaluate(async img => { await img.decode(); return [img.naturalWidth, img.naturalHeight]; });
  59 |     expect(size).toEqual([800, 800]);
  60 |   });
  61 | 
  62 |   test('인증서 모달에서 삭제는 확인 절차를 거친다', async ({ page }) => {
  63 |     await page.evaluate(() => { view('badges'); openBadgeDetail('plans'); });
  64 |     await page.locator('#badgeIssueCertBtn').click();
  65 |     await expect(page.locator('#badgeModalCertPanel')).toBeVisible();
  66 |     await expect(page.locator('#badgeDeleteCertBtn')).toBeVisible();
  67 | 
  68 |     // 삭제 버튼 → 확인 박스가 뜨고, 취소하면 모달이 그대로 남는다.
  69 |     await page.locator('#badgeDeleteCertBtn').click();
  70 |     await expect(page.locator('#badgeDeleteConfirm')).toBeVisible();
  71 |     await page.locator('#badgeDeleteCancelBtn').click();
  72 |     await expect(page.locator('#badgeDeleteConfirm')).toBeHidden();
  73 |     await expect(page.locator('#badgeModalCertPanel')).toBeVisible();
  74 | 
  75 |     // 삭제 확인 → 모달이 닫히고 인증서함에서 해당 기록이 사라진다.
  76 |     await page.locator('#badgeDeleteCertBtn').click();
  77 |     await page.locator('#badgeDeleteConfirmBtn').click();
  78 |     await expect(page.locator('#badgeModal')).toBeHidden();
  79 |   });
  80 | });
  81 | 
```