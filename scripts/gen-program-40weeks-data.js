'use strict';
/* scripts/gen-program-40weeks-data.js — 성경통독 40주간 데이터 생성기 (v177).
 *
 * 원본: bible31-scope.json(바이블 31 여정표 287항목) + bible31-videos.json(주차별 영상 41개).
 * 출력: js/program-40weeks-data.js (UMD, 브라우저·Node 공용).
 * 책 이름은 js/data.js의 books 배열 순서대로 인덱스로 바꿉니다.
 *
 * 사용법 (이 환경 기준):
 *   node scripts/gen-program-40weeks-data.js
 *   node scripts/gen-program-40weeks-data.js <scope.json> <videos.json>
 * 맥에서는 생성기를 돌리지 않고, 묶음에 들어 있는 생성된 파일을 그대로 적용합니다.
 */
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const scopePath = process.argv[2] || path.join(root, '..', 'logos-design', 'word-became-flesh', 'bible31-scope.json');
const videosPath = process.argv[3] || path.join(root, '..', 'logos-design', 'word-became-flesh', 'bible31-videos.json');
const outPath = path.join(root, 'js', 'program-40weeks-data.js');

// js/data.js의 books 배열에서 책 이름 순서대로 인덱스를 만든다.
const dataSrc = fs.readFileSync(path.join(root, 'js', 'data.js'), 'utf8');
const booksMatch = dataSrc.match(/const books=\[([\s\S]*?)\n\];/);
if (!booksMatch) { console.error('books 배열을 js/data.js에서 찾지 못했습니다.'); process.exit(1); }
// books 배열은 ["이름",숫자,숫자,"코드"]이므로 따옴표 문자열은 이름·코드 2개씩 나온다.
const quoted = [...booksMatch[1].matchAll(/"([^"]+)"/g)].map(m => m[1]);
const names = [];
for (let i = 0; i < quoted.length; i += 2) names.push(quoted[i]);
const bookIndex = new Map(names.map((n, i) => [n, i]));
if (names.length !== 73) { console.error('책이 73권이 아닙니다: ' + names.length); process.exit(1); }

const scope = JSON.parse(fs.readFileSync(scopePath, 'utf8'));
const videos = JSON.parse(fs.readFileSync(videosPath, 'utf8'));

const KIND = { reading: 0, video: 1, review: 2 };
const days = [];
for (const e of scope.entries) {
  const segments = (e.segments || []).map(s => {
    const sb = bookIndex.get(s.start_book);
    const eb = bookIndex.get(s.end_book);
    if (sb === undefined) throw new Error('책 이름 매핑 실패: ' + s.start_book);
    if (eb === undefined) throw new Error('책 이름 매핑 실패: ' + s.end_book);
    return [sb, s.start_ch, s.start_vs, eb, s.end_ch, s.end_vs];
  });
  days.push([e.week, e.day, KIND[e.kind], e.range_app, segments]);
}
if (days.length !== 287) { console.error('항목이 287개가 아닙니다: ' + days.length); process.exit(1); }

const weekly = videos.weekly_videos.slice().sort((a, b) => a.week - b.week);
if (weekly.length !== 41) { console.error('주간 영상이 41개가 아닙니다: ' + weekly.length); process.exit(1); }
const videoRows = weekly.map(v => [v.video_id, v.duration_sec]);
const introRows = (videos.intro_videos || []).map(v => [v.video_id, v.title, v.duration_sec]);

const header = `'use strict';
/* program-40weeks-data.js — 성경통독 40주간 범위·영상 데이터 (생성 파일, v177).
 * 원본: bible31-scope.json(바이블 31 청년성경 통독 여정표, 31.hwp) +
 *       bible31-videos.json(대구대교구 재생목록 ${videos.playlist_id}).
 * 재생성: node scripts/gen-program-40weeks-data.js
 * 책은 js/data.js의 books 인덱스입니다. 손으로 고치지 말고 원본을 고쳐 다시 생성하세요.
 * 3주 5일은 원문 오기(탈출기 15,2)를 15,27로 정정한 값입니다 (Johannes 확인, 2026-12-11).
 * 39·40주 6일은 원문 빈칸을 복습일로 정한 값입니다 (Johannes 확인, 2026-12-11).
 */
(function attachProgram40Data(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.Program40Data = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function createProgram40Data() {
`;

const body = `  const PROGRAM40_META = ${JSON.stringify({
  name: '성경통독 40주간',
  weeks: 41,
  readingDays: 244,
  videoDays: 41,
  reviewDays: 2,
  totalEntries: 287,
  playlistId: videos.playlist_id,
  playlistUrl: videos.playlist_url,
  channel: videos.channel
}, null, 2)};
  /* [week, day, kind, range, segments] — kind: 0 읽기, 1 영상, 2 복습.
   * segments: [startBook, startCh, startVs, endBook, endCh, endVs] (책은 books 인덱스). */
  const PROGRAM40_DAYS = ${JSON.stringify(days)};
  /* [videoId, durationSec] — index = week-1 (1–41주). */
  const PROGRAM40_VIDEOS = ${JSON.stringify(videoRows)};
  /* [videoId, title, durationSec] — 소개 영상 3개. */
  const PROGRAM40_INTRO_VIDEOS = ${JSON.stringify(introRows)};
  return { PROGRAM40_META, PROGRAM40_DAYS, PROGRAM40_VIDEOS, PROGRAM40_INTRO_VIDEOS };
});
`;

fs.writeFileSync(outPath, header + body);
console.log('wrote ' + outPath + ' (' + days.length + ' entries, ' + weekly.length + ' videos)');
