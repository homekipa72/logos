'use strict';
// 모듈화 4차(CSS 분리): css/app.css를 주제별 13개 파일로 나눴다.
// 원래 app.css를 나눈 순서대로 합치면 바이트 단위로 같다(순서·규칙·값 변경 없음).
// 테스트는 이 합친 문자열을 읽어, 분리 전과 같은 검사를 그대로 한다.
// 파일 목록·순서는 index.html의 <link> 순서와 같아야 한다.
const fs = require('node:fs');
const path = require('node:path');

const CSS_FILES = [
  'css/base.css',
  'css/missa.css',
  'css/overlays.css',
  'css/theme.css',
  'css/stats.css',
  'css/vaults.css',
  'css/home.css',
  'css/read.css',
  'css/read-text.css',
  'css/buttons.css',
  'css/utilities.css',
  'css/guide.css',
  'css/cert-map.css',
  'css/program-40weeks.css',
  'css/logos-home.css',
  'css/note-sheet.css',
];

function readCss() {
  return CSS_FILES.map((f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).join('');
}

module.exports = { CSS_FILES, readCss };
