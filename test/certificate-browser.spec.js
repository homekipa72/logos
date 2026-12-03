'use strict';
const { test, expect } = require('@playwright/test');
const fs = require('node:fs/promises');

// 완료 증표를 격리된 테스트 브라우저의 로컬 저장소에 넣어 인증서 UI 흐름을 재현한다.
test('인증서 발급 후 미리보기와 PNG 다운로드가 동작한다', async ({ page }) => {
  await page.addInitScript(() => {
    const midnight = new Date(); midnight.setHours(24, 0, 0, 0);
    localStorage.setItem('onboardHideUntil_v1', String(midnight.getTime()));
    localStorage.setItem('badgeAwards_v1', JSON.stringify({
      all: { count: 1, lastAt: '2026-12-03T12:00:00.000Z' }
    }));
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.locator('.bottom-nav button[data-v="badges"]').click();
  await page.evaluate(() => window.openBadgeDetail('all'));
  await expect(page.locator('#badgeModal')).not.toHaveClass(/hidden/);
  await page.locator('#badgeIssueName').fill('테스트 사용자');
  await expect(page.locator('#badgeIssueName')).toHaveValue('테스트 사용자');
  await page.locator('#badgeIssueCertBtn').click();

  const preview = page.locator('#badgeCertificatePreview');
  await expect(preview).toHaveAttribute('src', /^data:image\/png;base64,/);
  const imageInfo = await preview.evaluate(async img => {
    await img.decode();
    return { width: img.naturalWidth, height: img.naturalHeight };
  });
  expect(imageInfo).toEqual({ width: 1600, height: 1600 });

  const downloadPromise = page.waitForEvent('download');
  await page.locator('#badgeDownloadBtn').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^logos-.*\.png$/);
  const filePath = await download.path();
  expect(filePath).toBeTruthy();
  const bytes = await fs.readFile(filePath);
  expect(bytes.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
});
