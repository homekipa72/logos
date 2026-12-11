'use strict';
// Logos 브랜드 로고 v2 전체 적용 — 기준 c5ee972(axe 적용 뒤), CACHE v130-logos-v2-brand.
// v2 원본(~/workspace/your_files/logos-brand/)에서 만든 파일이 제자리에 있고,
// 크기가 맞는지, HTML·CSS·sw.js 연결이 맞는지 확인한다.
// 온보딩 모달(#onboardModal)은 9단계에서 삭제된 상태라 적용 대상이 아니다.
// (삭제 자체는 test/pilgrim-create.test.js와 test/malssumgil-step9-plan-restore.test.js가
//  이미 단언한다. 여기서도 v2 적용이 모달을 되살리지 않았는지 확인한다.)
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const css = require('./css-all').readCss();
const sw = read('sw.js');
const manifest = JSON.parse(read('manifest.webmanifest'));
const pkg = read('package.json');

function pngSize(file) {
  const buf = fs.readFileSync(path.join(root, file));
  assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', file + '는 PNG여야 한다');
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

// --- 1) 아이콘 파일과 크기 ---
assert.deepEqual(pngSize('icons/icon-192.png'), { width: 192, height: 192 });
assert.deepEqual(pngSize('icons/icon-512.png'), { width: 512, height: 512 });
assert.deepEqual(pngSize('icons/icon-maskable-512.png'), { width: 512, height: 512 });
assert.deepEqual(pngSize('icons/apple-touch-icon.png'), { width: 180, height: 180 });
assert.deepEqual(pngSize('icons/og-image.png'), { width: 1200, height: 630 });
assert.deepEqual(pngSize('icons/home-banner.png'), { width: 2736, height: 350 });
assert.deepEqual(pngSize('icons/malssumgil-emblem.png'), { width: 524, height: 1172 });
const mark = pngSize('icons/logos-mark.png');
assert.ok(mark.width === 384 && mark.height === 335, 'logos-mark는 심볼 크롭(758x662)을 384px로 줄인 투명 PNG여야 한다');

// --- 2) icon.svg는 v173 상징(금빛 아치·십자가·언덕·길) 평면 벡터본 ---
// v2 PNG 아이콘과 같은 구성이다. 옛 남색 배경(#172b43) 십자가+책 아이콘이 아니다.
const svg = read('icons/icon.svg');
assert.ok(svg.includes('#FDFBF5'), 'icon.svg 배경은 크림색 #FDFBF5');
assert.ok(!svg.includes('#172b43'), 'icon.svg에 옛 남색 배경이 남아 있으면 안 된다');
assert.ok(svg.includes('#E9A90B'), 'icon.svg에 금색 #E9A90B이 있어야 한다');
assert.ok(svg.includes('M104 270.2'), 'icon.svg에 금빛 아치가 있어야 한다');
assert.ok(svg.includes('x="248"'), 'icon.svg에 십자가 세로 막대가 있어야 한다');
assert.ok(!svg.includes('M96 392'), 'icon.svg에 옛 물결선 경로가 남아 있으면 안 된다');

// --- 3) manifest 아이콘 목록은 그대로 (파일 교체만) ---
assert.deepEqual(
  manifest.icons.map((i) => i.src),
  ['/icons/icon-192.png', '/icons/icon-512.png', '/icons/icon-maskable-512.png', '/icons/icon.svg'],
  'manifest 아이콘 목록은 바뀌지 않아야 한다',
);

// --- 4) HTML 연결 ---
assert.ok(html.includes('<meta property="og:image" content="/icons/og-image.png">'), 'OG 이미지가 있어야 한다');
assert.ok(html.includes('<img class="brand-card-img" src="/icons/malssumgil-sidebar.webp"'), '사이드바 브랜드는 말씀의 길 이미지 카드이다 (v169)');
assert.ok(!html.includes('brand-text'), '옛 Logos 글자 브랜드는 남기지 않는다 (v169)');
assert.ok(html.includes('<img class="home-hero-signature" src="/icons/malssumgil-main-signature.webp"'), '히어로에 말씀의 길 시그니처 이미지가 있어야 한다 (v152)');
assert.ok(!html.includes('<svg class="home-hero-icon"'), '히어로 인라인 SVG는 v2 이미지로 교체되어야 한다');
assert.ok(!html.includes('home-hero-banner'), '히어로 배너는 시그니처와 중복이라 삭제됐다 (v152)');
// v150: 안내 상단은 세로 엠블럼 대신 가로형 웹 시그니처를 쓴다.
assert.ok(html.includes('<img class="guide-signature" src="/icons/malssumgil-signature.webp"'), '사용 안내에 웹 시그니처가 있어야 한다 (v150)');
assert.ok(!html.includes('guide-emblem'), '옛 세로 엠블럼 참조는 없다 (v150)');
assert.ok(!html.includes('onboardModal'), '온보딩 모달은 9단계에서 삭제된 상태 그대로여야 한다 (v2 적용이 되살리면 안 된다)');
assert.ok(!html.includes('js/onboarding.js'), 'onboarding.js 연결이 없어야 한다');
assert.ok(!fs.existsSync(path.join(root, 'js/onboarding.js')), 'js/onboarding.js 파일이 없어야 한다');

// --- 5) CSS ---
assert.ok(css.includes('.brand-card{background:#fdfbf5'), '브랜드 카드 규칙이 있어야 한다 (v169)');
assert.ok(css.includes('.home-hero-signature{width:100%;max-width:480px;height:auto'), '히어로 시그니처는 조금 줄인 크기로 비율 그대로 보여야 한다 (v155)');
assert.ok(!css.includes('.home-hero-banner'), '히어로 배너 규칙은 삭제됐다 (v152)');
assert.ok(css.includes('.guide-signature{display:block;width:100%;max-width:880px'), '가이드 시그니처 규칙이 있어야 한다 (v150)');

// --- 6) 캐시 버전과 SHELL ---
assert.match(sw, /CACHE_VERSION = 'v173-app-icon'/, 'CACHE_VERSION은 v137-map-cert-labels');
const shell = sw.slice(sw.indexOf('const SHELL = ['), sw.indexOf('];', sw.indexOf('const SHELL = [')));
for (const f of ['/icons/icon.svg', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/icon-maskable-512.png', '/icons/apple-touch-icon.png', '/icons/logos-mark.png', '/icons/malssumgil-sidebar.webp', '/icons/malssumgil-main-signature.webp', '/icons/malssumgil-signature.webp', '/icons/og-image.png']) {
  assert.ok(shell.includes(`'${f}'`), 'sw.js SHELL에 없어야 한다: ' + f);
}
assert.ok(read('scripts/run-tests.js').includes('test/logos-brand-v2.test.js'), '신규 테스트를 npm test 실행기 목록에 연결한다');

console.log('logos-brand-v2 tests: OK (icons, svg, manifest, html, css, cache)');
