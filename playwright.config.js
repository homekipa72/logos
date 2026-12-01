'use strict';
const { defineConfig } = require('@playwright/test');

const port = process.env.PORT || 3000;
module.exports = defineConfig({
  testDir: 'test',
  testMatch: '**/*.spec.js', // *.test.js는 Node 단위 테스트이므로 제외
  use: { baseURL: process.env.BASE_URL || `http://localhost:${port}` },
  webServer: process.env.BASE_URL ? undefined : {
    command: 'node server.js',
    url: `http://localhost:${port}/health`,
    reuseExistingServer: !process.env.CI,
    env: { PORT: String(port) }
  }
});
