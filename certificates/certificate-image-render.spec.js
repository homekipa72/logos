'use strict';
const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const vm = require('node:vm');

function getManifest() {
  const context = vm.createContext({
    console, store: {}, jget: (_key, fallback) => fallback,
    isPlainObj: value => !!value && typeof value === 'object' && !Array.isArray(value),
    document: { getElementById: () => null, querySelectorAll: () => [], addEventListener: () => {} },
    window: {}
  });
  vm.runInContext(fs.readFileSync('js/data.js', 'utf8'), context);
  vm.runInContext(fs.readFileSync('js/badges.js', 'utf8'), context);
  return JSON.parse(JSON.stringify(vm.runInContext(
    'allBadgeDefs().map(def => ({id:def.id,bookIndex:def.bookIndex,path:getCertificateImagePath(def)}))', context
  )));
}
const manifest = getManifest();

test('증표 아이콘과 대응 인증서 이미지가 86개 모두 브라우저에서 렌더링된다', async ({ page }) => {
  test.setTimeout(180000);
  const missingImages = [];
  const awards = Object.fromEntries(manifest.map(item => [item.id, { count: 1, lastAt: '2026-12-03T12:00:00.000Z' }]));
  await page.addInitScript(({ seededAwards }) => {
    const midnight = new Date(); midnight.setHours(24, 0, 0, 0);
    localStorage.setItem('onboardHideUntil_v1', String(midnight.getTime()));
    localStorage.setItem('badgeAwards_v1', JSON.stringify(seededAwards));
    window.__certificateImageRequests = [];
    const descriptor = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
    Object.defineProperty(HTMLImageElement.prototype, 'src', {
      configurable: true,
      get: descriptor.get,
      set(value) {
        if (typeof value === 'string' && value.startsWith('certificates/')) window.__certificateImageRequests.push(value);
        return descriptor.set.call(this, value);
      }
    });
  }, { seededAwards: awards });

  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.locator('.bottom-nav button[data-v="badges"]').click();
  await expect(page.locator('#badges')).toBeVisible();

  for (const group of ['range', 'book']) {
    await page.evaluate(groupName => window.setBadgeTab(groupName), group);
    const entries = manifest.filter(item => (item.bookIndex == null) === (group === 'range'));
    for (const item of entries) {
      const card = page.locator(`[data-badge="${item.id}"]`);
      await expect(card).toBeVisible();
      await expect(card.locator('.badge-svg')).toBeVisible();
      await page.evaluate(id => window.openBadgeDetail(id), item.id);
      await page.locator('#badgeIssueName').fill('시뮬레이션 사용자');
      await page.locator('#badgeIssueCertBtn').click();

      const preview = page.locator('#badgeCertificatePreview');
      await expect(preview).toHaveAttribute('src', /^data:image\/png;base64,/);
      const rendered = await preview.evaluate(async img => {
        await img.decode();
        return { width: img.naturalWidth, height: img.naturalHeight };
      });
      expect(rendered, item.id).toEqual({ width: 1600, height: 1600 });

      const expectedPath = `certificates/${item.path}`;
      const requested = await page.evaluate(() => window.__certificateImageRequests.at(-1));
      expect(requested, `${item.id} image path`).toBe(expectedPath);
      const sourceImage = await page.evaluate(async url => {
        const response = await fetch('/' + url);
        if (!response.ok) return { ok: false, status: response.status };
        const bitmap = await createImageBitmap(await response.blob());
        return { ok: true, width: bitmap.width, height: bitmap.height };
      }, expectedPath);
      if (sourceImage.ok !== true || sourceImage.width !== 1600 || sourceImage.height !== 1600) {
        missingImages.push({ id: item.id, path: expectedPath, response: sourceImage });
      }
      await page.evaluate(() => window.closeBadgeModal());
      await page.evaluate(groupName => { window.setRecognitionTab('badges'); window.setBadgeTab(groupName); }, group);
    }
  }
  expect(missingImages, '브라우저에서 제공되지 않은 인증서 이미지').toEqual([]);
});
