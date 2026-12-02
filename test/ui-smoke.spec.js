'use strict';
/**
 * Smoke E2E: data-action 네비·CSP·주요 화면 전환이 모듈 분리 이후에도 동작하는지 확인합니다.
 */
const { test, expect } = require('@playwright/test');

test.describe('UI smoke after modularization', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      if (!localStorage.getItem('__testOnboardOverride')) {
        localStorage.setItem('onboardHideUntil_v1', String(Date.now() + 24 * 60 * 60 * 1000));
      }
    });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
  });

  test('홈이 로드되고 하단 네비로 화면이 바뀐다', async ({ page }) => {
    await expect(page.locator('#home')).toBeVisible();

    await page.locator('.bottom-nav button[data-v="notes"]').click({ timeout: 10000 });
    await expect(page.locator('#notes')).toBeVisible();
    await expect(page.locator('#home')).toBeHidden();

    await page.locator('.bottom-nav button[data-v="settings"]').click();
    await expect(page.locator('#settings')).toBeVisible();

    await page.locator('.bottom-nav button[data-v="stats"]').click();
    await expect(page.locator('#stats')).toBeVisible();

    await page.locator('.bottom-nav button[data-v="home"]').click();
    await expect(page.locator('#home')).toBeVisible();
  });

  test('매일미사 화면 진입과 data-action 버튼이 존재한다', async ({ page }) => {
    await page.locator('.bottom-nav button[data-v="missa"]').click();
    await expect(page.locator('#missa')).toBeVisible();
    await expect(page.locator('#missaPrev[data-action="moveMissaDate"]')).toHaveCount(1);
    await expect(page.locator('#missaToday[data-action="loadMissa"]')).toHaveCount(1);
  });

  test('정적 HTML에 인라인 이벤트·style 속성이 없고 실행 DOM에 이벤트 핸들러가 없다', async ({ page }) => {
    const html = await page.evaluate(async () => (await fetch('/')).text());
    expect(html).not.toMatch(/\son(?:click|change|input|submit)\s*=/i);
    expect(html).not.toMatch(/\sstyle\s*=/i);
    const eventCount = await page.locator('[onclick],[onchange],[oninput],[onsubmit]').count();
    expect(eventCount).toBe(0);
  });

  test('CSP에 script/style unsafe-inline이 없다', async ({ page }) => {
    const headers = await page.evaluate(async () => {
      const res = await fetch('/');
      return res.headers.get('content-security-policy') || '';
    });
    expect(headers).toContain("script-src 'self'");
    expect(headers).toContain("style-src 'self'");
    expect(headers).not.toMatch(/script-src[^;]*'unsafe-inline'/);
    expect(headers).not.toMatch(/style-src[^;]*'unsafe-inline'/);
  });

  test('분리된 스크립트 모듈이 로드된다', async ({ page }) => {
    const srcs = await page.evaluate(() =>
      [...document.querySelectorAll('script[src]')].map(s => s.getAttribute('src'))
    );
    for (const need of [
      '/js/plans.js', '/js/reader.js', '/js/notes.js', '/js/cards.js',
      '/js/calendar.js', '/js/missa.js', '/js/backup.js', '/js/app.js'
    ]) {
      expect(srcs.some(s => s === need || s.endsWith(need))).toBeTruthy();
    }
  });

  test('계정 버튼 data-action이 존재한다', async ({ page }) => {
    await expect(page.locator('#accountButton[data-action="openAccount"]')).toHaveCount(1);
  });

  test('통독 계획 화면으로 이동할 수 있다', async ({ page }) => {
    // 홈의 계획 만들기 또는 data-action view plan
    const planBtn = page.locator('[data-action="view"][data-arg="plan"]');
    if (await planBtn.count()) {
      await planBtn.first().click();
    } else {
      await page.evaluate(() => { if (typeof view === 'function') view('plan'); });
    }
    await expect(page.locator('#plan')).toBeVisible({ timeout: 5000 });
  });

  test('시작 안내는 새로고침할 때마다 다시 표시된다', async ({ page }) => {
    await page.evaluate(() => {
      localStorage.setItem('__testOnboardOverride', '1');
      localStorage.removeItem('onboardHideUntil_v1');
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#onboardModal')).toBeVisible();
    await page.locator('#onboardModal [data-action="finishOnboard"][data-arg="home"]').click();
    await expect(page.locator('#onboardModal')).toBeHidden();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#onboardModal')).toBeVisible();
  });

  test('하루 동안 보지 않기를 선택하면 24시간 숨기고 만료 후 다시 표시된다', async ({ page }) => {
    await page.evaluate(() => {
      localStorage.setItem('__testOnboardOverride', '1');
      localStorage.removeItem('onboardHideUntil_v1');
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#onboardModal')).toBeVisible();
    await page.locator('#onboardModal [data-action="hideOnboardForDay"]').click();
    await expect(page.locator('#onboardModal')).toBeHidden();
    const hideUntil = await page.evaluate(() => Number(localStorage.getItem('onboardHideUntil_v1')));
    expect(hideUntil).toBeGreaterThan(Date.now() + 23 * 60 * 60 * 1000);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#onboardModal')).toBeHidden();
    await page.evaluate(() => localStorage.setItem('onboardHideUntil_v1', String(Date.now() - 1000)));
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#onboardModal')).toBeVisible();
  });

  test('오늘 분량은 접기/펼치기이며 진도 라벨이 본문 선택 제목 크기다', async ({ page }) => {
    const plan = {
      id: 'pw-read-plan-preview', name: '오늘 분량 검사', planType: 'customBooks',
      customBookSet: [71], customPeriodSet: [],
      start: await page.evaluate(() => {
        const d = new Date();
        d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
        return d.toISOString().slice(0, 10);
      }),
      days: 1, skipSundays: false, paceMode: 'fixed', catchUp: 'fixed'
    };
    await page.evaluate((fixture) => {
      localStorage.setItem('savedPlans', JSON.stringify([fixture]));
      localStorage.setItem('activePlanId', fixture.id);
      localStorage.setItem('planReadingState_v1', JSON.stringify({}));
    }, plan);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.evaluate(() => view('read'));
    const today = page.locator('#readPlanPreview details.read-today-details');
    await expect(today).toHaveCount(1);
    await expect(today.locator('summary')).toContainText('오늘 분량');
    await expect(today).not.toHaveAttribute('open', '');
    const sizes = await page.evaluate(() => ({
      progress: getComputedStyle(document.querySelector('#readPlanMeta')).fontSize,
      heading: getComputedStyle(document.querySelector('#readSelectCard h3')).fontSize
    }));
    expect(sizes.progress).toBe(sizes.heading);
    await today.locator('summary').click();
    await expect(today).toHaveAttribute('open', '');
  });
});
