'use strict';
/** Generate eslint globals from js/*.js — run: node scripts/gen-eslint-globals.js */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const names = new Set();
function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) {
      if (name === 'vendor') continue;
      walk(p);
      continue;
    }
    if (!name.endsWith('.js')) continue;
    const t = fs.readFileSync(p, 'utf8');
    for (const re of [
      /(?:async\s+)?function\s+([\w$]+)/g,
      /(?:let|const|var)\s+([\w$]+)/g,
      /window\.(\w+)\s*=/g,
    ]) {
      let m;
      while ((m = re.exec(t))) names.add(m[1]);
    }
  }
}
walk(path.join(root, 'js'));
const browser = `window document console localStorage sessionStorage fetch URL Blob File Worker
URLSearchParams navigator location history setTimeout clearTimeout setInterval clearInterval
requestAnimationFrame cancelAnimationFrame MutationObserver Promise Map Set WeakMap WeakSet
JSON Math Date Array Object String Number Boolean Error Image HTMLElement Element Node
NodeList HTMLCanvasElement CustomEvent Event alert confirm prompt atob btoa TextEncoder
TextDecoder crypto indexedDB IDBKeyRange caches self performance Intl structuredClone
AbortController Response Request Headers FormData getComputedStyle matchMedia queueMicrotask
parseInt parseFloat isNaN isFinite encodeURIComponent decodeURIComponent encodeURI decodeURI
FileReader DOMParser Chart module
undefined NaN Infinity globalThis eval Symbol BigInt ArrayBuffer Uint8Array Int32Array
RegExp TypeError RangeError SyntaxError URIError ReferenceError Proxy Reflect Option Audio YT
devicePixelRatio innerWidth innerHeight scrollY scrollX screen origin isSecureContext`.split(/\s+/);
const globals = {};
for (const n of browser) if (n) globals[n] = 'readonly';
for (const n of names) globals[n] = 'writable';
// These state variables are intentionally shared by the classic-script app modules.
// Program40은 UMD 전역(program-40weeks.js)이라 생성기가 찾지 못하므로 여기에 둔다.
for (const n of `chapterRead currentVerses selectedBook selectedChapter missaLoaded otChart ntChart bookChart Program40`.split(/\s+/)) globals[n] = 'writable';
const out = {
  files: ['js/**/*.js'],
  ignores: ['js/vendor/**'],
  languageOptions: {
    ecmaVersion: 2022,
    sourceType: 'script',
    globals
  },
  rules: { 'no-undef': 'error', 'no-unused-vars': 'off', 'no-redeclare': 'off' }
};
fs.writeFileSync(path.join(root, 'eslint.globals.json'), JSON.stringify(globals, null, 2));
console.log('globals', Object.keys(globals).length);
