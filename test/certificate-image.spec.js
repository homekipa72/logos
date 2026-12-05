'use strict';
/**
 * 인증서 이미지 연결 E2E: 증표 → 인증서 발급 → 미리보기(PNG) → 저장 → 삭제 확인.
 * 86개 증표 전부 디자인 이미지 규격이 있어 이미지 인증서로 발급됩니다.
 * (v93 재구축: 권별 73권도 제자리 규격으로 이미지 합성, 인증서 모달은 공유·저장·삭제·닫기)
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
      // 권별 인증서는 통독 기록 기준으로 발급한다. 창세기 50장을 모두 읽은 것으로 심는다.
      const genesisRead = {};
      for (let c = 1; c <= 50; c++) genesisRead['0:' + c] = true;
      localStorage.setItem('chapterRead_v1', JSON.stringify(genesisRead));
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

  test('권별 증표도 이미지 인증서로 발급된다 (제자리 규격)', async ({ page }) => {
    await page.evaluate(() => { view('badges'); openBadgeDetail('book_0'); });
    await page.locator('#badgeIssueCertBtn').click();
    const preview = page.locator('#badgeCertificatePreview');
    await expect(preview).toHaveAttribute('src', PNG);
    await expect(preview).toHaveAttribute('data-source', 'image'); // 권별도 제자리 규격으로 이미지 합성
    const size = await preview.evaluate(async img => { await img.decode(); return [img.naturalWidth, img.naturalHeight]; });
    expect(size).toEqual([800, 800]);
  });

  test('인증서 모달에서 삭제는 확인 절차를 거친다', async ({ page }) => {
    await page.evaluate(() => { view('badges'); openBadgeDetail('plans'); });
    await page.locator('#badgeIssueCertBtn').click();
    await expect(page.locator('#badgeModalCertPanel')).toBeVisible();
    await expect(page.locator('#badgeDeleteCertBtn')).toBeVisible();

    // 삭제 버튼 → 확인 박스가 뜨고, 취소하면 모달이 그대로 남는다.
    await page.locator('#badgeDeleteCertBtn').click();
    await expect(page.locator('#badgeDeleteConfirm')).toBeVisible();
    await page.locator('#badgeDeleteCancelBtn').click();
    await expect(page.locator('#badgeDeleteConfirm')).toBeHidden();
    await expect(page.locator('#badgeModalCertPanel')).toBeVisible();

    // 삭제 확인 → 모달이 닫히고 인증서함에서 해당 기록이 사라진다.
    await page.locator('#badgeDeleteCertBtn').click();
    await page.locator('#badgeDeleteConfirmBtn').click();
    await expect(page.locator('#badgeModal')).toBeHidden();
  });
});
