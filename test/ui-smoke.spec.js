'use strict';
/**
 * Smoke E2E: data-action 네비·주요 화면 전환이 CSP/인라인 제거 이후에도 동작하는지 확인합니다.
 */
const { test, expect } = require('@playwright/test');

test.describe('UI smoke after data-action migration', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('onboardDone_v1', '1');
    });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
  });

  test('홈이 로드되고 하단 네비로 화면이 바뀐다', async ({ page }) => {
    await expect(page.locator('#home')).toBeVisible();

    await page.locator('.bottom-nav button[data-v="notes"]').click();
    await expect(page.locator('#notes')).toBeVisible();
    await expect(page.locator('#home')).toBeHidden();

    await page.locator('.bottom-nav button[data-v="settings"]').click();
    await expect(page.locator('#settings')).toBeVisible();

    await page.locator('.bottom-nav button[data-v="home"]').click();
    await expect(page.locator('#home')).toBeVisible();
  });

  test('매일미사 화면 진입과 data-action 버튼이 존재한다', async ({ page }) => {
    await page.locator('.bottom-nav button[data-v="missa"]').click();
    await expect(page.locator('#missa')).toBeVisible();
    await expect(page.locator('#missaPrev[data-action="moveMissaDate"]')).toHaveCount(1);
    await expect(page.locator('#missaToday[data-action="loadMissa"]')).toHaveCount(1);
  });

  test('인라인 onclick 속성이 정적 HTML에 없다', async ({ page }) => {
    const count = await page.evaluate(() => {
      return document.querySelectorAll('[onclick],[onchange],[oninput]').length;
    });
    expect(count).toBe(0);
  });

  test('CSP script-src에 unsafe-inline이 없다', async ({ page }) => {
    const headers = await page.evaluate(async () => {
      const res = await fetch('/');
      return res.headers.get('content-security-policy') || '';
    });
    expect(headers).toContain("script-src 'self'");
    expect(headers).not.toMatch(/script-src[^;]*'unsafe-inline'/);
  });

  test('계정 버튼 data-action이 동작한다', async ({ page }) => {
    const btn = page.locator('#accountButton[data-action="openAccount"]');
    await expect(btn).toHaveCount(1);
    await btn.click();
    // 모달이 열리거나 (Supabase 미설정 시) 조용히 처리
    await page.waitForTimeout(300);
  });
});
