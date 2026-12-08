import { test, expect, Page } from '@playwright/test';
import { clerk } from '@clerk/testing/playwright';

const TEST_BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3006';
const TEST_EMAIL = process.env.PLAYWRIGHT_TEST_EMAIL;
const TEST_PASSWORD = process.env.PLAYWRIGHT_TEST_PASSWORD;
const STORAGE_STATE = process.env.PLAYWRIGHT_STORAGE_STATE;

if (STORAGE_STATE) {
  test.use({ storageState: STORAGE_STATE });
}

async function ensureSignedIn(page: Page) {
  if (STORAGE_STATE) {
    return;
  }

  await page.goto(`${TEST_BASE_URL}/landing`, { waitUntil: 'domcontentloaded' });

  if (TEST_EMAIL && TEST_PASSWORD) {
    await clerk.signIn({
      page,
      signInParams: {
        strategy: 'password',
        identifier: TEST_EMAIL,
        password: TEST_PASSWORD,
      },
    });
    return;
  }

  if (TEST_EMAIL) {
    await clerk.signIn({
      page,
      emailAddress: TEST_EMAIL,
    });
  }
}

test.describe('Authenticated Student Verification', () => {
  test.skip(
    !TEST_EMAIL && !STORAGE_STATE,
    'Set PLAYWRIGHT_TEST_EMAIL (and optional PLAYWRIGHT_TEST_PASSWORD) or PLAYWRIGHT_STORAGE_STATE to run signed-in student tests.'
  );

  test('/search has 0 broken images, single unclipped search bar, clickable cards, and Review button', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await ensureSignedIn(page);
    await page.goto(`${TEST_BASE_URL}/search`, { waitUntil: 'networkidle' });

    // 1. Assert every rendered course image loaded (naturalWidth > 0)
    const imageStates = await page.locator('img').evaluateAll((imgs) =>
      imgs.map((img) => ({
        src: img.getAttribute('src') || '',
        alt: img.getAttribute('alt') || '',
        complete: (img as HTMLImageElement).complete,
        naturalWidth: (img as HTMLImageElement).naturalWidth,
      }))
    );

    expect(imageStates.length).toBeGreaterThan(0);
    const broken = imageStates.filter((i) => !i.complete || i.naturalWidth === 0);
    expect(broken, `Broken images on /search: ${JSON.stringify(broken)}`).toEqual([]);

    // 2. Assert search bar is not duplicated or clipped behind the sidebar
    const visibleSearchInputs = page.locator('input[placeholder*="Search for a course"]:visible');
    await expect(visibleSearchInputs).toHaveCount(1);
    const searchBox = await visibleSearchInputs.first().boundingBox();
    expect(searchBox).not.toBeNull();
    if (searchBox) {
      expect(searchBox.x).toBeGreaterThanOrEqual(0);
      expect(searchBox.width).toBeGreaterThan(150);
    }

    // 3. Assert course cards are wrapped in links and completed courses are reviewable (no cursor-not-allowed "Completed" button)
    const disabledCompleted = page.locator('[data-testid="start-course"]:has-text("Completed")');
    await expect(disabledCompleted).toHaveCount(0);

    const courseLinks = page.locator('a[href^="/courses/"]');
    expect(await courseLinks.count()).toBeGreaterThan(0);
    expect(consoleErrors).toEqual([]);
  });

  test('Open one free Reading course and verify its PDF viewer renders', async ({ page }) => {
    await ensureSignedIn(page);
    await page.goto(`${TEST_BASE_URL}/search`, { waitUntil: 'networkidle' });

    // Open a Reading course (which includes PDF materials)
    const readingCourseLink = page
      .locator('a[href^="/courses/"]')
      .filter({ hasText: /Reading/i })
      .first();

    const targetLink =
      (await readingCourseLink.count()) > 0
        ? readingCourseLink
        : page.locator('a[href^="/courses/"]').first();

    await expect(targetLink).toBeVisible();
    await targetLink.click();
    await page.waitForURL(/\/courses\/[^/]+\/chapters\/[^/]+/, { timeout: 20000 });
    await page.waitForLoadState('networkidle');

    // Open the PDF viewer via the Reading text booklet / PDF button if not already visible
    const pdfToggle = page.locator('button').filter({ hasText: /Reading Part|Text|PDF/i }).first();
    if (await pdfToggle.isVisible().catch(() => false)) {
      await pdfToggle.click();
    }

    const pdfIframe = page.locator('iframe[src*="viewer"], iframe[src*=".pdf"], iframe[title*="PDF"]').first();
    await expect(pdfIframe).toBeVisible({ timeout: 15000 });
    const src = await pdfIframe.getAttribute('src');
    expect(src).toBeTruthy();
  });

  test('/subscription shows the dashboard sidebar consistently when signed in', async ({ page }) => {
    await ensureSignedIn(page);
    await page.goto(`${TEST_BASE_URL}/subscription`, { waitUntil: 'networkidle' });

    await expect(page.locator('[data-testid="pricing-section"]')).toBeVisible();
    // Sidebar navigation links should be visible when signed in
    await expect(page.locator('a[href="/search"]').first()).toBeVisible();
    await expect(page.locator('a[href="/credits"]').first()).toBeVisible();
  });
});
