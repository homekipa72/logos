'use strict';
/**
 * Smoke E2E: data-action 네비·CSP·주요 화면 전환이 모듈 분리 이후에도 동작하는지 확인합니다.
 */
const { test, expect } = require('@playwright/test');

const PLAN_ID = 'pw-logos-home-stats-read';
const JUDE_BOOK_INDEX = 71; // data.js의 성경 책 목록에서 유다서

function todayLocal() {
  const d = new Date();
  const offset = d.getTimezoneOffset();
  return new Date(d.getTime() - offset * 60_000).toISOString().slice(0, 10);
}

async function seedOneChapterPlan(page) {
  const plan = {
    id: PLAN_ID,
    name: 'PW 이어 읽기 검사',
    planType: 'customBooks',
    customBookSet: [JUDE_BOOK_INDEX],
    customPeriodSet: [],
    start: todayLocal(),
    days: 1,
    skipSundays: false,
    paceMode: 'fixed',
    catchUp: 'fixed',
  };
  await page.addInitScript(({ plan, planId }) => {
    const seededKey = `pw-state-seeded:${planId}`;
    if (sessionStorage.getItem(seededKey) === '1') return;
    localStorage.clear();
    localStorage.setItem('savedPlans', JSON.stringify([plan]));
    localStorage.setItem('activePlanId', planId);
    localStorage.setItem('planReadingState_v1', JSON.stringify({}));
    localStorage.setItem('cumulativeReading_v1', JSON.stringify({}));
    localStorage.setItem('completedPlans_v1', JSON.stringify([]));
    localStorage.setItem('verseShelf_v1', JSON.stringify([]));
    localStorage.setItem('planReadingMigrated_v1', '1');
    sessionStorage.setItem(seededKey, '1');
  }, { plan, planId: PLAN_ID });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect.poll(() => page.evaluate(() => {
    const raw = localStorage.getItem('savedPlans');
    return raw ? JSON.parse(raw).some((p) => p.id === 'pw-logos-home-stats-read') : false;
  })).toBe(true);
}

test.describe('UI smoke after modularization', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
  });

  test('v197 메인: 시작 창 없이 통독 프로그램 세 권만 보여준다', async ({ page }) => {
    await expect(page.locator('#startWindow')).toHaveCount(0);
    await expect(page.locator('#home .library-select-heading')).toHaveText('첫 여정을 골라 보세요');
    await expect(page.locator('#logosProgramList .library-select-book')).toHaveCount(3);
    await expect(page.locator('#logosProgramList .library-select-open')).toContainText('말씀의 길');
    await expect(page.locator('#logosProgramList .library-mini-books')).toHaveCount(0);
    await expect(page.locator('.bottom-nav')).toHaveCount(0);
    await page.locator('[data-action="selectLibraryBook"][data-arg="program40"]').click();
    await expect(page.locator('#logosProgramList .library-select-open')).toContainText('영상 강의');
    await expect(page.locator('#logosProgramList .library-select-open')).toContainText('주간 증표와 퍼즐');
    await expect(page.locator('#logosProgramList .library-select-cta')).toHaveText('이 여정 시작하기');
  });

  test('홈이 로드되고 상단 버튼과 로고로 화면이 바뀐다', async ({ page }) => {
    await expect(page.locator('#home')).toBeVisible();
    await expect(page.locator('.bottom-nav')).toHaveCount(0);

    await page.locator('.top-tool-btn[aria-label="설정"]').click();
    await expect(page.locator('#settings')).toBeVisible();

    await page.evaluate(() => view('stats'));
    await expect(page.locator('#stats')).toBeVisible();
    // 설계 2-5번: 계획이 없어도 이번 주 요약이 그려진다 (계산 중 문구가 아니다).
    await expect(page.locator('#weeklySummary')).toHaveText('저장된 계획이 없습니다.');

    await page.locator('.brand-home-btn').click();
    await expect(page.locator('#home')).toBeVisible();
  });

  test('v197: 계획 없으면 펼쳐진 책 안에서 여정을 시작한다', async ({ page }) => {
    await expect(page.locator('#logosProgramList .library-select-open')).toContainText('말씀의 길');
    await expect(page.locator('#logosProgramList .library-select-cta')).toHaveText('이 여정 시작하기');
    await page.locator('.top-tool-btn[aria-label="안내"]').click();
    await expect(page.locator('#guide')).toBeVisible();
    await page.locator('.brand-home-btn').click();
    await expect(page.locator('#home')).toBeVisible();
    await page.locator('#logosProgramList .library-select-cta').click();
    await expect(page.locator('#plan')).toBeVisible();
  });

  test('설계 3 단계 1: 읽을 분량이 남으면 대표 버튼은 말씀의 길 이어 읽기', async ({ page }) => {
    const plan = {
      id: 'pw-d3s1-continue', name: '전체통독', planType: 'all',
      customBookSet: [], customPeriodSet: [],
      start: await page.evaluate(() => {
        const d = new Date();
        d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
        return d.toISOString().slice(0, 10);
      }),
      days: 365, skipSundays: false, paceMode: 'fixed', catchUp: 'fixed'
    };
    await page.evaluate((fixture) => {
      localStorage.setItem('savedPlans', JSON.stringify([fixture]));
      localStorage.setItem('activePlanId', fixture.id);
      localStorage.setItem('planReadingState_v1', JSON.stringify({}));
    }, plan);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#logosProgramList .library-go-btn')).toHaveText('이어 읽기');
    await expect(page.locator('#logosProgramList .library-today-portion')).toContainText('오늘의 분량');
    // v198: 진행 책을 누르면 진입 화면 없이 본문이 바로 열린다.
    await page.locator('.library-book-go[data-action="programPrimary"][data-arg="malssumgil"]').click();
    await expect(page.locator('#read')).toBeVisible();
    await expect(page.locator('#chapterHeading')).toHaveText('창세기 1장');
  });

  test('설계 3 단계 1: 오늘 완료 + 밀림이 있으면 대표 버튼은 말씀의 길 이어 읽기', async ({ page }) => {
    const plan = {
      id: 'pw-d3s1-backlog', name: '전체통독', planType: 'all',
      customBookSet: [], customPeriodSet: [],
      start: await page.evaluate(() => {
        const d = new Date(); d.setDate(d.getDate() - 2);
        d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
        return d.toISOString().slice(0, 10);
      }),
      days: 365, skipSundays: false, paceMode: 'fixed', catchUp: 'fixed'
    };
    await page.evaluate((fixture) => {
      const chapters = {};
      for (let c = 8; c <= 10; c++) chapters['0:' + c] = true; // 오늘 분량(창세기 8–10장) 완료
      localStorage.setItem('savedPlans', JSON.stringify([fixture]));
      localStorage.setItem('activePlanId', fixture.id);
      localStorage.setItem('planReadingState_v1', JSON.stringify({ [fixture.id]: { chapters, verses: {} } }));
    }, plan);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#logosProgramList .library-go-btn')).toHaveText('이어 읽기');
    await expect(page.locator('#logosProgramList .library-active-label')).toHaveCount(0); // v201
    // v198: 진행 책을 누르면 진입 화면 없이 본문이 바로 열린다.
    await page.locator('.library-book-go[data-action="programPrimary"][data-arg="malssumgil"]').click();
    await expect(page.locator('#read')).toBeVisible();
    await expect(page.locator('#chapterHeading')).toHaveText('창세기 1장');
  });

  test('v208: 오늘 모두 끝남이면 진행 책에 오늘 분량 완료를 표시한다', async ({ page }) => {
    // 오늘 분량(1일차 1–25장)은 다 읽었고, 아직 남은 분량(2일차)이 있어 계획이
    // 완료 아카이브로 넘어가지 않는 상태. (전부 다 읽은 계획은 로드 시 완료
    // 기록으로 옮겨져 계획 없음 상태가 되므로, 오늘 완료 상태는 이렇게 만든다.)
    const plan = {
      id: 'pw-d3s1-done', name: '전체통독', planType: 'all',
      customBookSet: [], customPeriodSet: [],
      start: await page.evaluate(() => {
        const d = new Date();
        d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
        return d.toISOString().slice(0, 10);
      }),
      days: 365, skipSundays: false, paceMode: 'fixed', catchUp: 'fixed'
    };
    await page.evaluate((fixture) => {
      const chapters = {};
      for (let c = 1; c <= 3; c++) chapters['0:' + c] = true; // 오늘 분량(창세기 1–3장) 완료
      localStorage.setItem('savedPlans', JSON.stringify([fixture]));
      localStorage.setItem('activePlanId', fixture.id);
      localStorage.setItem('planReadingState_v1', JSON.stringify({ [fixture.id]: { chapters, verses: {} } }));
    }, plan);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#logosProgramList .library-go-btn')).toHaveText('이어 읽기');
    await expect(page.locator('#logosProgramList .library-active-label')).toHaveCount(0); // v201
    // 순례 지도는 진행 책 안 버튼으로 간다.
    await page.locator('#logosProgramList .library-go-btn').click();
    await page.locator('#read .pilgrim-top-menu [data-action="openPilgrimMap"]').click();
    await expect(page.locator('#stats')).toBeVisible();
    await expect(page.locator('#stats h1')).toHaveText('말씀의 길 순례 지도');
    // v198: 말씀의 길 상단 메뉴와 중단·삭제 관리 영역, 돌아가기 버튼.
    await expect(page.locator('#stats .pilgrim-top-menu')).toContainText('주차 목록');
    await expect(page.locator('#stats .pilgrim-top-menu')).toContainText('순례 계획');
    await expect(page.locator('#stats .pilgrim-top-menu')).not.toContainText('묵상 노트');
    await expect(page.locator('#stats .pilgrim-top-menu [aria-current="page"]')).toHaveText('순례 지도');
    await expect(page.locator('#stats [data-action="pauseProgram"]')).toHaveCount(0);
    await expect(page.locator('#stats [data-action="deleteProgram"]')).toHaveCount(0);
    await page.locator('#stats .pilgrim-top-menu [data-action="openPilgrimWeeks"]').click();
    await expect(page.locator('#programEntry [data-action="pauseProgram"]')).toHaveCount(0);
    await expect(page.locator('#programEntry [data-action="deleteProgram"]')).toHaveCount(0);
    // v206: 주차 목록에서 순례 계획을 누르면 읽기 화면 계획이 펼쳐지고 중단·삭제가 그 아래에 있다.
    await page.locator('#programEntry .plan-toggle-btn').click();
    await expect(page.locator('#read')).toBeVisible();
    await expect(page.locator('#readPlanExpanded')).toBeVisible();
    await expect(page.locator('#read .plan-toggle-btn')).toHaveText('순례 계획');
    await expect(page.locator('#readPlanManage [data-action="pauseProgram"]')).toHaveCount(1);
    await expect(page.locator('#readPlanManage [data-action="deleteProgram"]')).toHaveCount(1);
    await expect(page.locator('#stats .nav-back-btn')).toHaveText('‹ 서재');
  });

  test('v202: 연대순 통독 이름과 앨범 전체 화면 직접 진입', async ({ page }) => {
    const plan = {
      id: 'pw-v202-chrono', name: '2026연대순', planType: 'chrono',
      customBookSet: [], customPeriodSet: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      start: await page.evaluate(() => {
        const d = new Date();
        d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
        return d.toISOString().slice(0, 10);
      }),
      days: 365, skipSundays: false, paceMode: 'fixed', catchUp: 'fixed'
    };
    await page.evaluate((fixture) => {
      localStorage.setItem('savedPlans', JSON.stringify([fixture]));
      localStorage.setItem('activePlanId', fixture.id);
      localStorage.setItem('planReadingState_v1', JSON.stringify({}));
      localStorage.setItem('chapterRead_v1', JSON.stringify({ '0:1': true }));
    }, plan);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#logosProgramList .library-active')).toContainText('연대순 통독');
    await expect(page.locator('#navReadBtn')).toHaveText('연대순 통독 걷기');
    // v202: 진행 중·진행률·이어 읽기는 같은 알약 높이로 한 줄에 있고 책 아래 빈 공간이 없다.
    const activePills = await page.evaluate(() => {
      const items = [...document.querySelectorAll('#logosProgramList .library-active .library-book-chip, #logosProgramList .library-active .library-book-go')];
      const book = document.querySelector('#logosProgramList .library-active .library-book-large');
      return {
        texts: items.map((el) => el.textContent.trim()),
        tops: items.map((el) => Math.round(el.getBoundingClientRect().top)),
        heights: items.map((el) => Math.round(el.getBoundingClientRect().height)),
        bookHeight: Math.round(book.getBoundingClientRect().height)
      };
    });
    expect(activePills.texts[0]).toBe('진행 중');
    expect(activePills.texts[1]).toMatch(/^\d+%$/);
    expect(activePills.texts[2]).toBe('이어 읽기');
    expect(new Set(activePills.tops).size).toBe(1);
    expect(new Set(activePills.heights).size).toBe(1);
    expect(activePills.bookHeight).toBeLessThan(380); // v208: 오늘 분량 안내만큼 커진다

    // 앨범 책은 연대순 통독별 화면이 아니라 전체 앨범으로 바로 간다.
    await page.locator('.library-book-album[data-action="openAllAlbum"][data-arg="badges"]').click();
    await expect(page.locator('#badges')).toBeVisible();
    await expect(page.locator('#albumTitle')).toHaveText('증표·인증서 앨범');
    await expect(page.locator('#albumDesc')).toContainText('모든 프로그램에서 받은');
    await expect(page.locator('#albumScopeActions .program40-top-item')).toHaveText(['전체', '말씀의 길', '연대순 통독', '성경통독 40주간']);
    await expect(page.locator('#albumScopeActions [data-arg="all"]')).toHaveClass(/on/);
    await expect(page.locator('#badgeGrid')).toContainText('연대순 통독 순례 중');
    await expect(page.locator('#badgeGrid')).not.toContainText('말씀의 길 순례 중');
    await page.locator('#badges .nav-back-btn').click();
    await expect(page.locator('#home')).toBeVisible();

    // 읽기 화면과 계획 카드도 연대순 통독으로 표시한다.
    await page.locator('#logosProgramList .library-go-btn').click();
    await expect(page.locator('#read')).toBeVisible();
    await expect(page.locator('#readTitle')).toHaveText('연대순 통독 걷기');
    await expect(page.locator('#readPlanCompact')).toContainText('연대순 통독 계획');
    await expect(page.locator('#readBodyCard')).toBeVisible();
    await expect(page.locator('#read .plan-toggle-btn')).toHaveText('통독 계획');
    await page.locator('#read .plan-toggle-btn').click();
    await expect(page.locator('#read .plan-toggle-btn')).toHaveText('통독 계획');
    await expect(page.locator('#readPlanBar h3')).toHaveText('연대순 통독 걷기 계획');
    // v202: 통독 계획을 펼치면 성경 본문 선택·본문·장 이동이 보이지 않는다.
    await expect(page.locator('#readSelectCard')).toBeHidden();
    await expect(page.locator('#readBodyCard')).toBeHidden();
    await expect(page.locator('#readTypeBar')).toBeHidden();
    await expect(page.locator('#readNavFloat')).toBeHidden();

    // 계획에서 분량을 고르면 본문으로 돌아간다.
    await page.locator('#readPlanPreview details.read-today-details summary').click();
    await page.locator('#readPlanPreview [data-action="selectBookChapter"]').first().click();
    await expect(page.locator('#readPlanBar')).toBeHidden();
    await expect(page.locator('#readBodyCard')).toBeVisible();
    await expect(page.locator('#chapterHeading')).toHaveText('창세기 1장');

    // 다시 통독 계획을 열어 수정 화면으로 간다.
    await page.locator('#read .plan-toggle-btn').click();
    await expect(page.locator('#readPlanExpanded')).toBeVisible();
    await expect(page.locator('#readBodyCard')).toBeHidden();

    // 계획 수정 화면도 연대순 통독 이름으로 표시한다.
    await page.locator('#btnEditPlan').click();
    await expect(page.locator('#plan')).toBeVisible();
    await expect(page.locator('#planNameHeading')).toHaveText('1. 연대순 통독 이름 설정');
    await expect(page.locator('#planNameLabel')).toHaveText('연대순 통독 이름');
    await expect(page.locator('#planStartHeading')).toHaveText('3. 연대순 통독 시작일');
    await expect(page.locator('#planSettingsHeading')).toContainText('4. 연대순 통독 설정');
    await expect(page.locator('#planWalkBtn')).toHaveText('연대순 통독 걷기');
    // v206: 수정 화면에 현재 계획 값이 채워져 있다.
    await expect(page.locator('#planName')).toHaveValue('2026연대순');
    await expect(page.locator('#start')).toHaveValue(plan.start);
    await expect(page.locator('#autoDays')).toHaveValue('365');
    await expect(page.locator('#planSaveBtn')).toHaveText('수정 저장');
    await expect(page.locator('#planEditCancelBtn')).toBeVisible();
    // 취소하면 펼쳐진 통독 계획 한 화면(요약+상세)으로 돌아오고 값은 그대로다.
    await page.locator('#planEditCancelBtn').click();
    await expect(page.locator('#read')).toBeVisible();
    await expect(page.locator('#readPlanCompact')).toBeVisible();
    await expect(page.locator('#readPlanExpanded')).toBeVisible();
    await expect(page.locator('#readPlanCompact')).toContainText('2026연대순');
    await expect(page.locator('#readPlanManage [data-action="pauseProgram"]')).toHaveCount(1);
    // 다시 수정해 저장하면 반영되고 통독 계획 화면으로 돌아온다.
    await page.locator('#btnEditPlan').click();
    await expect(page.locator('#plan')).toBeVisible();
    await page.locator('#planName').fill('2026연대순 수정');
    await page.locator('#planSaveBtn').click();
    await expect(page.locator('#appDialog')).toBeVisible();
    await expect(page.locator('#appDialogOk')).toHaveText('통독 계획으로 돌아가기');
    await page.locator('#appDialogOk').click();
    await expect(page.locator('#read')).toBeVisible();
    await expect(page.locator('#readPlanExpanded')).toBeVisible();
    await expect(page.locator('#readPlanCompact')).toContainText('2026연대순 수정');
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('savedPlans') || '[]'));
    expect(saved[0].name).toBe('2026연대순 수정');
  });

  test('v203: 처음 안내 입구와 기간·분량 단계, 진행 중 궁금할 때 찾기', async ({ page }) => {
    await expect(page.locator('.library-first-guide')).toHaveText('처음 오셨나요? 따라 하며 시작하기 →');
    await page.locator('.library-first-guide').click();
    await expect(page.locator('#guidePageTitle')).toHaveText('Logos Library 안내');
    await expect(page.locator('#guideContent')).toContainText('로그인 없이 시작할 수 있습니다');
    await page.locator('#guideContent .guide-progress-dot[data-arg="2"]').click();
    await expect(page.locator('#guideContent')).toContainText('기간으로 정하기');
    await expect(page.locator('#guideContent')).toContainText('종료일로 정하기');
    const plan = {
      id: 'pw-v203-guide', name: '안내 검사', planType: 'all',
      customBookSet: [], customPeriodSet: [],
      start: await page.evaluate(() => {
        const d = new Date();
        d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
        return d.toISOString().slice(0, 10);
      }),
      days: 365, skipSundays: false, paceMode: 'fixed', catchUp: 'fixed'
    };
    await page.evaluate((fixture) => {
      localStorage.setItem('savedPlans', JSON.stringify([fixture]));
      localStorage.setItem('activePlanId', fixture.id);
      localStorage.setItem('planReadingState_v1', JSON.stringify({}));
    }, plan);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('.library-book-guide').click();
    await expect(page.getByRole('tab', { name: '궁금할 때 찾기' })).toHaveAttribute('aria-selected', 'true');
    await page.locator('#guideContent [data-action="setGuideHelpCategory"][data-arg="pace"]').click();
    await expect(page.locator('#guideContent .guide-faq')).toHaveCount(3);
    await expect(page.locator('#guideContent')).toContainText('기간·분량을 바꾸고 싶어요');
  });

  test('v204: 한 줄 입구·책등 설명·설정 목차·노트 작성 안내', async ({ page }) => {
    await expect(page.locator('.library-quick-links button')).toHaveText(['오늘의 말씀', '묵상 노트', '증표·인증서']);
    await expect(page.locator('.library-spine-desc')).toContainText(['시간 순서', '성경통독과 영상 강의']);
    const guideColor = await page.locator('.library-first-guide').evaluate((el) => getComputedStyle(el).color);
    expect(guideColor).not.toBe('rgb(255, 255, 255)');
    await page.locator('.library-quick-links [data-arg="all"]').click();
    await expect(page.locator('#notes')).toBeVisible();
    await expect(page.locator('#noteWriteGuide')).toContainText('주차 목록에서 날마다 작성');
    await page.locator('#notes .nav-back-btn').click();
    await expect(page.locator('#home')).toBeVisible();
    await page.locator('.top-settings-btn').click();
    await expect(page.locator('.settings-toc button')).toHaveCount(7);
    await page.locator('.settings-toc [data-arg="settingsBackup"]').click();
    await expect(page.locator('#settingsBackup')).toBeInViewport();
  });

  test('홈 3단계: 순례 지도에 책 점이 없고, 책 목록 행을 누르면 바로 읽기 화면으로 간다', async ({ page }) => {
    await page.evaluate(() => view('stats'));
    await expect(page.locator('#stats')).toBeVisible();
    await expect(page.locator('#stats h1')).toHaveText('말씀의 길 순례 지도');
    await expect(page.locator('#pilgrimMapMilestone')).toHaveText('전체 진도 · 다음 이정표 · 창세기에서 탈출기로');
    await expect(page.locator('#pilgrimMapNext')).toContainText('다음 읽을 곳');
    await expect(page.locator('#pilgrimMap .pilgrim-dot')).toHaveCount(0);
    await expect(page.locator('#pilgrimMapDetail')).toHaveCount(0);
    // 모세오경 범위 카드에는 범위 이름 옆 이어서 읽기 알약이 있다.
    await expect(page.locator('[data-era="pentateuch"] .pilgrim-detail-cta')).toHaveText('이어서 읽기');

    await page.locator('[data-era="pentateuch"] .pilgrim-era-toggle').click();
    await page.locator('.pilgrim-book-row-btn[data-book="2"]').click();
    await expect(page.locator('#read')).toBeVisible();
    await expect(page.locator('#verseBook')).toHaveValue('2');
  });

  test('환경 설정은 테마·읽기 표시·각주 설정을 저장하고 다시 적용한다', async ({ page }) => {
    await page.locator('.top-tool-btn[aria-label="설정"]').click();
    await page.locator('#themePrefSelect').selectOption('dark');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.locator('#fontSize').selectOption('22');
    // v171: 폰(390px)에서는 글꼴 선택이 숨겨져 있어, 저장 경로 확인은 강제 선택으로 한다.
    // 글꼴 선택 자체는 웹에서 그대로 보이고, 저장된 값은 동기화로 폰에도 따라간다.
    await page.locator('#fontFamily').selectOption('sans-serif', { force: true });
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
    await page.locator('.top-tool-btn[aria-label="설정"]').click();
    await expect(page.locator('#themePrefSelect')).toHaveValue('dark');
    await expect(page.locator('#fontSize')).toHaveValue('22');
    await expect(page.locator('#fontFamily')).toHaveValue('sans-serif');
    await expect(page.locator('#lineHeight')).toHaveValue('2.4');
    await expect(page.locator('#hideNotes')).toBeChecked();
  });

  test('데스크톱 사이드 메뉴에서도 사용방법 화면을 연다', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(page.locator('.top-tools')).toBeHidden();
    await page.locator('.nav button[data-v="guide"]').click();
    await expect(page.locator('#guide')).toBeVisible();
    await expect(page.locator('#guideContent .guide-progress-dot')).toHaveCount(6);
  });

  test('매일미사 화면 진입과 data-action 버튼이 존재한다', async ({ page }) => {
    // v198: 오늘의 말씀은 진입 화면 없이 매일미사로 바로 간다.
    await page.evaluate(() => openProgramEntry('today'));
    await expect(page.locator('#missa')).toBeVisible();
    await expect(page.locator('#missaPrev[data-action="moveMissaDate"]')).toHaveCount(1);
    await expect(page.locator('#missaToday[data-action="loadMissa"]')).toHaveCount(1);
  });

  test('v198: 오늘의 말씀에서 돌아가기로 서재에 돌아간다', async ({ page }) => {
    await page.evaluate(() => openProgramEntry('today'));
    await expect(page.locator('#missa')).toBeVisible();
    await expect(page.locator('#missa [data-action="navBack"]')).toHaveText('‹ 서재');
    await expect(page.locator('#missa .missa-sub')).toHaveText('오늘의 전례독서와 복음 · 매일미사');
    await page.locator('#missa [data-action="navBack"]').click();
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
      '/js/navigation.js', '/js/dialogs.js', '/js/verse-selection.js', '/js/verse-shelf.js',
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

  test('구절 보관함 UI가 없다 — 선택 바는 전체·공유·구절 묵상·닫기만 둔다 (6단계)', async ({ page }) => {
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
    // v171: 구절 선택 설명은 보이고, 화면 위쪽에 고정(sticky)된다.
    await expect(page.locator('#selectHint')).toBeVisible();
    await expect(page.locator('#selectHint')).toHaveCSS('position', 'sticky');
    await expect(page.locator('#selectBar [data-action="selectAllVerses"]')).toBeVisible();
    await expect(page.locator('#selectBar [data-action="doCopyVerses"]')).toBeVisible();
    await expect(page.locator('#selectBar [data-action="openSelectedVerseNote"]')).toBeVisible();
    await expect(page.locator('#selectBar')).not.toContainText('묵상 노트');
    await expect(page.locator('#selectBar [data-action="clearSelectMode"]')).toBeVisible();
    await expect(page.locator('#selectBar [data-action="saveSelectedShelf"]')).toHaveCount(0);
    await expect(page.locator('#selectBar [data-action="openSelectedVerseCard"]')).toHaveCount(0);
    await page.locator('#selectBar [data-action="clearSelectMode"]').click();
    await expect(page.locator('#selectBar')).toBeHidden();

    await page.evaluate(() => view('notes'));
    await expect(page.locator('#verseShelfSection')).toHaveCount(0);
    await expect(page.locator('#verseShelfList')).toHaveCount(0);
    // 보관 기록 데이터는 그대로 둔다 — 저장 함수가 여전히 동작한다.
    // (CI run 135에서 뜬 'page.evaluate: Test ended' 원인:
    // expect(page.evaluate(...))는 Promise를 기다리지 않아서,
    // 평가가 끝나기 전에 테스트가 끝나면 페이지가 닫히며 잘린다.
    // evaluate를 먼저 await한 뒤 값으로 단언한다.)
    const hasAddVerseShelf = await page.evaluate(() => typeof addVerseShelf === 'function');
    await expect(hasAddVerseShelf).toBeTruthy();
  });

  test('사용방법 메뉴에서 여정 단계와 FAQ로 기존 기능으로 이동한다', async ({ page }) => {
    await page.locator('.top-tool-btn[aria-label="안내"]').click();
    await expect(page.locator('#guide')).toBeVisible();
    await expect(page.getByRole('tab', { name: '처음 시작하기' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#guideContent .guide-progress-dot')).toHaveCount(6);
    await expect(page.locator('#guideContent')).toContainText('로그인 없이 시작할 수 있습니다');
    await page.locator('#guideContent .guide-progress-dot[data-arg="2"]').click();
    await expect(page.locator('#guideContent')).toContainText('기간과 하루 분량을 정하세요');
    await expect(page.locator('#guideContent')).toContainText('하루 분량으로 정하기');
    await page.locator('#guideContent [data-action="setGuideMode"][data-arg="help"]').click();
    await expect(page.locator('#guideContent .guide-faq')).toHaveCount(14);
    await page.locator('#guideContent [data-action="setGuideHelpCategory"][data-arg="pace"]').click();
    await expect(page.locator('#guideContent .guide-faq')).toHaveCount(3);
    await page.locator('#guideContent [data-action="setGuideHelpCategory"][data-arg="all"]').click();
    await expect(page.locator('#guideContent')).toContainText('성경통독 40주간');
    await expect(page.locator('#guideContent')).toContainText('90% 이상 시청하면 완료되고');
    const destinations = [
      ['plan', '#plan'], ['missa', '#missa'], ['notes', '#notes'],
      ['badges', '#badges'], ['program40', '#program40'],
      ['settingsBackup', '#settings'], ['settingsReading', '#settings']
    ];
    await page.evaluate(() => document.querySelectorAll('#guideContent .guide-faq').forEach(d => { d.open = true; }));
    await page.locator('#guideContent [data-action="openGuideDestination"][data-arg="program40"]').first().click();
    await expect(page.locator('#program40')).toBeVisible();
    await expect(page.locator('#program40Root')).toContainText('첫날부터 엿샛날까지');
    await page.locator('#program40Root [data-arg="week:1"]').click();
    await expect(page.locator('#program40Root')).toContainText('첫날');
    await expect(page.locator('#program40Root')).toContainText('이렛날');
    await expect(page.locator('#program40Root')).not.toContainText('첫날 · 월요일');
    await page.locator('#program40Root [data-arg="weekday-display:on"]').click();
    await page.locator('#program40Root [data-arg="start-weekday:3"]').click();
    await expect(page.locator('#program40Root')).toContainText('수요일');
    await expect(page.locator('#program40Root')).toContainText('화요일');
    // v188: 주차 상세에도 상단 메뉴가 있고 하단 중복 버튼은 없으며 메뉴는 고정된다.
    await expect(page.locator('#program40Root .program40-top-menu')).toContainText('주차 목록');
    await expect(page.locator('#program40Root')).not.toContainText('주 목록으로');
    const menuPosition = await page.evaluate(() =>
      getComputedStyle(document.querySelector('#program40Root .program40-top-menu')).position);
    expect(menuPosition).toBe('sticky');
    // v185: 상단 항목 메뉴로 주차 목록 ↔ 증표·인증서를 오간다.
    await page.locator('#program40Root [data-arg="weeks"]').click();
    await expect(page.locator('#program40Root .program40-top-menu')).toContainText('증표·인증서');
    await page.locator('#program40Root .program40-top-menu [data-arg="certs"]').click();
    await expect(page.locator('#program40Root')).toContainText('요한 1,14');
    await expect(page.locator('#program40Root')).toContainText('열린 조각');
    await page.locator('#program40Root .program40-top-menu [data-arg="weeks"]').click();
    await expect(page.locator('#program40Root')).toContainText('41주 여정');
    // v207: 40주간 안 묵상 노트에는 다른 기록 보기 메뉴가 없다.
    await page.locator('#program40Root .program40-top-menu [data-arg="notes"]').click();
    await expect(page.locator('#program40Root')).toContainText('묵상 노트');
    await expect(page.locator('#program40Root')).not.toContainText('다른 기록 보기');
    await expect(page.locator('#program40Root .program-scope-menu')).toHaveCount(0);
    await page.locator('.top-tool-btn[aria-label="안내"]').click();
    for (const [destination, section] of destinations) {
      await page.locator('#guideContent [data-action="setGuideMode"][data-arg="help"]').click();
      await page.evaluate(() => document.querySelectorAll('#guideContent .guide-faq').forEach(d => { d.open = true; }));
      await page.locator('#guideContent [data-action="openGuideDestination"][data-arg="' + destination + '"]').first().click();
      await expect(page.locator(section)).toBeVisible();
      await page.locator('.top-tool-btn[aria-label="안내"]').click();
    }
  });

  // ---- 설계 2-1번: 순례 만들기 범위 통합 ----
  test('v208: 순례 만들기 범위는 고정 표시, 연대순 계획 편집은 확인창 없이 바로', async ({ page }) => {
    await page.evaluate(() => view('plan'));
    await expect(page.locator('#plan')).toBeVisible();
    await expect(page.locator('#plan select#planType')).toHaveCount(0);
    await expect(page.locator('#planTypeFixedLabel')).toHaveText('전체통독');
    await expect(page.locator('#customPeriods')).toHaveCount(0);
    await expect(page.locator('#customBooksPanel')).toHaveCount(0);
    await expect(page.locator('#rangePreview')).toHaveCount(0);
    // 연대순 책으로 시작하면 범위가 연대순으로 고정되고 안내 카드가 보인다.
    await page.evaluate(() => { setPlanTypeSelectValue('chrono'); onPlanTypeChange(); });
    await expect(page.locator('#planTypeFixedLabel')).toHaveText('연대순 통독');
    await expect(page.locator('#chronoInfoCard')).toBeVisible();
    await expect(page.locator('#chronoInfoCard')).toContainText('연대순 통독은 아래');
    // 연대순 계획을 심고 편집하면 확인창 없이 바로 수정 화면으로 간다.
    const plan = {
      id: 'pw-chrono-edit', name: '연대순 계획', planType: 'chrono',
      customPeriodSet: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], customBookSet: [],
      start: '2026-12-06', days: 365, skipSundays: false, paceMode: 'fixed'
    };
    await page.evaluate((fixture) => {
      localStorage.setItem('savedPlans', JSON.stringify([fixture]));
      localStorage.setItem('activePlanId', fixture.id);
      localStorage.setItem('planReadingState_v1', JSON.stringify({}));
    }, plan);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.evaluate(() => view('read'));
    await page.locator('#read .plan-toggle-btn').click();
    await page.locator('#btnEditPlan').click();
    await expect(page.locator('#appDialog')).toBeHidden();
    await expect(page.locator('#plan')).toBeVisible();
    await expect(page.locator('#planType')).toHaveValue('chrono');
    await expect(page.locator('#planTypeFixedLabel')).toHaveText('연대순 통독');
    await expect(page.locator('#chronoInfoCard')).toBeVisible();
  });

  // ---- 설계 2-7번: Logos Library 안내 순서 + 설계 2-4번: 백업 상태 공유 ----
  test('화면 정리: 안내 여정 순서, 지도 짧은 백업 안내와 설정 전체 상태', async ({ page }) => {
    await page.locator('.top-tool-btn[aria-label="안내"]').click();
    await expect(page.locator('#guide')).toBeVisible();
    await expect(page.locator('#guidePageTitle')).toHaveText('Logos Library 안내');
    const titles = await page.evaluate(() => window.logosGuideSteps.map((step) => step.title));
    expect(titles).toEqual(['로그인 없이 시작할 수 있습니다', '나에게 맞는 책을 고르세요', '기간과 하루 분량을 정하세요', '오늘 분량을 읽으세요', '짧게라도 묵상을 남기세요', '여정을 돌아보세요']);
    // 백업 상태: 지도에는 짧은 안내만, 환경 설정에 전체 상태가 있다.
    await page.evaluate(() => view('stats'));
    await expect(page.locator('#backupStatusCard')).toHaveCount(0);
    const mapText = await page.locator('#backupReminder').textContent();
    expect(mapText).toContain('백업');
    await page.locator('#backupReminder [data-action="gotoSettingsBackup"]').click();
    await expect(page.locator('#settings')).toBeVisible();
    // v152: 백업·동기화를 분리하고 설명을 줄였다. 두 카드 상태가 각각 보인다.
    const settingsText = await page.locator('#settingsBackupStatus').textContent();
    expect(settingsText).toContain('백업');
    const syncText = await page.locator('#settingsSyncStatus').textContent();
    expect(syncText).toContain('동기화');
    await expect(page.locator('#settingsOverall h3').first()).toHaveText('5. 전체 누적 기록');
    await expect(page.locator('#settingsBackup h3')).toHaveText('6. 백업');
    await expect(page.locator('#settingsSync h3')).toHaveText('7. 동기화');
  });

  // ---- 9단계: 시작 팝업(환영 모달)을 없앤다 ----
  test('9단계: 접속해도 시작 팝업이 뜨지 않고, 사용방법에 처음 안내 다시 보기가 없다', async ({ page }) => {
    await expect(page.locator('#onboardModal')).toHaveCount(0);
    await expect(page.locator('#home')).toBeVisible();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#onboardModal')).toHaveCount(0);
    await expect(page.locator('#home')).toBeVisible();

    await page.locator('.top-tool-btn[aria-label="안내"]').click();
    await expect(page.locator('[data-action="reopenGuideWelcome"]')).toHaveCount(0);
  });

  // ---- 사용방법 접근성·상태 시나리오 (명세 E2E-06~11) ----

  test('E2E-06 안내: 처음 시작하기와 궁금할 때 찾기가 보인다', async ({ page }) => {
    await page.locator('.top-tool-btn[aria-label="안내"]').click();
    await expect(page.locator('#guidePageTitle')).toHaveText('Logos Library 안내');
    await expect(page.locator('#guideContent .guide-progress-dot')).toHaveCount(6);
    await page.locator('#guideContent [data-action="setGuideMode"][data-arg="help"]').click();
    await expect(page.locator('#guideContent .guide-faq')).toHaveCount(14);
    await page.locator('#guideContent [data-action="setGuideHelpCategory"][data-arg="settings"]').click();
    await page.locator('#guideContent .guide-faq summary').first().click();
    await expect(page.locator('#guideContent .guide-faq').first()).toContainText('JSON');
  });

  test('E2E-07 안내에 깨진 이미지나 캡처 자리 표시가 없다', async ({ page }) => {
    await page.locator('.top-tool-btn[aria-label="안내"]').click();
    await expect(page.locator('#guideContent img')).toHaveCount(0);
    await expect(page.locator('.guide-capture-placeholder')).toHaveCount(0);
  });

  test('E2E-08 320px 폭에서도 사용방법 화면에 가로 스크롤이 생기지 않는다', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    await page.locator('.top-tool-btn[aria-label="안내"]').click();
    expect(await overflow()).toBeLessThanOrEqual(0);
    await page.locator('#guideContent .guide-progress-dot[data-arg="2"]').click();
    expect(await overflow()).toBeLessThanOrEqual(0);
    await page.locator('#guideContent [data-action="setGuideMode"][data-arg="help"]').click();
    await page.locator('#guideContent .guide-faq summary').first().click();
    expect(await overflow()).toBeLessThanOrEqual(0);
    await expect(page.locator('.bottom-nav')).toHaveCount(0);
  });

  test('E2E-10 브라우저 저장소가 막혀도 앱이 뜨고 사용방법이 표시된다', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(() => {
      const fail = () => { throw new Error('storage blocked'); };
      Storage.prototype.getItem = fail;
      Storage.prototype.setItem = fail;
      Storage.prototype.removeItem = fail;
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#onboardModal')).toHaveCount(0);
    await expect(page.locator('#home')).toBeVisible();
    await expect(page.locator('#startWindow')).toHaveCount(0);
    await page.locator('.top-tool-btn[aria-label="안내"]').click();
    await expect(page.locator('#guideContent .guide-progress-dot')).toHaveCount(6);
    expect(errors).toEqual([]);
  });

  test('E2E-11 오프라인에서도 사용방법 본문이 표시된다', async ({ page }) => {
    await page.locator('.top-tool-btn[aria-label="안내"]').click();
    await page.context().setOffline(true);
    try {
      await page.locator('.brand-home-btn').click();
      await page.locator('.top-tool-btn[aria-label="안내"]').click();
      await expect(page.locator('#guideContent .guide-progress-dot')).toHaveCount(6);
      await expect(page.locator('#guidePageTitle')).toHaveText('Logos Library 안내');
    } finally {
      await page.context().setOffline(false);
    }
  });

  test('동작 줄이기 설정에서도 안내 화면이 표시된다', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.locator('.top-tool-btn[aria-label="안내"]').click();
    await expect(page.locator('#guideContent .guide-progress-dot')).toHaveCount(6);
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
    await page.locator('#read .plan-toggle-btn').click(); // v161: 접힌 요약 펼치기
    const today = page.locator('#readPlanPreview details.read-today-details');
    await expect(today).toHaveCount(1);
    await expect(today.locator('summary')).toContainText('분량 목록 보기');
    await expect(today).not.toHaveAttribute('open', '');
    const sizes = await page.evaluate(() => ({
      progress: getComputedStyle(document.querySelector('#readPlanMeta')).fontSize,
      heading: getComputedStyle(document.querySelector('#readSelectCard h3')).fontSize
    }));
    expect(sizes.progress).toBe(sizes.heading);
    await today.locator('summary').click();
    await expect(today).toHaveAttribute('open', '');
  });

  test('범위 카드 펼치기 + 지도에서 보기 (통합 2단계)', async ({ page }) => {
    const plan = {
      id: 'pw-map-step2', name: '통합 2단계 검사', planType: 'all',
      customBookSet: [], customPeriodSet: [],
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
      const planChapters = {};
      for (let c = 1; c <= 50; c++) planChapters['0:' + c] = true;
      localStorage.setItem('planReadingState_v1', JSON.stringify({ [fixture.id]: { chapters: planChapters, verses: {} } }));
      const cr = {};
      for (let c = 1; c <= 50; c++) cr['0:' + c] = true; // 창세기 완독
      localStorage.setItem('chapterRead_v1', JSON.stringify(cr));
    }, plan);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.evaluate(() => view('stats'));
    // 창세기 완독 시드로 증표 수여 모달이 뜬다. 열려 있으면 닫고 진행한다.
    // (수여는 한 번만 뜨고 닫은 뒤에는 다시 뜨지 않는다.)
    const badgeClose = page.locator('#badgeModal [data-action="closeBadgeModal"]').first();
    if (await badgeClose.isVisible()) await badgeClose.click();
    // 설계 2-5번: 계획이 있으면 이번 주 요약이 그려진다 (계산 중 문구가 아니다).
    await expect(page.locator('#weeklySummary')).not.toContainText('기록을 계산하는 중입니다.');
    await expect(page.locator('#weeklySummary')).toContainText('이번 주 완료');
    // 진행 중 카드: 책별 행도, 성경 읽기·지도에서 보기 버튼도 없다 (v150).
    await expect(page.locator('#planItemProgress .stats-book-row')).toHaveCount(0);
    await expect(page.locator('#planItemProgress')).not.toContainText('지도에서 보기');
    await expect(page.locator('#planItemProgress')).not.toContainText('성경 읽기');
    // 모세오경 카드를 펼치면 책 5행이 보이고, 창세기 행에는 통독 완료·인증서 버튼이 있다.
    const pentateuch = page.locator('.pilgrim-era-card[data-era="pentateuch"]');
    await expect(pentateuch.locator('.pilgrim-book-list')).toHaveCount(0);
    await pentateuch.locator('.pilgrim-era-toggle').click();
    await expect(pentateuch.locator('.pilgrim-book-row')).toHaveCount(5);
    await expect(pentateuch.locator('.pilgrim-book-row[data-book="1"]')).toHaveClass(/is-selected/);
    await expect(pentateuch.locator('.pilgrim-book-row[data-book="0"]')).toContainText('통독 완료');
    await expect(pentateuch.locator('.pilgrim-book-row[data-book="0"]')).toContainText('50/50 · 100%');
    // 창세기 행: 완독했지만 인증서 미발급이라 인증서 발급 대기 버튼이 뜬다.
    await expect(pentateuch.locator('.pilgrim-book-row[data-book="0"]')).toContainText('인증서 발급 대기');
    // 레위기 행을 누르면 바로 읽기 화면으로 간다.
    await pentateuch.locator('.pilgrim-book-row[data-book="2"] .pilgrim-book-row-btn').click();
    await expect(page.locator('#read')).toBeVisible();
    await expect(page.locator('#verseBook')).toHaveValue('2');
  });

  test('계획 요약 공용 부품: 읽기 화면은 미리보기 형식, 순례 지도는 전체형 (통합 3단계)', async ({ page }) => {
    const plan = {
      id: 'pw-plan-summary', name: '통합 3단계 검사', planType: 'all',
      customBookSet: [], customPeriodSet: [],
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
      const read = {};
      for (let c = 1; c <= 50; c++) read['0:' + c] = 1;
      localStorage.setItem('chapterRead', JSON.stringify(read));
    }, plan);
    await page.reload({ waitUntil: 'domcontentloaded' });
    // 읽기 화면: 미리보기 형식 — 큰 제목(일차/기간·총 분량)과 이름·진도, 수정 버튼.
    await page.evaluate(() => view('read'));
    // v206: 요약은 compact 카드에, 상세 메타에는 범위만 중복 없이 보인다.
    await expect(page.locator('#readPlanCompact')).toContainText('통합 3단계 검사');
    await expect(page.locator('#readPlanCompact')).toContainText('0/1328');
    await expect(page.locator('#readPlanCompact')).toContainText('일차 / 1일 · 총 1328개 분량');
    await expect(page.locator('#readPlanMeta')).toContainText('범위');
    await expect(page.locator('#btnEditPlan')).toHaveText('수정');
    await expect(page.locator('#read .plan-toggle-btn')).toHaveText('순례 계획'); // v206: 라벨 고정
    // 순례 지도: 전체형 — 구약·신약 미니 막대가 보이고, 오늘·밀림 행과
    // 성경 읽기·지도에서 보기 버튼은 감춘다 (v150).
    await page.evaluate(() => view('stats'));
    await expect(page.locator('#planItemProgress')).toContainText('구약');
    await expect(page.locator('#planItemProgress')).toContainText('신약');
    await expect(page.locator('#planItemProgress')).not.toContainText('밀림');
    await expect(page.locator('#planItemProgress')).not.toContainText('지도에서 보기');
    // v199: 순례 지도 목차는 세 항목이고 전체 누적은 환경 설정으로 옮겼다.
    await expect(page.locator('#stats .stats-toc button')).toHaveCount(3);
    await expect(page.locator('#stats .stats-toc')).toContainText('1. 말씀의 길 순례 지도');
    await expect(page.locator('#stats .stats-toc')).toContainText('2. 이번 주 말씀의 길 요약');
    await expect(page.locator('#stats .stats-toc')).toContainText('3. 진행 중인 말씀의 길');
    await expect(page.locator('#stats')).not.toContainText('전체 누적');
  });

  test('밀린 분량 항상 표시 + 재분배 모드 토글 (통합 4단계)', async ({ page }) => {
    const plan = {
      id: 'pw-catchup', name: '통합 4단계 검사', planType: 'customBooks',
      customBookSet: [1], customPeriodSet: [],
      start: await page.evaluate(() => {
        const d = new Date();
        d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
        return d.toISOString().slice(0, 10);
      }),
      days: 1, skipSundays: false, paceMode: 'fixed', catchUp: 'date'
    };
    await page.evaluate((fixture) => {
      fixture.skipped = {};
      books.forEach((b, bi) => { for (let c = 1; c <= b[2]; c++) fixture.skipped[bi + ':' + c] = true; });
      localStorage.setItem('savedPlans', JSON.stringify([fixture]));
      localStorage.setItem('activePlanId', fixture.id);
      localStorage.setItem('planReadingState_v1', JSON.stringify({}));
      localStorage.setItem('chapterRead', JSON.stringify({}));
    }, plan);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.evaluate(() => view('read'));
    await page.locator('#read .plan-toggle-btn').click(); // v161: 접힌 요약 펼치기
    // v162 통합 카드: 상태 한 줄 + 재배분 토글 하나.
    await expect(page.locator('#readPlanPreview')).toContainText('분량 목록 보기');
    await expect(page.locator('#readPlanPreview [data-action="setCatchUp"]')).toContainText('밀리면 자동 재배분 켜기');
    await page.locator('#readPlanPreview [data-action="setCatchUp"]').click();
    await expect(page.locator('#readPlanPreview')).toContainText('자동으로 나누는 중입니다');
    await expect(page.locator('#readPlanPreview [data-action="setCatchUp"]').first()).toContainText('날짜대로 읽기로 돌아가기');
  });

  test('통계 화면 진행 중인 말씀의 길에서 자동 재배분 켜기가 동작한다 (지도 다듬기 6번)', async ({ page }) => {
    const plan = {
      id: 'pw-catchup-stats', name: '통계 토글 검사', planType: 'customBooks',
      customBookSet: [1], customPeriodSet: [],
      start: await page.evaluate(() => {
        const d = new Date();
        d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
        return d.toISOString().slice(0, 10);
      }),
      days: 1, skipSundays: false, paceMode: 'fixed', catchUp: 'date'
    };
    await page.evaluate((fixture) => {
      localStorage.setItem('savedPlans', JSON.stringify([fixture]));
      localStorage.setItem('activePlanId', fixture.id);
      localStorage.setItem('planReadingState_v1', JSON.stringify({}));
      localStorage.setItem('chapterRead', JSON.stringify({}));
    }, plan);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('#logosProgramList .library-go-btn').click();
    await page.locator('#read .pilgrim-top-menu [data-action="openPilgrimMap"]').click();
    await expect(page.locator('#stats')).toBeVisible();
    // v150: 통계 화면 계획 카드에서는 날짜 고정·자동 재배분 행을 감춘다.
    await expect(page.locator('#planItemProgress')).not.toContainText('날짜 고정');
    await expect(page.locator('#planItemProgress [data-action="setCatchUp"]')).toHaveCount(0);
    // 토글은 읽기 화면 계획 카드에서 그대로 동작한다.
    await page.evaluate(() => view('read'));
    await page.locator('#read .plan-toggle-btn').click(); // v161: 접힌 요약 펼치기
    await expect(page.locator('#readPlanPreview [data-action="setCatchUp"]')).toContainText('밀리면 자동 재배분 켜기');
    await page.locator('#readPlanPreview [data-action="setCatchUp"]').click();
    await expect(page.locator('#readPlanPreview')).toContainText('자동으로 나누는 중입니다');
    await expect(page.locator('#readPlanPreview [data-action="setCatchUp"]').first()).toContainText('날짜대로 읽기로 돌아가기');
  });

  test('오늘 배정이 없으면 이유를 표시한다 (통합 4단계)', async ({ page }) => {
    const plan = {
      id: 'pw-today-reason', name: '건너뜀 검사', planType: 'all',
      customBookSet: [], customPeriodSet: [],
      start: await page.evaluate(() => {
        const d = new Date();
        d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
        return d.toISOString().slice(0, 10);
      }),
      days: 30, skipSundays: false, paceMode: 'fixed', catchUp: 'follow',
      // 전체 분량을 모두 건너뛰면 오늘 배정이 비고, 계획은 완료가 아니라
      // 보관함으로 안 옮겨진다. skipped는 아래 evaluate에서 books 기준으로 채운다.
      skipped: {}
    };
    await page.evaluate((fixture) => {
      fixture.skipped = {};
      books.forEach((b, bi) => { for (let c = 1; c <= b[2]; c++) fixture.skipped[bi + ':' + c] = true; });
      localStorage.setItem('savedPlans', JSON.stringify([fixture]));
      localStorage.setItem('activePlanId', fixture.id);
      localStorage.setItem('planReadingState_v1', JSON.stringify({}));
      localStorage.setItem('chapterRead', JSON.stringify({}));
    }, plan);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.evaluate(() => view('read'));
    await page.locator('#read .plan-toggle-btn').click(); // v161: 접힌 요약 펼치기
    await expect(page.locator('#readPlanPreview .read-today-details summary')).toContainText('분량 목록 보기');
    await page.locator('#readPlanPreview .read-today-details summary').click();
    await expect(page.locator('#readPlanPreview .read-today-details')).toContainText('오늘 배정된 분량이 없습니다.');
  });

  test('책별 진도는 순례 지도 상세 카드에서 본다 (통합 1단계)', async ({ page }) => {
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
    // 읽기 화면: 계획 카드(제목 있는 섹션)는 있지만 통독 현황은 없다.
    await page.evaluate(() => view('read'));
    await expect(page.locator('#readPlanBar h3')).toContainText('말씀의 길 걷기 계획');
    await expect(page.locator('#readPlanPreview details.read-books-details')).toHaveCount(0);
    await expect(page.locator('#readTypeBar')).toBeVisible();
    // 순례 지도 화면: 책 행에 책별 진도가 보인다.
    await page.evaluate(() => view('stats'));
    await page.locator('.pilgrim-era-card[data-era="epistles"] .pilgrim-era-toggle').click();
    await expect(page.locator('.pilgrim-book-row[data-book="71"]')).toContainText('유다 서간');
    await expect(page.locator('.pilgrim-book-row[data-book="71"]')).toContainText('0/1 · 0%');
    await expect(page.locator('.pilgrim-book-row[data-book="71"] .progress')).toHaveCount(1);
  });

  test('말씀의 길 7단계: 글꼴 바는 크기·글꼴 전환만 두고 읽기 도구 버튼 5개는 없다', async ({ page }) => {
    await page.evaluate(() => view('read'));
    const typebar = page.locator('#readTypeBar');
    await expect(typebar).toBeVisible();
    await expect(typebar.locator('[data-action="nudgeFont"]')).toHaveCount(2);
    await expect(typebar.locator('[data-action="resetFontSize"]')).toHaveCount(1);
    // v207: 36·40px 선택이 되고 보통을 누르면 22px로 돌아온다.
    await page.locator('#fontSize').selectOption('36', { force: true });
    await expect(typebar).toHaveAttribute('data-font', '36px');
    await page.locator('#fontSize').selectOption('40', { force: true });
    await expect(typebar).toHaveAttribute('data-font', '40px');
    await typebar.locator('[data-action="resetFontSize"]').click();
    await expect(typebar).toHaveAttribute('data-font', '22px');
    await expect(page.locator('#fontSize')).toHaveValue('22');
    await expect(typebar.locator('[data-action="setReadingFont"]')).toHaveCount(2);
    // v171: 폰(390px 뷰포트)에서는 글자체 선택 버튼이 안 보인다. 웹에서는 보인다.
    await expect(page.locator('#readingFontSerifBtn')).toBeHidden();
    await expect(page.locator('#readingFontSansBtn')).toBeHidden();
    await expect(typebar.locator('[data-action="hideReadTypebar"]')).toHaveCount(1);
    // v171: 구절 선택 버튼은 하단 장 이동 막대에 있다.
    await expect(page.locator('#readNavFloat #btnVerseSelect')).toHaveText('구절 선택');
    await expect(page.locator('#chapterHeading + button')).toHaveCount(0); // 장 제목 옆 버튼 없음 (v171)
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
    // v202: 막대는 화면 가장 아래쪽에 있고, 스크롤해 읽는 동안 숨었다가 멈추면 돌아온다.
    await expect(navRow).toHaveCSS('bottom', '8px');
    await page.evaluate(() => window.scrollTo(0, 600));
    await expect(navRow).toHaveCSS('opacity', '0');
    await page.waitForTimeout(800);
    await expect(navRow).toHaveCSS('opacity', '1');
    await page.evaluate(() => window.scrollTo(0, 0));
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
        const fixed = [...document.querySelectorAll('.read-dock, .copybar, .toast, .modal')]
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
      ['missa', '오늘의 말씀'], ['home', 'Logos Library'], ['plan', '순례 만들기'], ['read', '말씀의 길 걷기'],
      ['notes', '묵상 노트'], ['badges', '증표·인증서 앨범'], ['stats', '말씀의 길 순례 지도'],
      ['guide', 'Logos Library 안내'], ['settings', '환경 설정']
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
    // @axe-core/playwright는 devDependencies에 있다. 없으면 여기서 실패한다(건너뛰지 않는다).
    const { AxeBuilder } = require('@axe-core/playwright');
    for (const theme of ['light', 'dark']) {
      await page.evaluate((t) => { document.documentElement.setAttribute('data-theme', t); }, theme);
      for (const id of ['home', 'missa', 'plan', 'read', 'notes', 'badges', 'stats', 'program40', 'guide', 'settings']) {
        await page.evaluate((v) => view(v), id);
        const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
        const bad = result.violations.filter((v) => v.impact === 'critical' || v.id === 'color-contrast' || v.id === 'label' || v.id === 'select-name');
        expect(bad.map((v) => `${theme}/${id}: ${v.id} (${v.nodes.length})`), `${theme}/${id}`).toEqual([]);
      }
    }
  });

  test('A11Y-05 절 번호 체크를 끄면 번호 없이, 켜면 번호를 붙여 공유(복사)한다', async ({ page }) => {
    await page.evaluate(() => {
      document.getElementById('read').classList.remove('hidden');
      currentVerses = [
        { n: 1, text: '한처음에 하느님께서 하늘과 땅을 창조하셨다.' },
        { n: 2, text: '땅은 아직 꼴을 갖추지 못하고 비어 있었는데, 어둠이 심연을 덮고 하느님의 영이 그 물 위를 감돌고 있었다.' }
      ];
      selectedBook = 0; selectedChapter = 1;
      window.__copied = null;
      window.copyText = async (t) => { window.__copied = t; return true; };
      // v161: 공유 창이 없는 환경에서는 클립보드 복사로 떨어진다.
      Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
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

  test('Step 2: 홈 초기 로드에는 Chart.js 요청이 없고, 전체 누적 기록 첫 진입에만 1회 온다', async ({ page }) => {
    const chartRequests = [];
    page.on('request', (req) => {
      if (req.url().includes('chart.umd.min.js')) chartRequests.push(req.url());
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#home')).toBeVisible();
    expect(chartRequests).toEqual([]);

    await page.evaluate(() => view('settings'));
    await expect(page.locator('#settings')).toBeVisible();
    await expect(page.locator('#settingsOverall')).toBeVisible();
    await expect.poll(() => page.evaluate(() => typeof window.Chart)).toBe('function');
    expect(chartRequests).toHaveLength(1);

    await page.locator('.brand-home-btn').click();
    await expect(page.locator('#home')).toBeVisible();
    await page.evaluate(() => view('settings'));
    await expect(page.locator('#settings')).toBeVisible();
    await expect(page.locator('#settingsOverall')).toBeVisible();
    await expect.poll(() => page.evaluate(() => typeof window.Chart)).toBe('function');
    expect(chartRequests).toHaveLength(1);
  });

  test('Step 2: 오프라인에서도 전체 누적 숫자는 보이고 차트 영역에만 안내가 뜬다', async ({ page }) => {
    await page.context().setOffline(true);
    await page.evaluate(() => view('settings'));
    await expect(page.locator('#settings')).toBeVisible();
    await expect(page.locator('#settingsOverall')).toBeVisible();
    await expect(page.locator('#sDone')).toBeVisible();
    await expect(page.locator('#chartLoadError')).toBeVisible();
    await expect(page.locator('#chartLoadError')).toContainText('오프라인입니다');
  });

  test('Step 3: 걷기 메뉴 진입은 본문을 바로 보여주고 순례 계획으로 토글한다', async ({ page }) => {
    await seedOneChapterPlan(page);
    await page.locator('.library-book-go[data-action="programPrimary"][data-arg="malssumgil"]').click();
    await expect(page.locator('#read')).toBeVisible();
    // v170: 메뉴 진입은 오늘의 순례 분량부터 본문 우선으로 읽는다.
    await expect(page.locator('#bibleText')).toBeVisible();
    await expect(page.locator('#readPlanBar')).toBeHidden();
    await expect(page.locator('#readSelectCard')).toBeHidden();

    await expect(page.locator('#read .plan-toggle-btn')).toHaveText('순례 계획');
    await page.locator('#read .plan-toggle-btn').click();
    await expect(page.locator('#readPlanBar')).toBeVisible();
    // v202: 순례 계획을 펼치면 성경 본문 선택과 본문이 보이지 않는다.
    await expect(page.locator('#readSelectCard')).toBeHidden();
    await expect(page.locator('#readBodyCard')).toBeHidden();
    await expect(page.locator('#readPlanExpanded')).toBeVisible();
    // v206: 펼쳐도 라벨은 순례 계획으로 고정되고 선택 표시만 붙는다.
    await expect(page.locator('#read .plan-toggle-btn')).toHaveText('순례 계획');
    await expect(page.locator('#read .plan-toggle-btn')).toHaveClass(/on/);
    await expect(page.locator('#readPlanManage [data-action="pauseProgram"]')).toHaveCount(1);
    await expect(page.locator('#readPlanManage [data-action="deleteProgram"]')).toHaveCount(1);
    // v206: 요약과 상세가 한 화면에 함께 있고 진행 막대는 한 번만 보인다.
    await expect(page.locator('#readPlanCompact')).toBeVisible();
    await expect(page.locator('#readPlanBar .progress')).toHaveCount(1);
    await expect(page.locator('#btnEditPlan')).toBeVisible();
    await page.locator('#read .plan-toggle-btn').click();
    // v161: 닫기는 접힌 요약으로 돌아가고 본문도 다시 보인다.
    await expect(page.locator('#readPlanCompact')).toBeVisible();
    await expect(page.locator('#readPlanExpanded')).toBeHidden();
    await expect(page.locator('#readSelectCard')).toBeVisible();
    await expect(page.locator('#readBodyCard')).toBeVisible();
    await expect(page.locator('#read .plan-toggle-btn')).toHaveText('순례 계획');
    await page.locator('#read .plan-toggle-btn').click();
    await expect(page.locator('#readPlanExpanded')).toBeVisible();
  });

  test('Step 3: 직접 장 탐색은 책·장 선택을 처음부터 보여준다', async ({ page }) => {
    // 직접 탐색은 계획 화면의 "말씀의 길 걷기"로 들어간다. 계획이 없을 때 계획
    // 화면으로 가는 길은 펼쳐진 책 안의 시작 버튼이다.
    await page.locator('#logosProgramList .library-select-cta').click();
    await expect(page.locator('#plan')).toBeVisible();
    await page.locator('#plan button', { hasText: '말씀의 길 걷기' }).click();
    await expect(page.locator('#read')).toBeVisible();
    await expect(page.locator('#readPlanBar')).toBeVisible();
    await expect(page.locator('#readSelectCard')).toBeVisible();
    await expect(page.locator('#read .plan-toggle-btn')).toBeVisible();
  });
  test('v197 Logos Library: 세 권 선택·진행·중단 뒤 선택', async ({ page }) => {
    await expect(page.locator('#home')).toBeVisible();
    await expect(page.locator('#home .library-title')).toHaveText('Logos Library');
    await expect(page.locator('#logosProgramList .library-select-book')).toHaveCount(3);
    await expect(page.locator('#logosProgramList')).not.toContainText('성경통독 100주간');
    await expect(page.locator('#program40HomeCard')).toHaveCount(0);

    await page.locator('[data-action="selectLibraryBook"][data-arg="program40"]').click();
    await expect(page.locator('#logosProgramList .library-select-open')).toContainText('성경통독 40주간');
    await page.locator('#logosProgramList .library-select-cta').click();
    await expect(page.locator('#program40')).toBeVisible();
    await expect(page).toHaveURL(/\?view=program40$/);
    // v198: 안쪽 화면도 한 단계씩 쌓인다(현재 주차 → 주차 목록 → 뒤로 → 현재 주차).
    await page.locator('#program40Root .program40-top-menu [data-arg="weeks"]').click();
    await expect(page.locator('#program40 .nav-back-btn')).toHaveText('‹ 서재');
    await page.goBack();
    await expect(page.locator('#program40')).toBeVisible();
    await expect(page.locator('#program40 .nav-back-btn')).toHaveText('‹ 서재');

    await page.goBack();
    await expect(page.locator('#home')).toBeVisible();
    await expect(page).not.toHaveURL(/view=/);
    await expect(page.locator('#logosProgramList .library-active')).toContainText('성경통독 40주간');
    await expect(page.locator('#logosProgramList .library-mini-books')).toContainText('묵상 노트');
    await expect(page.locator('[data-action="programPrimary"][data-arg="malssumgil"]')).toHaveCount(0);
    await expect(page.locator('.top-guide-btn')).toHaveClass(/hidden/); // v201: 진행 중에는 안내 책이 대신한다
    await expect(page.locator('#logosProgramList .library-mini-books .library-book')).toHaveCount(4);
    await expect(page.locator('#logosProgramList .library-mini-books .library-book-chip')).toHaveCount(0);
    await expect(page.locator('#logosProgramList .library-book-guide')).toContainText('안내');

    // v200: 기록 책은 프로그램 안 목록이 아니라 전체 보관 화면으로 간다.
    await page.locator('.library-book-diary[data-action="openNoteRecords"]').click();
    await expect(page.locator('#notes')).toBeVisible();
    await expect(page.locator('#notes h1')).toHaveText('묵상 노트');
    await expect(page.locator('#noteProgramChips .program40-top-item')).toHaveText(['전체', '말씀의 길', '연대순 통독', '성경통독 40주간']);
    await expect(page.locator('#notes [data-action="saveNote"]')).toHaveCount(0);
    await expect(page.locator('#notes .pilgrim-top-menu')).toHaveCount(0);
    await page.locator('#notes .nav-back-btn').click();
    await expect(page.locator('#home')).toBeVisible();

    // v202: 앨범 책을 누르면 진행 프로그램별 화면을 거치지 않고 전체 앨범으로 바로 간다.
    await page.locator('.library-book-album[data-action="openAllAlbum"][data-arg="badges"]').click();
    await expect(page.locator('#badges')).toBeVisible();
    await expect(page.locator('#albumTitle')).toHaveText('증표·인증서 앨범');
    await expect(page.locator('#albumDesc')).toContainText('모든 프로그램에서 받은');
    await expect(page.locator('#albumScopeActions .program40-top-item')).toHaveText(['전체', '말씀의 길', '연대순 통독', '성경통독 40주간']);
    await expect(page.locator('#albumScopeActions [data-arg="all"]')).toHaveClass(/on/);
    await expect(page.locator('#badges .pilgrim-top-menu')).toHaveCount(0);
    await page.locator('#albumScopeActions [data-arg="program40"]').click();
    await expect(page.locator('#albumDesc')).toContainText('성경통독 40주간에서 받은');
    await page.locator('#badges .nav-back-btn').click();
    await expect(page.locator('#home')).toBeVisible();

    // v198: 주차 목록으로 바로 가서 중단한다. 하위 화면 뒤로가기는 한 단계씩.
    await page.locator('#logosProgramList .library-go-btn').click();
    await page.locator('#program40Root .program40-top-menu [data-arg="weeks"]').click();
    await expect(page.locator('#program40')).toBeVisible();
    await expect(page.locator('#program40 .nav-back-btn')).toHaveText('‹ 서재');
    await page.locator('#program40Root [data-action="pauseProgram"][data-arg="program40"]').click();
    await expect(page.locator('#appDialog')).toBeVisible();
    await expect(page.locator('#appDialogMessage')).toContainText('같은 자리에서 이어서 시작');
    await page.locator('#appDialogOk').click();
    await expect(page.locator('#home')).toBeVisible();
    await expect(page.locator('#home .library-select-heading')).toHaveText('여정을 다시 골라 보세요');
    await expect(page.locator('#logosProgramList .library-select-books')).toContainText('중단 중');
    await expect(page.locator('#logosProgramList .library-select-cta')).toHaveText('이어서 시작하기');

    await page.locator('[data-action="selectLibraryBook"][data-arg="malssumgil"]').click();
    await expect(page.locator('#logosProgramList .library-select-open')).toContainText('말씀의 길');
    await page.locator('#logosProgramList .library-select-cta').click();
    await expect(page.locator('#plan')).toBeVisible();
  });

  test('v187 딥링크: ?view= 직접 진입과 모르는 view 정규화', async ({ page }) => {
    await page.goto('/?view=program40', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#program40')).toBeVisible();
    await expect(page.locator('#home')).toBeHidden();

    await page.goto('/?view=malssumgil', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#read')).toBeVisible();

    await page.goto('/?view=logos', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#home')).toBeVisible();

    await page.goto('/?view=unknown', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#home')).toBeVisible();
    await expect(page).not.toHaveURL(/view=unknown/);
  });

  test('v198 말씀의 길 책: 진행 중이면 바로 읽기로·새로고침', async ({ page }) => {
    await seedOneChapterPlan(page);
    const btn = page.locator('#logosProgramList .library-go-btn');
    await expect(btn).toHaveText('이어 읽기');
    await btn.click();
    await expect(page.locator('#read')).toBeVisible();
    await expect(page).toHaveURL(/\?view=malssumgil$/);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#read')).toBeVisible();
  });

});
