'use strict';
/**
 * 인증서 이미지 연결 단위 테스트 (브라우저 없이 실행)
 * - 증표 86개 ↔ 이미지 86장이 1:1로 연결되고 실제 파일이 존재하는지
 * - 권별 이미지 폴더가 증표 범위(오경·역사서…)와 맞는지
 * - 값 칸 규격, 표시값 형식, 글자 크기 맞춤, 렌더러의 호출 순서
 */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

const ctx = vm.createContext({
  console,
  store: {},
  jget: (_k, fallback) => fallback,
  isPlainObj: v => !!v && typeof v === 'object' && !Array.isArray(v),
  document: { getElementById: () => null, querySelectorAll: () => [], addEventListener: () => {} },
  window: {},
});
['js/data.js', 'js/certificate-assets.js', 'js/badge-definitions.js', 'js/badge-progress.js', 'js/certificate-issue.js', 'js/certificate-vault.js', 'js/certificate-share.js'].forEach(f => vm.runInContext(read(f), ctx));
const run = code => vm.runInContext(code, ctx);

// 1) 증표 88개 ↔ 이미지 86장 (v177: 성경통독 40주간 2개는 이미지 없이 코드로 그리는 증서이다)
const defs = run('allBadgeDefs().map(d => ({ id: d.id, bookIndex: d.bookIndex, range: d.range }))');
assert.equal(defs.length, 88, '증표 정의는 권별 73 + 범위·최종 13 + 성경통독 40주간 2 = 88개여야 합니다.');
const program40Ids = ['weekly-master', 'program40-complete'];
program40Ids.forEach(id => assert.equal(run(`certificateImageKey('${id}')`), null, `${id}는 이미지 없이 코드로 그리는 증서여야 합니다.`));
const imageDefs = defs.filter(d => !program40Ids.includes(d.id));
assert.equal(imageDefs.length, 86, '이미지와 연결되는 증표는 86개여야 합니다.');
const keys = imageDefs.map(d => run(`certificateImageKey(${JSON.stringify(d.id)})`));
keys.forEach((k, i) => assert.ok(k, `이미지가 연결되지 않은 증표: ${imageDefs[i].id}`));
assert.equal(new Set(keys).size, 86, '서로 다른 증표가 같은 이미지를 가리키면 안 됩니다.');
const onDisk = [];
for (const dir of fs.readdirSync(path.join(root, 'certificates'))) {
  const dirPath = path.join(root, 'certificates', dir);
  if (!fs.statSync(dirPath).isDirectory()) continue; // certificates/README.md 같은 안내 파일은 건너뜁니다.
  for (const f of fs.readdirSync(dirPath)) {
    assert.ok(f.endsWith('.webp'), `webp가 아닌 파일: ${dir}/${f}`);
    onDisk.push(`${dir}/${f.slice(0, -5)}`);
  }
}
assert.equal(onDisk.length, 86, 'certificates/ 아래 이미지는 86장이어야 합니다.');
assert.equal(JSON.stringify([...keys].sort()), JSON.stringify([...onDisk].sort()), '연결 목록과 실제 파일이 일치해야 합니다.');

// 2) 권별 이미지 폴더 ↔ 증표 범위
const folderOf = { pentateuch: 'logos-books-pentateuch', history: 'logos-books-history', wisdom: 'logos-books-wisdom',
  prophets: 'logos-books-prophets', gospels: 'logos-books-gospels', acts: 'logos-books-acts',
  epistles: 'logos-books-letters', revelation: 'logos-books-revelation' };
for (const [id, folder] of Object.entries(folderOf)) {
  const def = defs.find(d => d.id === id);
  for (let bi = def.range[0]; bi <= def.range[1]; bi++) {
    assert.ok(run(`certificateImageKey('book_${bi}')`).startsWith(folder + '/'), `book_${bi}는 ${folder} 폴더여야 합니다.`);
  }
}
['all', 'plans'].forEach(id => assert.ok(run(`certificateImageKey('${id}')`).startsWith('logos-final-certificates/')));
assert.equal(run("certificateImageKey('nope')"), null);

// 3) URL 인코딩 (이미지 증서만; 성경통독 40주간 증서는 코드로 그린다)
for (const d of imageDefs) {
  const url = run(`certificateImageUrl(${JSON.stringify(d.id)})`);
  assert.ok(url.startsWith('/certificates/') && url.endsWith('.webp'));
  assert.equal(decodeURIComponent(url), '/certificates/' + run(`certificateImageKey(${JSON.stringify(d.id)})`) + '.webp');
  assert.ok(!/[가-힣 ]/.test(url), 'URL의 한글·공백은 인코딩되어야 합니다.');
}

// 4) 값 칸 규격 — 범위·최종 13종(CERT_IMAGE_LAYOUTS) + 권별 73권(CERT_BOOK_LAYOUTS)
const layouts = run('CERT_IMAGE_LAYOUTS');
const bookLayouts = run('CERT_BOOK_LAYOUTS');
const kinds = new Set(['name', 'date', 'period', 'no', 'planName', 'footer']);
function checkLayout(id, layout, keyId) {
  assert.ok(run(`certificateImageKey('${keyId}')`), `규격의 증표 id가 이미지와 연결되지 않음: ${id}`);
  for (const f of layout.fields) {
    assert.ok(kinds.has(f.kind), `알 수 없는 칸 종류: ${f.kind}`);
    const [x, y, w, h] = f.cover;
    assert.ok(x >= 0 && y >= 0 && x + w <= 1600 && y + h <= 1600, `${id}/${f.kind} cover가 이미지 밖입니다.`);
    assert.ok(f.maxW > 0 && f.size > 0 && /^#[0-9a-f]{6}$/i.test(f.ink));
    assert.ok(f.x >= x && f.x <= x + w && f.y >= y && f.y <= y + h, `${id}/${f.kind} 글자 기준점이 cover 안에 있어야 합니다.`);
  }
  const covers = layout.fields.map(f => f.cover);
  covers.forEach((a, i) => covers.slice(i + 1).forEach((b, j) => {
    const ox0 = Math.max(a[0], b[0]), oy0 = Math.max(a[1], b[1]);
    const ox1 = Math.min(a[0] + a[2], b[0] + b[2]), oy1 = Math.min(a[1] + a[3], b[1] + b[3]);
    if (ox0 >= ox1 || oy0 >= oy1) return;
    // 덮개끼리 겹치는 건 배경 여백에만 허용됩니다. 다른 칸의 글자 기준점을 덮으면 안 됩니다.
    const fa = layout.fields[i], fb = layout.fields[i + 1 + j];
    const inside = f => f.x >= ox0 && f.x <= ox1 && f.y >= oy0 && f.y <= oy1;
    assert.ok(!inside(fa) && !inside(fb), `${id}: 값 칸 덮개가 다른 칸의 글자를 덮습니다.`);
  }));
}
for (const [id, layout] of Object.entries(layouts)) checkLayout(id, layout, id);
for (const [id, layout] of Object.entries(bookLayouts)) checkLayout(id, layout, id);

// 5) 표시값
assert.equal(run("certificateDateText('2026-12-03','dot')"), '2026.12.03');
assert.equal(run("certificateDateText('2026-12-03','kr')"), '2026년 12월 3일');
assert.equal(run("certificateDateText('2026-01-01','dot')"), '2026.01.01', 'YYYY-MM-DD는 시간대와 무관하게 같은 날짜여야 합니다.');
assert.equal(run("certificateDateText('','dot')"), '');
assert.equal(run("certificatePeriodText('2026-01-05','2026-11-30','kr')"), '2026년 1월 ~ 11월 (11개월)');
assert.equal(run("certificatePeriodText('2025-11-05','2026-02-01','kr')"), '2025년 11월 ~ 2026년 2월 (4개월)');
assert.equal(run("certificatePeriodText('2026-01-01','2026-12-03','dot')"), '2026.01.01 ~ 2026.12.03');
assert.equal(run("certificatePeriodText('','2026-12-03','dot')"), '—');
const meta = { memberName: '김요한', baptismName: '요한', award: { lastAt: '2026-12-03T12:00:00.000Z' },
  certificateRecord: { certificateNo: 'LOG-B-GN-20261203-0007-A3F2-K', issuedAt: '2026-12-04T09:00:00.000Z', planName: '새해 통독', periodStart: '2026-01-01' } };
ctx.__meta = meta;
assert.equal(run("certificateFieldValue({kind:'name'},__meta)"), '김요한 요한');
assert.equal(run("certificateFieldValue({kind:'no'},__meta)"), 'LOG-B-GN-20261203-0007-A3F2-K');
assert.equal(run("certificateFieldValue({kind:'planName'},__meta)"), '새해 통독');
assert.equal(run("certificateFieldValue({kind:'planName'},{})"), '말씀의 길');
assert.equal(run("certificateFieldValue({kind:'footer',fmt:'dot'},__meta)"), 'LOGOS 말씀의 길 · 2026.12.04 발행');
assert.equal(run("certificateFieldValue({kind:'period',fmt:'dot'},__meta)").startsWith('2026.01.01 ~ '), true);
assert.equal(run("certificateFieldValue({kind:'name'},{memberName:'  이순 '})"), '이순');

// 6) 글자 크기 맞춤
const measure = (s, t) => t.length * s * 0.6;
ctx.__measure = measure;
assert.equal(run("certificateFitSize(__measure,'짧은',40,470)"), 40, '들어가면 줄이지 않습니다.');
const fitted = run("certificateFitSize(__measure,'LOG-B-GN-20261203-0007-A3F2-K',40,470)");
assert.ok(fitted < 40 && measure(fitted, 'LOG-B-GN-20261203-0007-A3F2-K') <= 470, '긴 인증번호는 칸 너비에 맞게 줄어야 합니다.');
assert.equal(run("certificateFitSize((s,t)=>9999,'x',40,100,0.5)"), 20, '최소 배율 아래로 줄이지 않습니다.');
assert.equal(JSON.stringify(run("certificateSplitNumber('LOG-P-PLAN-20261203-0008-B4C1-M')")), JSON.stringify(['LOG-P-PLAN-20261203', '0008-B4C1-M']));
assert.equal(JSON.stringify(run("certificateSplitNumber('LOGOS')")), JSON.stringify(['LOGOS']), '하이픈이 없으면 나누지 않습니다.');

// 7) 값 칸 규격: 86개 이미지 증표 전부 — 권별 73권은 권별 제자리 규격(공용 규격 폐기)
// (v177: 성경통독 40주간 2개는 이미지 없이 코드로 그려 규격이 없다)
imageDefs.forEach(d => assert.ok(run(`certificateImageLayout(${JSON.stringify(d.id)})`), `규격이 없는 증표: ${d.id}`));
const bookLayoutsList = [];
for (let bi = 0; bi < 73; bi++) {
  const l = run(`certificateImageLayout('book_${bi}')`);
  assert.ok(l, `book_${bi} 규격이 없습니다.`);
  assert.equal(JSON.stringify(l.fields.map(f => f.kind)), JSON.stringify(['name', 'date', 'no']), `book_${bi} 규격은 이름·날짜·인증번호 3칸입니다.`);
  bookLayoutsList.push(l);
}
assert.equal(new Set(bookLayoutsList.map(l => JSON.stringify(l))).size, 73, '권별 73권은 각각 다른 제자리 규격을 가져야 합니다.');
const bookLayout = run("certificateImageLayout('book_0')");
const rangeIds = ['pentateuch', 'history', 'wisdom', 'prophets', 'gospels', 'acts', 'epistles', 'revelation', 'chrono', 'ot', 'nt'];
const rangeLayouts = rangeIds.map(id => run(`certificateImageLayout('${id}')`));
rangeLayouts.forEach((l, i) => {
  assert.ok(l && l !== bookLayout, `${rangeIds[i]}는 범위별 규격을 가져야 합니다.`);
  assert.equal(JSON.stringify(l.fields.map(f => f.kind)), JSON.stringify(['name', 'date', 'no']));
});
assert.equal(new Set(rangeLayouts).size, 11, '범위 11종은 서로 다른 규격을 가져야 합니다.');
assert.equal(run("certificateImageLayout('all').fields.length"), 4, '최종 all 규격은 그대로여야 합니다.');
assert.equal(run("certificateImageLayout('plans').fields.length"), 6, '최종 plans 규격은 그대로여야 합니다.');
assert.equal(JSON.stringify(run("certificateImageLayout('all').fields[0].cover")), JSON.stringify([712, 1171, 485, 52]));
assert.equal(run("certificateImageLayout('nope')"), null);

// 8) 렌더러: 규격 없는 증표는 null, 규격 있는 증표는 칸마다 덮고 그림
function fakeCanvas() {
  const calls = [];
  let size = 40;
  const c2d = {
    calls,
    drawImage: (...a) => calls.push(['drawImage', a.length]),
    getImageData: (_x, _y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4).fill(20) }),
    measureText: t => ({ width: String(t).length * size * 0.6 }),
    fillRect: (...a) => calls.push(['fillRect', ...a]),
    fillText: (t, x, y) => calls.push(['fillText', t, x, y]),
    set fillStyle(v) { calls.push(['fillStyle', v]); },
    set font(v) { const m = /(\d+(?:\.\d+)?)px/.exec(v); if (m) size = Number(m[1]); calls.push(['font', v]); },
    set textAlign(v) {}, set textBaseline(v) {},
  };
  return { width: 0, height: 0, getContext: () => c2d, c2d };
}
const rctx = vm.createContext({
  console, window: {},
  Image: class { set src(v) { this._src = v; setTimeout(() => this.onload && this.onload(), 0); } },
  document: { createElement: () => fakeCanvas(), fonts: { ready: Promise.resolve() } },
});
['js/certificate-assets.js', 'js/certificate-render.js'].forEach(f => vm.runInContext(read(f), rctx));
rctx.__meta = meta;
(async () => {
  assert.equal(await vm.runInContext("renderCertificateImageCanvas({id:'nope'},1,__meta)", rctx), null);
  const book = await vm.runInContext("renderCertificateImageCanvas({id:'book_0'},1,__meta)", rctx);
  assert.ok(book && book.width === 1600 && book.height === 1600, '권별 인증서도 이미지 합성이 되어야 합니다.');
  const bookTexts = book.c2d.calls.filter(c => c[0] === 'fillText').map(c => c[1]);
  assert.equal(JSON.stringify(bookTexts), JSON.stringify(['김요한 요한', '2026.12.03', 'LOG-B-GN-20261203-0007-A3F2-K']));
  assert.equal(book.c2d.calls.filter(c => c[0] === 'fillRect').length, 3, '권별 샘플 글자를 덮는 칸 수');
  const range = await vm.runInContext("renderCertificateImageCanvas({id:'pentateuch'},1,__meta)", rctx);
  assert.ok(range && range.width === 1600 && range.height === 1600, '범위 인증서도 이미지 합성이 되어야 합니다.');
  const rangeTexts = range.c2d.calls.filter(c => c[0] === 'fillText').map(c => c[1]);
  assert.equal(JSON.stringify(rangeTexts), JSON.stringify(['김요한 요한', '2026.12.03', 'LOG-B-GN-20261203-0007-A3F2-K']));
  assert.equal(range.c2d.calls.filter(c => c[0] === 'fillRect').length, 3, '범위 샘플 글자를 덮는 칸 수');
  const cv = await vm.runInContext("renderCertificateImageCanvas({id:'all'},1,__meta)", rctx);
  assert.ok(cv && cv.width === 1600 && cv.height === 1600);
  const texts = cv.c2d.calls.filter(c => c[0] === 'fillText').map(c => c[1]);
  assert.equal(texts.length, 4);
  assert.equal(texts[0], '김요한 요한');
  assert.equal(texts[3], 'LOG-B-GN-20261203-0007-A3F2-K');
  assert.equal(cv.c2d.calls.filter(c => c[0] === 'fillRect').length, 4, '샘플 글자를 덮는 칸 수');
  const firstFill = cv.c2d.calls.findIndex(c => c[0] === 'fillRect'), firstText = cv.c2d.calls.findIndex(c => c[0] === 'fillText');
  assert.ok(cv.c2d.calls[0][0] === 'drawImage' && firstFill < firstText, '이미지 → 덮기 → 글자 순서여야 합니다.');
  const small = await vm.runInContext("renderCertificateImageCanvas({id:'plans'},1,__meta,{size:800})", rctx);
  assert.equal(small.width, 800);
  const planTexts = (await vm.runInContext("renderCertificateImageCanvas({id:'plans'},1,__meta)", rctx)).c2d.calls.filter(c => c[0] === 'fillText');
  assert.ok(planTexts.some(c => c[1] === 'LOG-B-GN-20261203' ) && planTexts.some(c => c[1] === '0007-A3F2-K'), '말씀의 길 완료 인증번호는 두 줄로 그려야 합니다.');
  console.log('certificate-assets tests: OK (86 증표↔86 이미지, 폴더 범위, URL, 규격 86종, 표시값, 렌더 순서)');
})().catch(e => { console.error(e); process.exit(1); });
