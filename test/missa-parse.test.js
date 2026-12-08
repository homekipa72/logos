'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const missa = require('../api/missa');

const fixtures = path.join(__dirname, 'fixtures');
const listHtml = fs.readFileSync(path.join(fixtures, 'missa_list_sample.html'), 'utf8');
const viewHtml = fs.readFileSync(path.join(fixtures, 'missa_view_sample.html'), 'utf8');

const items = missa.parseMassItems(listHtml);
assert.equal(items.length, 2, '한국어 제목 날짜만 2개여야 함');
assert.equal(items[0].date, '2026-11-24');
assert.equal(items[1].date, '2026-11-25');
assert.ok(items[0].title.includes('화요일'));
assert.equal(items[0].fields.mday, '20261124');

const sections = missa.parseSections(viewHtml);
const titles = sections.map(s => s.title);
assert.ok(titles.includes('입당송'));
assert.ok(titles.includes('제1독서'));
assert.ok(titles.includes('화답송'));
assert.ok(titles.includes('제2독서'));
assert.ok(titles.includes('복음'));
assert.ok(titles.includes('오늘의 묵상'));
assert.ok(!titles.includes('IGNORE ME'));
assert.ok(sections.find(s => s.title === '복음').text.includes('예수님'));

// 말씀의 길 2단계: 본문 앞줄의 출처(책·장·절)를 분리해 source로 내보내고, 본문에는 남기지 않는다.
const byTitle = Object.fromEntries(sections.map(s => [s.title, s]));
assert.equal(byTitle['입당송'].source, '이사 30,19.30 참조');
assert.ok(byTitle['입당송'].text.startsWith('보라, 시온 백성아.'));
assert.equal(byTitle['제1독서'].source, '이사야서 40,1-5.9-11');
assert.ok(byTitle['제1독서'].text.startsWith('<너희는 주님의 길을 닦아라.>'));
assert.ok(byTitle['제1독서'].text.includes('위로하여라'));
assert.ok(!byTitle['제1독서'].text.includes('이사야서의 말씀입니다'));
assert.equal(byTitle['화답송'].source, '시편 85(84),9ㄱㄴㄷ과 10.11-12.13-14(◎ 8 참조)');
assert.ok(byTitle['화답송'].text.startsWith('◎ 주님, 저희에게 자비와 구원을 베풀어 주소서.'));
assert.equal(byTitle['제2독서'].source, '베드로 2서 3,8-14');
assert.equal(byTitle['복음'].source, '마르코복음 1,1-8');
assert.ok(!byTitle['복음'].text.includes('마르코가 전한 거룩한 복음'));
assert.equal(byTitle['본기도'].source, null, '출처 앞줄이 없는 기도문은 source 없이 본문 그대로');
assert.equal(byTitle['오늘의 묵상'].source, null);
assert.equal(byTitle['오늘의 묵상'].text, '오늘의 묵상 본문입니다.');

// 출처 앞줄이 없는 한 줄 본문은 그대로 둔다 (옛 픽스처 형태).
assert.deepEqual(
  missa.extractMissaSource('요한 계시록의 말씀입니다. 나는 새 하늘과 새 땅을 보았습니다.'),
  { source: null, body: '요한 계시록의 말씀입니다. 나는 새 하늘과 새 땅을 보았습니다.' }
);


// 묶음 2: today=1 엣지 캐시는 KST 자정을 넘기지 않는다.
assert.equal(missa.secondsUntilKstMidnight(new Date('2026-12-08T14:59:00Z')), 60, 'KST 23:59에는 자정까지 60초');
assert.equal(missa.secondsUntilKstMidnight(new Date('2026-12-08T15:00:00Z')), 86400, 'KST 자정에는 다음 자정까지 하루');
assert.equal(missa.todayCacheControl(new Date('2026-12-08T14:59:00Z')), 'public, s-maxage=60, stale-while-revalidate=60', '자정 1분 전에는 캐시 60초');
assert.equal(missa.todayCacheControl(new Date('2026-12-08T03:00:00Z')), 'public, s-maxage=300, stale-while-revalidate=60', '평소에는 최대 300초');

// 묶음 2: 로딩 스켈레톤이 화면·스타일·스크립트에 연결돼 있다.
const root = path.join(__dirname, '..');
assert.ok(fs.readFileSync(path.join(root, 'index.html'), 'utf8').includes('id="missaSkeleton"'), '스켈레톤 마크업이 있어야 한다');
assert.ok(fs.readFileSync(path.join(root, 'css/missa.css'), 'utf8').includes('.missa-skeleton-line'), '스켈레톤 스타일이 있어야 한다');
assert.ok(fs.readFileSync(path.join(root, 'js/missa.js'), 'utf8').includes('missaSkeleton'), '스켈레톤 표시·숨김이 연결돼야 한다');

console.log('missa parse tests: OK (' + items.length + ' dates, ' + sections.length + ' sections)');
