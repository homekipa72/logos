'use strict';
const { defineConfig } = require('@playwright/test');

const port = process.env.PORT || 3000;
module.exports = defineConfig({
  testDir: 'test',
  testMatch: '**/*.spec.js', // *.test.js는 Node 단위 테스트이므로 제외
  use: {
  baseURL: process.env.BASE_URL || `http://localhost:${port}`,
  // bottom-nav는 max-width:760px 에서만 표시
  viewport: { width: 390, height: 844 },
  launchOptions: {
    executablePath:
      process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
  },
},
  webServer: process.env.BASE_URL ? undefined : {
    command: 'node server.js',
    url: `http://localhost:${port}/health`,
    reuseExistingServer: !process.env.CI,
    env: { PORT: String(port) }
  }
});
