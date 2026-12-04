'use strict';
/** Auto-enriched globals for classic multi-file scripts */
const jsGlobals = require('./eslint.globals.json');
module.exports = [
  {
    files: ['js/**/*.js'],
    ignores: ['js/vendor/**'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'script',
      globals: jsGlobals,
    },
    rules: {
      'no-undef': 'error',
      'no-unused-vars': 'off',
      'no-redeclare': 'off',
    },
  },
  {
    files: ['api/**/*.js', 'server.js', 'scripts/**/*.js', 'test/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'commonjs',
      globals: {
        console: 'readonly', process: 'readonly', module: 'readonly', exports: 'readonly',
        require: 'readonly', Buffer: 'readonly', __dirname: 'readonly', __filename: 'readonly',
        setTimeout: 'readonly', clearTimeout: 'readonly', setInterval: 'readonly', clearInterval: 'readonly',
        URL: 'readonly', URLSearchParams: 'readonly', fetch: 'readonly', Response: 'readonly',
        Request: 'readonly', Headers: 'readonly', AbortController: 'readonly', structuredClone: 'readonly',
        TextEncoder: 'readonly', TextDecoder: 'readonly',
        describe: 'readonly', it: 'readonly', test: 'readonly', expect: 'readonly',
        beforeEach: 'readonly', afterEach: 'readonly', beforeAll: 'readonly', afterAll: 'readonly',
      },
    },
    rules: { 'no-undef': 'error', 'no-unused-vars': 'off' },
  },
];
