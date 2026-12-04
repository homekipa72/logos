'use strict';
/**
 * 인증서 이미지 연결 E2E: 증표 → 인증서 발급 → 미리보기(PNG) → 저장 → 증표/인증서 상호 이동.
 * 디자인 이미지 규격이 있는 증표(plans)는 이미지 인증서로, 없는 증표(book_0)는 기본 인증서로 발급됩니다.
 */
const { test, expect } = require('@playwright/test');

const AWARD = { count: 1, firstAt: '2026-11-30T09:00:00.000Z', lastAt: '2026-11-30T09:00:00.000Z' };
const PNG = /^data:image\/png;base64,/;

test.describe('말씀의 길 인증서 이미지 연결', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(() => {
      if (sessionStorage.getItem('__certSeeded')) return;
      sessionStorage.setItem('__certSeeded', '1');
      const midnight = new Date(); midnight.setHours(24, 0, 0, 0);
      localStorage.setItem('onboardHideUntil_v1', String(midnight.getTime()));
      localStorage.setItem('badgeCertificateName', '김요한');
      localStorage.setItem('badgeCertificateBaptismName', '요한');
      const award = { count: 1, firstAt: '2026-11-30T09:00:00.000Z', lastAt: '2026-11-30T09:00:00.000Z' };
      localStorage.setItem('badgeAwards_v1', JSON.stringify({
        plans: Object.assign({ lastPlan: { id: 'p1', name: '새해 통독', start: '2026-01-01' } }, award),
        book_0: award,
      }));
    });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
  });

  test('증표 상세에 디자인 이미지가 보이고, 발급한 인증서가 PNG로 저장된다', async ({ page }) => {
    await page.evaluate(() => { view('badges'); openBadgeDetail('plans'); });
    const design = page.locator('#badgeModalDesign');
    await expect(design).toBeVisible();
    await expect.poll(() => design.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);

    await page.locator('#badgeIssueCertBtn').click();
    const preview = page.locator('#badgeCertificatePreview');
    await expect(preview).toHaveAttribute('src', PNG);
    await expect(preview).toHaveAttribute('data-source', 'image'); // 디자인 이미지로 교체됨
    const size = await preview.evaluate(async img => { await img.decode(); return [img.naturalWidth, img.naturalHeight]; });
    expect(size).toEqual([800, 800]);

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('#badgeDownloadBtn').click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/^logos-.*\.png$/);
  });

  test('디자인 규격이 없는 권별 증표는 기본 인증서로 발급되고 src가 비지 않는다', async ({ page }) => {
    await page.evaluate(() => { view('badges'); openBadgeDetail('book_0'); });
    await page.locator('#badgeIssueCertBtn').click();
    const preview = page.locator('#badgeCertificatePreview');
    await expect(preview).toHaveAttribute('src', PNG);
    await expect(preview).not.toHaveAttribute('data-source', 'image');
  });

  test('증표 ↔ 인증서를 서로 오갈 수 있다', async ({ page }) => {
    await page.evaluate(() => { view('badges'); openBadgeDetail('plans'); });
    await page.locator('#badgeIssueCertBtn').click();
    await expect(page.locator('#badgeModalCertPanel')).toBeVisible();

    await page.locator('#badgeViewBadgeBtn').click(); // 인증서 → 증표
    await expect(page.locator('#badgeModalBadgePanel')).toBeVisible();
    await expect(page.locator('#badgeViewCertBtn')).toBeVisible();

    await page.locator('#badgeViewCertBtn').click(); // 증표 → 인증서
    await expect(page.locator('#badgeModalCertPanel')).toBeVisible();
    await expect(page.locator('#badgeCertificatePreview')).toHaveAttribute('src', PNG);
  });
});
