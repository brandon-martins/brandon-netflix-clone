import { expect, test, type Page } from '@playwright/test';

/**
 * Regenerates the README screenshots in docs/screenshots.
 *   npm run screenshots                                  (local app, mock data)
 *   npx cross-env BASE_URL=https://your-site npm run screenshots   (live site, real artwork)
 * Skipped during normal test runs.
 */
test.skip(!process.env.SCREENSHOTS, 'only runs via `npm run screenshots`');

const OUT = 'docs/screenshots';
const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };

async function settle(page: Page) {
  await page.waitForLoadState('networkidle');
  // Hide toasts so every image shows the interface itself.
  await page.addStyleTag({ content: '[aria-live="polite"] { display: none !important; }' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
}

async function continueAsGuest(page: Page) {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Continue as guest' }).click();
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
}

test('desktop screenshots', async ({ page }) => {
  await page.setViewportSize(DESKTOP);

  await page.goto('/');
  await expect(
    page.getByRole('region', { name: 'Trending Now' }).getByRole('link').first(),
  ).toBeVisible();
  await settle(page);
  await page.screenshot({ path: `${OUT}/home-desktop.png` });

  await continueAsGuest(page);
  await page.goto('/');
  const cards = page.getByRole('region', { name: 'Trending Now' }).getByRole('link');
  await expect(cards.first()).toBeVisible();

  // Search for the first word of a title that is known to exist.
  const firstTitle = (await cards.first().getAttribute('aria-label'))!;
  const term = firstTitle.split(' ')[0]!;

  // Save a few titles so My List has something in it.
  const hrefs = await cards.evaluateAll((links) =>
    links.slice(0, 6).map((a) => a.getAttribute('href')!),
  );
  for (const href of hrefs) {
    const [, , mediaType, id] = href.split('/');
    const res = await page.request.post('/api/my-list', {
      data: { tmdbId: Number(id), mediaType },
    });
    expect(res.ok()).toBeTruthy();
  }

  await page.goto(`/search?q=${encodeURIComponent(term)}`);
  await expect(page.getByRole('list').getByRole('link').first()).toBeVisible();
  await settle(page);
  await page.screenshot({ path: `${OUT}/search-desktop.png` });

  await page.goto('/my-list');
  await expect(page.getByRole('list').getByRole('link').first()).toBeVisible();
  await settle(page);
  await page.screenshot({ path: `${OUT}/my-list-desktop.png` });

  await page.goto('/');
  await page.getByRole('region', { name: 'Trending Now' }).getByRole('link').first().click();
  await expect(page.getByRole('dialog').getByRole('heading').first()).toBeVisible();
  await settle(page);
  await page.screenshot({ path: `${OUT}/details-desktop.png` });
});

test('phone screenshots', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: PHONE,
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();

  await page.goto('/');
  await expect(
    page.getByRole('region', { name: 'Trending Now' }).getByRole('link').first(),
  ).toBeVisible();
  await settle(page);
  await page.screenshot({ path: `${OUT}/home-phone.png` });

  await page.getByRole('region', { name: 'Trending Now' }).getByRole('link').first().click();
  await expect(page.getByRole('dialog').getByRole('heading').first()).toBeVisible();
  await settle(page);
  await page.screenshot({ path: `${OUT}/details-phone.png` });

  await context.close();
});
