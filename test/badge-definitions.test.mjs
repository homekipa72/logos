import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const context = vm.createContext({
  console,
  store: {},
  jget: (_key, fallback) => fallback,
  isPlainObj: value => !!value && typeof value === 'object' && !Array.isArray(value),
  document: { getElementById: () => null, querySelectorAll: () => [], addEventListener: () => {} },
  window: {},
  // 말씀의 길 계획 연결 테스트용 상태 (badges.js는 typeof 가드로 참조한다)
  completedPlans: [],
  savedPlans: [],
});
vm.runInContext(fs.readFileSync(new URL('../js/data.js', import.meta.url), 'utf8'), context);
vm.runInContext(fs.readFileSync(new URL('../js/badges.js', import.meta.url), 'utf8'), context);
vm.runInContext(fs.readFileSync(new URL('../js/certificate-images.js', import.meta.url), 'utf8'), context);
const bookCount = vm.runInContext('BOOK_BADGE_DEFS.length', context);
const rangeDefs = vm.runInContext('BADGE_DEFS', context);
assert.equal(bookCount, 73, '권별 증표는 가톨릭 성경 73권이어야 합니다.');
const expected = {
  pentateuch: 5,
  history: 16,
  wisdom: 7,
  prophets: 18,
  gospels: 4,
  acts: 1,
  epistles: 21,
  revelation: 1,
  ot: 46,
  nt: 27,
};
for (const [id, count] of Object.entries(expected)) {
  const def = rangeDefs.find(item => item.id === id);
  assert.ok(def, `범위 증표 정의 누락: ${id}`);
  const actual = def.range ? def.range[1] - def.range[0] + 1 : 0;
  assert.equal(actual, count, `${id} 범위의 성경 권수가 맞지 않습니다.`);
}
assert.equal(rangeDefs.length, 13, '범위·계획 증표의 개수를 확인하세요.');
assert.equal(vm.runInContext("badgeCertificateKind({bookIndex:0})", context), '권별 완독 인증서');
assert.equal(vm.runInContext("badgeCertificateKind({range:[0,4]})", context), '범위 완독 인증서');
assert.equal(vm.runInContext("badgeCertificateKind({planComplete:true})", context), '통독 계획 완주 인증서');
assert.equal(vm.runInContext("badgeCertificateKind({books:'all'})", context), '전체 성경 특별 인증서');
const issued = vm.runInContext("makeBadgeCertificateNo('book_0','2026-12-02T12:00:00Z',{bookIndex:0,id:'book-0'})", context);
const certificateNo = (issued && issued.certificateNo) ? issued.certificateNo : issued;
assert.match(String(certificateNo), /^LOG-[BRGPX]-[A-Z0-9]+-20261202-\d{4}-[A-F0-9]{4}-[A-Z0-9]$/i);
assert.equal(typeof issued.seq, 'number');
console.log('badge definitions tests: OK (73 books; Catholic book ranges verified)');
assert.equal(vm.runInContext("certificateVaultCategory({bookIndex:0})", context), 'book');
assert.equal(vm.runInContext("certificateVaultCategory({books:'all'})", context), 'range', '전체 성경 인증서는 범위 인증서함에 보관합니다.');
assert.equal(vm.runInContext("certificateVaultCategory({range:[0,4]})", context), 'range');
assert.equal(vm.runInContext("certificateRecordCategory({defId:'book_0',category:'range'})", context), 'book', '기존 권별 인증서는 권별 보관함으로 자동 분류해야 합니다.');
assert.equal(vm.runInContext("certificateRecordCategory({defId:'pentateuch',category:'book'})", context), 'range', '기존 범위 인증서는 범위 보관함으로 자동 분류해야 합니다.');

// ===== 말씀의 길 증표 · 인증서 연결 =====
// 제목: "말씀의 길 완료 완독 인증"이 아니라 확정된 "말씀의 길 완료 인증"
assert.equal(vm.runInContext("certificateDisplayTitle({planComplete:true})", context), '말씀의 길 완료 인증');
assert.equal(vm.runInContext("certificateDisplayTitle({planComplete:true,name:'말씀의 길 완료'})", context), '말씀의 길 완료 인증');
assert.equal(vm.runInContext("certificateVaultCategory({planComplete:true})", context), 'range', '말씀의 길 인증서는 범위 인증서함에 보관합니다.');

// 계획 조회·순례 기간
vm.runInContext("completedPlans.push({id:'p-old',name:'구약 1년',start:'2025-01-01',completedAt:'2025-12-31'})", context);
vm.runInContext("completedPlans.push({id:'p-new',name:'전체통독 1년',start:'2026-01-01',completedAt:'2026-12-03'})", context);
assert.equal(vm.runInContext("resolvePlanForCertificate('p-old').name", context), '구약 1년', '지정한 계획이 연결되어야 합니다.');
assert.equal(vm.runInContext("resolvePlanForCertificate().id", context), 'p-new', '지정이 없으면 최근 완료 계획이 연결되어야 합니다.');
assert.equal(vm.runInContext("pilgrimagePeriodText(resolvePlanForCertificate('p-new'))", context), '2026.01.01 ~ 2026.12.03');
assert.equal(vm.runInContext("pilgrimagePeriodText(null)", context), '');

// 계획 인증서 캔버스: 네이비·골드 전용 렌더러가 제목·계획 이름·성명·인증번호·순례 기간을 그리는지 확인
const recordedTexts = [];
const stubCtx = {
  fillStyle: '', font: '', textAlign: '',
  fillRect() {}, strokeRect() {}, beginPath() {}, moveTo() {}, lineTo() {},
  arc() {}, arcTo() {}, quadraticCurveTo() {}, closePath() {}, fill() {}, stroke() {},
  save() {}, restore() {},
  fillText(text) { recordedTexts.push(String(text)); },
  measureText(text) { return { width: String(text).length * 22 }; },
  createRadialGradient() { return { addColorStop() {} }; },
};
const stubCanvas = { width: 0, height: 0, getContext: () => stubCtx };
context.document.createElement = () => stubCanvas;
const plansDef = vm.runInContext("BADGE_DEFS.find(d=>d.id==='plans')", context);
assert.ok(plansDef, '말씀의 길 완료 증표 정의가 있어야 합니다.');
vm.runInContext(`
  renderBadgeShareCanvas(
    BADGE_DEFS.find(d=>d.id==='plans'), 1,
    {
      memberName: '홍길동', baptismName: '안드레아',
      planName: '전체통독 1년', planStart: '2026-01-01', planCompletedAt: '2026-12-03T00:00:00.000Z',
      pilgrimagePeriod: '2026.01.01 ~ 2026.12.03',
      award: { lastAt: '2026-12-03T00:00:00.000Z', certificateNo: 'LOG-P-PLAN-20261203-0001-AB12-C' },
      count: 1, seq: 1, certificateRecord: null
    }
  );
`, context);
for (const expectedText of ['말씀의 길 완료 인증', '전체통독 1년', '홍길동 안드레아', 'LOG-P-PLAN-20261203-0001-AB12-C', '2026.01.01 ~ 2026.12.03', 'LOGOS']) {
  assert.ok(recordedTexts.includes(expectedText), `계획 인증서 캔버스에 "${expectedText}"가 그려져야 합니다. (그려진 텍스트: ${recordedTexts.join(' | ')})`);
}
assert.ok(!recordedTexts.includes('말씀의 길 완료 완독 인증'), '잘못된 제목이 그려지면 안 됩니다.');
console.log('plan certificate link tests: OK (title, plan resolution, pilgrimage period, canvas fields verified)');

// ===== 정적 인증서 이미지 연결 (/certificates/) =====
const imageMap = vm.runInContext('CERTIFICATE_IMAGE_MAP', context);
assert.equal(Object.keys(imageMap).length, 86, '정적 인증서 이미지 86장이 모두 연결되어야 합니다.');
const bookDefs = vm.runInContext('BOOK_BADGE_DEFS', context);
for (const def of bookDefs) {
  assert.ok(vm.runInContext(`certificateImageForDef({bookIndex:${def.bookIndex}})` , context), `권별 증표 ${def.name}에 정적 이미지가 있어야 합니다.`);
}
for (const def of rangeDefs) {
  assert.ok(vm.runInContext(`certificateImageForDef(${JSON.stringify({id:def.id, planComplete:!!def.planComplete})})`, context), `범위·계획 증표 ${def.id}에 정적 이미지가 있어야 합니다.`);
}
assert.ok(vm.runInContext("certificateImageForDef({bookIndex:0}).full", context).endsWith('/01-창세기-청록.webp'));
assert.ok(vm.runInContext("certificateImageForDef({id:'pentateuch'}).full", context).endsWith('/01-모세오경-빨강.webp'));
assert.ok(vm.runInContext("certificateImageForDef({id:'chrono'}).full", context).endsWith('/11-연대기-보라.webp'));
assert.ok(vm.runInContext("certificateImageForDef({books:'all'}).full", context).endsWith('/01-성경-완독-인증.webp'));
assert.ok(vm.runInContext("certificateImageForDef({planComplete:true}).full", context).endsWith('/02-말씀의-길-완료-인증.webp'));
assert.equal(vm.runInContext('certificateImageForDef(null)', context), null);
assert.equal(vm.runInContext("certificateImageForDef({id:'unknown'})", context), null);
// 연결된 모든 파일이 /certificates/ 폴더에 실제로 있어야 한다.
for (const [key, entry] of Object.entries(imageMap)) {
  for (const field of ['full', 'thumb']) {
    const url = new URL('..' + entry[field], import.meta.url);
    const diskPath = fileURLToPath(url).normalize('NFD');
    assert.ok(fs.existsSync(diskPath), `정적 이미지 파일이 없습니다: ${key} ${field} ${entry[field]}`);
  }
}
console.log('static certificate image tests: OK (86 images mapped and present on disk)');
