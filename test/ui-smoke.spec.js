'use strict';
/**
 * Smoke E2E: data-action 네비·CSP·주요 화면 전환이 모듈 분리 이후에도 동작하는지 확인합니다.
 */
const { test, expect } = require('@playwright/test');

test.describe('UI smoke after modularization', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(() => {
      if (!localStorage.getItem('__testOnboardOverride')) {
        const midnight = new Date(); midnight.setHours(24, 0, 0, 0); localStorage.setItem('onboardHideUntil_v1', String(midnight.getTime()));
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

  test('홈 7단계: 오늘의 말씀 보기는 홈에 없고, 하단 버튼 하나는 계획 없으면 순례 만들기로 간다', async ({ page }) => {
    await expect(page.locator('#home .home-hero-title')).toHaveText('말씀의 길');
    await expect(page.locator('#home .home-word-pill')).toHaveCount(0);
    await expect(page.locator('#home #homeHeroPlanBtn')).toHaveCount(1);
    await expect(page.locator('#home #homeHeroPlanBtn')).toHaveText('순례 만들기');
    await expect(page.locator('#home .home-today-label')).toHaveText('오늘의 순례');
    await expect(page.locator('#home .home-guide-btn')).toHaveCount(1);

    // 오늘의 말씀은 홈이 아니라 말씀 탭(하단 네비)에서 연다.
    await page.locator('.bottom-nav button[data-v="missa"]').click();
    await expect(page.locator('#missa')).toBeVisible();

    await page.locator('.bottom-nav button[data-v="home"]').click();
    await expect(page.locator('#home')).toBeVisible();

    // 사용방법 안내 버튼은 사용방법 화면으로 간다.
    await page.locator('#home .home-guide-btn').click();
    await expect(page.locator('#guide')).toBeVisible();

    await page.locator('.bottom-nav button[data-v="home"]').click();
    await expect(page.locator('#home')).toBeVisible();

    await page.locator('#home #homeHeroPlanBtn').click();
    await expect(page.locator('#plan')).toBeVisible();
  });

  test('홈 3단계: 순례 지도에 73개 점이 있고, 점을 누르면 상세 카드가 바뀐다', async ({ page }) => {
    await page.locator('.bottom-nav button[data-v="stats"]').click();
    await expect(page.locator('#stats')).toBeVisible();
    await expect(page.locator('#stats h1')).toHaveText('나의 순례 지도');
    await expect(page.locator('#pilgrimMapMilestone')).toHaveText('다음 이정표 · 창세기에서 탈출기로');
    await expect(page.locator('#pilgrimMap .pilgrim-dot')).toHaveCount(73);
    await expect(page.locator('#pilgrimMapDetail .pilgrim-detail-book')).toHaveText('창세기');

    await page.locator('#pilgrimMap .pilgrim-dot[data-book="2"]').click();
    await expect(page.locator('#pilgrimMapDetail .pilgrim-detail-book')).toHaveText('레위기');
    await expect(page.locator('#pilgrimMapDetail .pilgrim-detail-state')).toContainText('아직 읽지 않았습니다');

    await page.locator('#pilgrimMapDetail .pilgrim-detail-cta').click();
    await expect(page.locator('#read')).toBeVisible();
    await expect(page.locator('#verseBook')).toHaveValue('2');
  });

  test('환경 설정은 테마·읽기 표시·각주 설정을 저장하고 다시 적용한다', async ({ page }) => {
    await page.locator('.bottom-nav button[data-v="settings"]').click();
    await page.locator('#themePrefSelect').selectOption('dark');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.locator('#fontSize').selectOption('22');
    await page.locator('#fontFamily').selectOption('sans-serif');
    await page.locator('#lineHeight').selectOption('2.4');
    await page.locator('#hideNotes').check();

    await expect.poll(() => page.evaluate(() => ({
      theme: localStorage.getItem('themePref'),
      fontSize: localStorage.getItem('fontSize'),
      fontFamily: localStorage.getItem('fontFamily'),
      lineHeight: localStorage.getItem('lineHeight'),
      hideNotes: localStorage.getItem('hideNotes')
    }))).toEqual({
      theme: 'dark', fontSize: '22', fontFamily: 'sans-serif', lineHeight: '2.4', hideNotes: '1'
    });
    await expect(page.locator('#bibleText')).toHaveCSS('font-size', '22px');
    await expect(page.locator('#bibleText')).toHaveCSS('line-height', '52.8px');
    expect(await page.evaluate(() => fmtVerse('말씀1) 본문'))).not.toContain('<sup');

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.locator('.bottom-nav button[data-v="settings"]').click();
    await expect(page.locator('#themePrefSelect')).toHaveValue('dark');
    await expect(page.locator('#fontSize')).toHaveValue('22');
    await expect(page.locator('#fontFamily')).toHaveValue('sans-serif');
    await expect(page.locator('#lineHeight')).toHaveValue('2.4');
    await expect(page.locator('#hideNotes')).toBeChecked();
  });

  test('데스크톱 사이드 메뉴에서도 사용방법 화면을 연다', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.locator('.nav button[data-v="guide"]').click();
    await expect(page.locator('#guide')).toBeVisible();
    await expect(page.locator('#guideTopics .guide-topic-card')).toHaveCount(8);
  });

  test('매일미사 화면 진입과 data-action 버튼이 존재한다', async ({ page }) => {
    await page.locator('.bottom-nav button[data-v="missa"]').click();
    await expect(page.locator('#missa')).toBeVisible();
    await expect(page.locator('#missaPrev[data-action="moveMissaDate"]')).toHaveCount(1);
    await expect(page.locator('#missaToday[data-action="loadMissa"]')).toHaveCount(1);
  });

  test('말씀의 길 2단계: 오늘의 말씀 보기에서 홈으로 돌아가기로 홈에 돌아간다', async ({ page }) => {
    await page.locator('.bottom-nav button[data-v="missa"]').click();
    await expect(page.locator('#missa')).toBeVisible();
    await expect(page.locator('#missa [data-action="backFromMissa"]')).toHaveText('← 홈으로 돌아가기');
    await expect(page.locator('#missa .missa-sub')).toHaveText('오늘의 전례독서와 복음 · 매일미사');
    await page.locator('#missa [data-action="backFromMissa"]').click();
    await expect(page.locator('#home')).toBeVisible();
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
      '/js/plans-domain.js', '/js/plans-storage.js', '/js/plans-ui.js',
      '/js/settings-domain.js', '/js/settings-ui.js', '/js/reader.js', '/js/notes.js', '/js/cards.js', '/js/calendar.js',
      '/js/missa.js', '/js/backup.js', '/js/guide.js',
      '/js/navigation.js', '/js/dialogs.js', '/js/onboarding.js', '/js/verse-selection.js', '/js/verse-shelf.js',
      '/js/verse-note.js', '/js/home.js', '/js/read-preview.js', '/js/pwa-install.js', '/js/app.js'
    ]) {
      expect(srcs.some(s => s === need || s.endsWith(need)), `script missing: ${need}; found: ${srcs.join(', ')}`).toBeTruthy();
    }
  });

  test('계정 버튼 data-action이 존재한다', async ({ page }) => {
    await expect(page.locator('#accountButton[data-action="openAccount"]')).toHaveCount(1);
  });

  test('말씀의 길 화면으로 이동할 수 있다', async ({ page }) => {
    // 홈의 계획 만들기 또는 data-action view plan
    const planBtn = page.locator('[data-action="view"][data-arg="plan"]');
    if (await planBtn.count()) {
      await planBtn.first().click();
    } else {
      await page.evaluate(() => { if (typeof view === 'function') view('plan'); });
    }
    await expect(page.locator('#plan')).toBeVisible({ timeout: 5000 });
  });

  test('구절 보관함 UI가 없다 — 선택 바는 전체·복사·구절 묵상·닫기만 둔다 (6단계)', async ({ page }) => {
    await page.evaluate(() => {
      document.getElementById('read').classList.remove('hidden');
      currentVerses = [
        { n: 1, text: '태초에 하나님이 천지를 창조하셨다.' },
        { n: 2, text: '땅은 아직 꼴을 갖추지 못하고 비어 있었다.' }
      ];
      selectedBook = 0;
      selectedChapter = 1;
      toggleSelectMode(true);
      toggleSelectVerse(1);
      toggleSelectVerse(2);
    });
    await expect(page.locator('#selectBar')).toBeVisible();
    await expect(page.locator('#selectBar [data-action="selectAllVerses"]')).toBeVisible();
    await expect(page.locator('#selectBar [data-action="doCopyVerses"]')).toBeVisible();
    await expect(page.locator('#selectBar [data-action="openSelectedVerseNote"]')).toBeVisible();
    await expect(page.locator('#selectBar [data-action="clearSelectMode"]')).toBeVisible();
    await expect(page.locator('#selectBar [data-action="saveSelectedShelf"]')).toHaveCount(0);
    await expect(page.locator('#selectBar [data-action="openSelectedVerseCard"]')).toHaveCount(0);
    await page.locator('#selectBar [data-action="clearSelectMode"]').click();
    await expect(page.locator('#selectBar')).toBeHidden();

    await page.evaluate(() => view('notes'));
    await expect(page.locator('#verseShelfSection')).toHaveCount(0);
    await expect(page.locator('#verseShelfList')).toHaveCount(0);
    // 보관 기록 데이터는 그대로 둔다 — 저장 함수가 여전히 동작한다.
    await expect(page.evaluate(() => typeof addVerseShelf === 'function')).toBeTruthy();
  });

  test('사용방법 메뉴에서 8개 가이드를 열고 기존 기능으로 이동한다', async ({ page }) => {
    await page.locator('.bottom-nav button[data-v="guide"]').click();
    await expect(page.locator('#guide')).toBeVisible();
    await expect(page.getByRole('heading', { name: '기능별 사용방법' })).toBeVisible();
    await expect(page.locator('#guideContent .guide-topic-card')).toHaveCount(8);
    const destinations = [
      ['reading-plan', 'plan', '#plan'], ['bible-reading', 'read', '#read'],
      ['daily-word', 'missa', '#missa'], ['meditation', 'notes', '#notes'],
      ['badges', 'badges', '#badges'], ['statistics', 'stats', '#stats'],
      ['backup-sync', 'settingsBackup', '#settings'], ['app-settings', 'settingsReading', '#settings']
    ];
    for (const [topic, destination, section] of destinations) {
      await page.locator('[data-action="openGuideTopic"][data-arg="' + topic + '"]').click();
      await page.locator('[data-action="openGuideDestination"][data-arg="' + destination + '"]').click();
      await expect(page.locator(section)).toBeVisible();
      await page.locator('.bottom-nav button[data-v="guide"]').click();
    }
  });

  test('첫 시작 안내는 접속할 때마다 표시되고 여섯 버튼이 정해진 순서로 동작한다', async ({ page }) => {
    await page.evaluate(() => {
      localStorage.setItem('__testOnboardOverride', '1');
      localStorage.removeItem('onboardHideUntil_v1');
      localStorage.removeItem('logos.guide.welcomeDismissed.v1');
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#onboardModal')).toBeVisible();
    await expect(page.locator('#onboardModal button')).toHaveText([
      '×', '오늘의 말씀', '말씀의 길 시작하기', '사용방법 전체 보기', '오늘 하루 그만보기', '닫기'
    ]);

    await page.locator('#onboardModal [data-action="finishOnboard"][data-arg="missa"]').click();
    await expect(page.locator('#missa')).toBeVisible();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#onboardModal')).toBeVisible();

    await page.locator('#onboardModal [data-action="finishOnboard"][data-arg="plan"]').click();
    await expect(page.locator('#plan')).toBeVisible();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#onboardModal')).toBeVisible();

    await page.locator('#onboardModal [data-action="finishOnboard"][data-arg="guide"]').click();
    await expect(page.locator('#guide')).toBeVisible();
  });

  test('오늘은 다시 보지 않기는 자정까지 숨기고 다음 접속에서 다시 표시한다', async ({ page }) => {
    await page.evaluate(() => {
      localStorage.setItem('__testOnboardOverride', '1');
      localStorage.removeItem('onboardHideUntil_v1');
      localStorage.removeItem('logos.guide.welcomeDismissed.v1');
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#onboardModal')).toBeVisible();
    await page.locator('#onboardModal [data-action="dismissOnboardToday"]').click();
    await expect(page.locator('#onboardModal')).toBeHidden();
    const hideUntil = await page.evaluate(() => Number(localStorage.getItem('onboardHideUntil_v1') || 0));
    expect(hideUntil).toBeGreaterThan(Date.now());
    const next = new Date(hideUntil);
    expect([next.getHours(), next.getMinutes(), next.getSeconds()]).toEqual([0, 0, 0]);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#onboardModal')).toBeHidden();

    await page.evaluate(() => localStorage.removeItem('onboardHideUntil_v1'));
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#onboardModal')).toBeVisible();
  });

  test('환영 모달 X 닫기는 닫기만 하고 자정 숨김을 저장하지 않는다', async ({ page }) => {
    await page.evaluate(() => {
      localStorage.setItem('__testOnboardOverride', '1');
      localStorage.removeItem('onboardHideUntil_v1');
      localStorage.removeItem('logos.guide.welcomeDismissed.v1');
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#onboardModal')).toBeVisible();
    await page.locator('#onboardModal .modal-close[data-action="closeOnboardModal"]').click();
    await expect(page.locator('#onboardModal')).toBeHidden();
    const hideUntil = await page.evaluate(() => Number(localStorage.getItem('onboardHideUntil_v1') || 0));
    expect(hideUntil).toBe(0);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#onboardModal')).toBeVisible();
  });

  test('환영 모달 하단 닫기 버튼은 X와 같이 닫기만 하고 자정 숨김을 저장하지 않는다', async ({ page }) => {
    await page.evaluate(() => {
      localStorage.setItem('__testOnboardOverride', '1');
      localStorage.removeItem('onboardHideUntil_v1');
      localStorage.removeItem('logos.guide.welcomeDismissed.v1');
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#onboardModal')).toBeVisible();
    await expect(page.locator('#onboardModal .onboard-footer button')).toHaveText(['오늘 하루 그만보기', '닫기']);
    await page.locator('#onboardModal .onboard-footer button', { hasText: '닫기' }).click();
    await expect(page.locator('#onboardModal')).toBeHidden();
    const hideUntil = await page.evaluate(() => Number(localStorage.getItem('onboardHideUntil_v1') || 0));
    expect(hideUntil).toBe(0);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#onboardModal')).toBeVisible();
  });

  // ---- 사용방법 접근성·상태 시나리오 (명세 E2E-06~11) ----
  async function showWelcome(page) {
    await page.evaluate(() => {
      localStorage.setItem('__testOnboardOverride', '1');
      localStorage.removeItem('onboardHideUntil_v1');
      localStorage.removeItem('logos.guide.welcomeDismissed.v1');
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#onboardModal')).toBeVisible();
  }

  test('E2E-09 환영 안내는 키보드로 조작된다: 초점 이동·Tab 순환·ESC 닫기·초점 복귀', async ({ page }) => {
    await showWelcome(page);
    await expect(page.locator('#onboardModal button').first()).toBeFocused();
    for (let i = 0; i < 7; i += 1) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => !!document.activeElement.closest('#onboardModal'))).toBe(true);
    }
    await page.keyboard.press('Shift+Tab');
    expect(await page.evaluate(() => !!document.activeElement.closest('#onboardModal'))).toBe(true);
    await page.keyboard.press('Escape');
    await expect(page.locator('#onboardModal')).toBeHidden();
    await expect.poll(() => page.evaluate(() => Number(localStorage.getItem('onboardHideUntil_v1') || 0))).toBe(0);

    await page.locator('.bottom-nav button[data-v="guide"]').click();
    const reopen = page.locator('[data-action="reopenGuideWelcome"]');
    await reopen.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#onboardModal')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#onboardModal')).toBeHidden();
    await expect(reopen).toBeFocused();
  });

  test('E2E-06 상세 화면: 제목으로 초점이 이동하고 이전·다음·목록 이동이 순서대로 동작한다', async ({ page }) => {
    await page.locator('.bottom-nav button[data-v="guide"]').click();
    await page.locator('[data-action="openGuideTopic"][data-arg="reading-plan"]').click();
    await expect(page.locator('#guideContent .guide-heading')).toHaveText('말씀의 길 만들기');
    await expect(page.locator('#guideContent .guide-heading')).toBeFocused();
    await expect(page.locator('#guideContent .guide-topic-pager')).toContainText('첫 번째 안내');
    await page.locator('.guide-topic-pager [data-action="openGuideTopic"]').click();
    await expect(page.locator('#guideContent .guide-heading')).toHaveText('성경 읽기');
    for (let i = 0; i < 6; i += 1) {
      await page.locator('.guide-topic-pager [data-action="openGuideTopic"]').last().click();
    }
    await expect(page.locator('#guideContent .guide-heading')).toHaveText('앱 설치와 환경 설정');
    await expect(page.locator('#guideContent .guide-topic-pager')).toContainText('마지막 안내');
    await page.locator('[data-action="openGuideHome"]').click();
    await expect(page.getByRole('heading', { name: '기능별 사용방법' })).toBeVisible();
  });

  test('E2E-07 캡처가 없어도 깨진 이미지 없이 대체 안내가 표시된다', async ({ page }) => {
    await page.locator('.bottom-nav button[data-v="guide"]').click();
    await expect(page.locator('#guideContent img')).toHaveCount(0);
    await expect(page.locator('.guide-hero-art')).toContainText('실제 앱 캡처 아님');
    await page.locator('[data-action="openGuideTopic"][data-arg="statistics"]').click();
    await expect(page.locator('.guide-capture-placeholder')).toContainText('화면 캡처 준비 중');
    await expect(page.locator('#guideContent img')).toHaveCount(0);
  });

  test('E2E-08 320px 폭에서도 사용방법 화면에 가로 스크롤이 생기지 않는다', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    await page.locator('.bottom-nav button[data-v="guide"]').click();
    expect(await overflow()).toBeLessThanOrEqual(0);
    for (const topic of ['reading-plan', 'backup-sync', 'app-settings']) {
      await page.locator('[data-action="openGuideTopic"][data-arg="' + topic + '"]').click();
      expect(await overflow()).toBeLessThanOrEqual(0);
      await page.locator('[data-action="openGuideHome"]').click();
    }
    const navOverflow = await page.evaluate(() => {
      const nav = document.querySelector('.bottom-nav');
      return nav.scrollWidth - nav.clientWidth;
    });
    expect(navOverflow).toBeLessThanOrEqual(0);
  });

  test('E2E-10 브라우저 저장소가 막혀도 안내가 표시되고 현재 세션에서 닫을 수 있다', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(() => {
      const fail = () => { throw new Error('storage blocked'); };
      Storage.prototype.getItem = fail;
      Storage.prototype.setItem = fail;
      Storage.prototype.removeItem = fail;
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#onboardModal')).toBeVisible();
    await page.locator('#onboardModal [data-action="dismissOnboardToday"]').click();
    await expect(page.locator('#onboardModal')).toBeHidden();
    await page.locator('.bottom-nav button[data-v="guide"]').click();
    await expect(page.locator('#guideContent .guide-topic-card')).toHaveCount(8);
    expect(errors).toEqual([]);
  });

  test('E2E-11 오프라인에서도 사용방법 본문이 표시된다', async ({ page }) => {
    await page.locator('.bottom-nav button[data-v="guide"]').click();
    await page.context().setOffline(true);
    try {
      await page.locator('.bottom-nav button[data-v="home"]').click();
      await page.locator('.bottom-nav button[data-v="guide"]').click();
      await expect(page.locator('#guideContent .guide-topic-card')).toHaveCount(8);
      await page.locator('[data-action="openGuideTopic"][data-arg="meditation"]').click();
      await expect(page.locator('#guideContent .guide-heading')).toHaveText('말씀의 길 노트');
    } finally {
      await page.context().setOffline(false);
    }
  });

  test('동작 줄이기 설정에서는 기능 목록 이동이 즉시 이뤄지고 목록 제목으로 초점이 이동한다', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.locator('.bottom-nav button[data-v="guide"]').click();
    await page.locator('[data-action="scrollGuideTopics"]').click();
    await expect(page.locator('#guideTopicsHeading')).toBeFocused();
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

  test('통독 현황을 펼치면 하단 글꼴 바가 숨고 접으면 다시 보인다', async ({ page }) => {
    const plan = {
      id: 'pw-read-typebar', name: '글꼴 바 검사', planType: 'customBooks',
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
    const books = page.locator('#readPlanPreview details.read-books-details');
    await expect(books).toHaveCount(1);
    const typebar = page.locator('#readTypeBar');
    await expect(typebar).toBeVisible();
    await books.locator('summary').click();
    await expect(books).toHaveAttribute('open', '');
    await expect(typebar).toBeHidden();
    await books.locator('summary').click();
    await expect(books).not.toHaveAttribute('open', '');
    await expect(typebar).toBeVisible();
  });

  test('말씀의 길 7단계: 글꼴 바는 크기·글꼴 전환만 두고 읽기 도구 버튼 5개는 없다', async ({ page }) => {
    await page.evaluate(() => view('read'));
    const typebar = page.locator('#readTypeBar');
    await expect(typebar).toBeVisible();
    await expect(typebar.locator('[data-action="nudgeFont"]')).toHaveCount(2);
    await expect(typebar.locator('[data-action="resetFontSize"]')).toHaveCount(1);
    await expect(typebar.locator('[data-action="setReadingFont"]')).toHaveCount(2);
    await expect(typebar.locator('[data-action="hideReadTypebar"]')).toHaveCount(1);
    await expect(page.locator('.read-select-tools')).toHaveCount(0);
    await expect(page.locator('#focusModeBtn')).toHaveCount(0);
    await expect(page.locator('#selectModeBtn')).toHaveCount(0);
    await expect(page.locator('#prefetchBtn')).toHaveCount(0);
    await expect(page.locator('#btnJumpUnread')).toHaveCount(0);
    await expect(page.locator('[data-action="loadChapter"]')).toHaveCount(0);
    await expect(page.locator('#readDock')).toHaveCount(0);
    // 장 이동 버튼은 본문 아래에 있고, 본문과 같이 스크롤된다.
    const navRow = page.locator('.read-nav-bottom');
    await expect(navRow).toHaveCount(1);
    await expect(navRow.locator('#btnPrevCh')).toHaveCount(1);
    await expect(navRow.locator('#btnMarkCh')).toHaveCount(1);
    await expect(navRow.locator('#btnNextCh')).toHaveCount(1);
    // 글꼴 바 숨기기 버튼을 누르면 바가 가라앉고, 화면을 손대면 다시 나타난다.
    await typebar.locator('[data-action="hideReadTypebar"]').click();
    await expect(typebar).toHaveCSS('opacity', '0');
    await page.mouse.click(200, 300);
    await expect(typebar).toHaveCSS('opacity', '1');
  });

  // ===== 접근성·반응형 회귀 테스트 =====
  const hOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

  test('A11Y-01 768px 이하 폭에서 순례 지도 화면이 가로로 넘치지 않는다', async ({ page }) => {
    for (const width of [768, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate(() => view('stats'));
      await expect(page.locator('#stats')).toBeVisible();
      // 진단: 오버플로 단언 전에 화면 밖으로 나간 요소를 클래스·태그·좌표와
      // 함께 수집한다. 6단계 회귀 — CI run 129(8ff0c08)·130(9fe9bbc)에서
      // 320px 5px 오버플로, run 128(v121)은 통과. 로컬에서 "통과" 보고는
      // playwright.config.js의 reuseExistingServer 때문에 3000번 포트 낡은
      // 서버를 재사용했을 수 있어 믿을 수 없다. 그래서 A11Y-01만 따로 돌리지
      // 않고 CI=true로 전체 E2E를 돌려 확인할 것.
      const diag = await page.evaluate(() => {
        const de = document.documentElement;
        const limit = de.clientWidth + 1;
        const describe = (el) => {
          const r = el.getBoundingClientRect();
          const cls = (typeof el.className === 'string' ? el.className : '').trim();
          return `${el.tagName.toLowerCase()}${cls ? '.' + cls.split(/\s+/).join('.') : ''}`
            + ` right=${Math.round(r.right)} left=${Math.round(r.left)} w=${Math.round(r.width)}`;
        };
        const inStats = [...document.querySelectorAll('#stats *')]
          .filter((el) => el.getClientRects().length && el.getBoundingClientRect().right > limit)
          .map(describe);
        const fixed = [...document.querySelectorAll('.bottom-nav, .read-dock, .copybar, .toast, .modal')]
          .filter((el) => el.getClientRects().length && el.getBoundingClientRect().right > limit)
          .map(describe);
        return {
          scrollWidth: de.scrollWidth,
          clientWidth: de.clientWidth,
          innerWidth: window.innerWidth,
          overflow: de.scrollWidth - de.clientWidth,
          inStats,
          fixed,
        };
      });
      const detail = `scrollWidth=${diag.scrollWidth} clientWidth=${diag.clientWidth} innerWidth=${diag.innerWidth}; `
        + `#stats 밖 요소: ${diag.inStats.join(' | ') || '없음'}; 고정 요소: ${diag.fixed.join(' | ') || '없음'}`;
      expect(diag.overflow, `${width}px 문서 가로 오버플로 (${detail})`).toBeLessThanOrEqual(0);
      expect(diag.inStats, `${width}px에서 화면 밖으로 나간 #stats 안 요소 (${detail})`).toEqual([]);
      expect(diag.fixed, `${width}px에서 화면 밖으로 나간 고정 요소 (${detail})`).toEqual([]);
    }
  });

  test('A11Y-02 320px 폭에서 읽기 화면이 넘치지 않고 select가 화면 안에 들어온다', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.evaluate(() => view('read'));
    await expect(page.locator('#read')).toBeVisible();
    expect(await hOverflow(page)).toBeLessThanOrEqual(0);
    const wide = await page.evaluate(() => {
      const limit = document.documentElement.clientWidth + 1;
      return [...document.querySelectorAll('#read select, #read input, #read button')]
        .filter((el) => el.getClientRects().length && el.getBoundingClientRect().right > limit)
        .map((el) => el.id || el.className || el.tagName);
    });
    expect(wide).toEqual([]);
    await page.evaluate(() => view('missa'));
    expect(await hOverflow(page)).toBeLessThanOrEqual(0);
  });

  test('A11Y-03 화면마다 h1이 하나이고, 전환하면 제목으로 초점·문서 제목이 바뀐다', async ({ page }) => {
    await expect(page.locator('main#main')).toHaveAttribute('tabindex', '-1');
    const screens = [
      ['missa', '오늘의 말씀'], ['home', '말씀의 길'], ['plan', '나만의 말씀의 길'], ['read', '성경 읽기'],
      ['notes', '말씀의 길 노트'], ['badges', '말씀의 길 인증'], ['stats', '나의 순례 지도'],
      ['guide', '사용 안내'], ['settings', '환경 설정']
    ];
    for (const [id, title] of screens) {
      await page.evaluate((v) => view(v), id);
      await expect(page.locator('main h1:visible'), `${id}: 보이는 h1은 정확히 하나`).toHaveCount(1);
      await expect(page.locator(`#${id} h1`)).toHaveText(title);
      await expect(page.locator(`#${id} h1`)).toBeFocused();
      await expect(page).toHaveTitle(new RegExp(title));
    }
  });

  test('A11Y-04 axe: 라이트·다크 모두 critical 위반과 색 대비 위반이 없다', async ({ page }) => {
    let AxeBuilder = null;
    try { const mod = require('@axe-core/playwright'); AxeBuilder = mod.default || mod.AxeBuilder; } catch (_) { /* 미설치 */ }
    test.skip(!AxeBuilder, '@axe-core/playwright가 설치되지 않았습니다: npm i -D @axe-core/playwright');
    for (const theme of ['light', 'dark']) {
      await page.evaluate((t) => { document.documentElement.setAttribute('data-theme', t); }, theme);
      for (const id of ['home', 'missa', 'plan', 'read', 'notes', 'badges', 'stats', 'guide', 'settings']) {
        await page.evaluate((v) => view(v), id);
        const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
        const bad = result.violations.filter((v) => v.impact === 'critical' || v.id === 'color-contrast' || v.id === 'label' || v.id === 'select-name');
        expect(bad.map((v) => `${theme}/${id}: ${v.id} (${v.nodes.length})`), `${theme}/${id}`).toEqual([]);
      }
    }
  });

  test('A11Y-05 절 번호 체크를 끄면 번호 없이, 켜면 번호를 붙여 복사한다', async ({ page }) => {
    await page.evaluate(() => {
      document.getElementById('read').classList.remove('hidden');
      currentVerses = [
        { n: 1, text: '한처음에 하느님께서 하늘과 땅을 창조하셨다.' },
        { n: 2, text: '땅은 아직 꼴을 갖추지 못하고 비어 있었는데, 어둠이 심연을 덮고 하느님의 영이 그 물 위를 감돌고 있었다.' }
      ];
      selectedBook = 0; selectedChapter = 1;
      window.__copied = null;
      window.copyText = async (t) => { window.__copied = t; return true; };
      toggleSelectMode(true); toggleSelectVerse(1); toggleSelectVerse(2);
    });
    const checkbox = page.locator('#copyNums');
    await expect(checkbox).toBeVisible();
    await expect(checkbox).toBeChecked();
    await page.locator('#selectBar [data-action="doCopyVerses"]').click();
    const withNums = await page.evaluate(() => window.__copied);
    expect(withNums).toContain('\n1 한처음에 하느님께서 하늘과 땅을 창조하셨다.');
    expect(withNums).toContain('\n2 땅은 아직 꼴을 갖추지 못하고 비어 있었는데, 어둠이 심연을 덮고 하느님의 영이 그 물 위를 감돌고 있었다.');

    await checkbox.uncheck();
    await page.locator('#selectBar [data-action="doCopyVerses"]').click();
    const noNums = await page.evaluate(() => window.__copied);
    expect(noNums).toContain('한처음에 하느님께서 하늘과 땅을 창조하셨다. 땅은 아직 꼴을 갖추지 못하고 비어 있었는데, 어둠이 심연을 덮고 하느님의 영이 그 물 위를 감돌고 있었다.');
    expect(noNums).not.toContain('\n1 한처음에');
    expect(noNums).not.toContain('\n2 땅은');
  });
});
