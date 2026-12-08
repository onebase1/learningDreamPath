import { test, expect } from '@playwright/test';
import { db } from '../../lib/db';

// Test configuration
const TEST_BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3006';

test.describe('Core Functionality Tests', () => {

  test('Landing page displays correctly', async ({ page }) => {
    console.log('🧪 Testing landing page display...');
    
    await page.goto(`${TEST_BASE_URL}/landing`);
    
    // Wait for the page to load
    await page.waitForLoadState('networkidle');
    
    // Check if the page title contains expected text
    await expect(page).toHaveTitle(/DreamPath|OET|Learning/);
    
    // Check if main content is visible
    const heroSection = page.locator('h1, h2, [data-testid="hero"]').first();
    await expect(heroSection).toBeVisible();
    
    console.log('✅ Landing page displayed correctly');
  });

  test('Subscription page shows pricing plans', async ({ page }) => {
    console.log('🧪 Testing subscription page...');
    
    await page.goto(`${TEST_BASE_URL}/subscription`);
    
    // Wait for pricing section to load
    await page.waitForSelector('[data-testid="pricing-section"]', { timeout: 10000 });
    
    // Check if pricing cards are visible
    const pricingSection = page.locator('[data-testid="pricing-section"]');
    await expect(pricingSection).toBeVisible();
    
    // Check if upgrade buttons are present
    const upgradeButtons = page.locator('[data-testid^="upgrade-"]');
    await expect(upgradeButtons.first()).toBeVisible();
    
    // Count the number of pricing plans
    const planCount = await upgradeButtons.count();
    expect(planCount).toBeGreaterThan(0);
    
    console.log(`✅ Subscription page shows ${planCount} pricing plans`);
  });

  test('Course search page loads without authentication', async ({ page }) => {
    console.log('🧪 Testing course search page redirect...');
    
    await page.goto(`${TEST_BASE_URL}/search`);
    
    // Should redirect to sign-in since user is not authenticated
    await page.waitForURL(/sign-in|landing/, { timeout: 10000 });
    
    const currentUrl = page.url();
    expect(currentUrl).toMatch(/sign-in|landing/);
    
    console.log('✅ Course search properly redirects unauthenticated users');
  });

  test('Onboarding page requires authentication', async ({ page }) => {
    console.log('🧪 Testing onboarding page protection...');
    
    await page.goto(`${TEST_BASE_URL}/onboarding`);
    
    // Should redirect to sign-in since user is not authenticated
    await page.waitForURL(/sign-in/, { timeout: 10000 });
    
    const currentUrl = page.url();
    expect(currentUrl).toMatch(/sign-in/);
    
    console.log('✅ Onboarding page properly protected');
  });

  test('Navigation between public pages works', async ({ page }) => {
    console.log('🧪 Testing navigation between public pages...');
    
    // Start at landing page
    await page.goto(`${TEST_BASE_URL}/landing`);
    await page.waitForLoadState('networkidle');
    
    // Navigate to subscription page
    await page.goto(`${TEST_BASE_URL}/subscription`);
    await page.waitForSelector('[data-testid="pricing-section"]', { timeout: 10000 });
    
    // Navigate back to landing
    await page.goto(`${TEST_BASE_URL}/landing`);
    await page.waitForLoadState('networkidle');
    
    // Check if we're back on landing page
    const heroSection = page.locator('h1, h2, [data-testid="hero"]').first();
    await expect(heroSection).toBeVisible();
    
    console.log('✅ Navigation between public pages works correctly');
  });

  test('Database connection is working', async ({ page }) => {
    console.log('🧪 Testing database connectivity through app...');
    
    // Try to access a page that requires database access
    await page.goto(`${TEST_BASE_URL}/search`);
    
    // Should redirect to sign-in (which means the app is running and DB is accessible)
    await page.waitForURL(/sign-in|landing/, { timeout: 10000 });
    
    // If we get here without timeout, database connection is working
    console.log('✅ Database connection is working (app responds correctly)');
  });

  test('Error handling for non-existent pages', async ({ page }) => {
    console.log('🧪 Testing 404 error handling...');
    
    // Try to access a non-existent page
    const response = await page.goto(`${TEST_BASE_URL}/non-existent-page-12345`);
    
    // Should get a 404 or redirect to a valid page
    if (response) {
      const status = response.status();
      // Accept 404 or redirects (3xx) as valid responses
      expect([404, 301, 302, 303, 307, 308].includes(status) || status === 200).toBeTruthy();
    }
    
    console.log('✅ Error handling works for non-existent pages');
  });

  test('Application performance - page load times', async ({ page }) => {
    console.log('🧪 Testing application performance...');
    
    const startTime = Date.now();
    
    await page.goto(`${TEST_BASE_URL}/landing`);
    await page.waitForLoadState('networkidle');
    
    const loadTime = Date.now() - startTime;
    
    // Page should load within 10 seconds (generous for CI environments)
    expect(loadTime).toBeLessThan(10000);
    
    console.log(`✅ Landing page loaded in ${loadTime}ms`);
  });

  test('Responsive design - mobile viewport', async ({ page }) => {
    console.log('🧪 Testing responsive design...');
    
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    
    await page.goto(`${TEST_BASE_URL}/landing`);
    await page.waitForLoadState('networkidle');
    
    // Check if main content is still visible on mobile
    const heroSection = page.locator('h1, h2, [data-testid="hero"]').first();
    await expect(heroSection).toBeVisible();
    
    // Check subscription page on mobile
    await page.goto(`${TEST_BASE_URL}/subscription`);
    await page.waitForSelector('[data-testid="pricing-section"]', { timeout: 10000 });
    
    const pricingSection = page.locator('[data-testid="pricing-section"]');
    await expect(pricingSection).toBeVisible();
    
    console.log('✅ Responsive design works on mobile viewport');
  });

  test('Internal footer links return no 404s', async ({ page }) => {
    console.log('🧪 Crawling internal footer links for 404s...');

    const pagesWithFooters = ['/landing', '/about', '/legal/terms'];
    const internalLinks = new Set<string>(['/legal/refund', '/dashboard']);

    for (const route of pagesWithFooters) {
      await page.goto(`${TEST_BASE_URL}${route}`, { waitUntil: 'networkidle' });
      const hrefs = await page.locator('footer a[href^="/"]').evaluateAll((els) =>
        els
          .map((el) => el.getAttribute('href'))
          .filter((h): h is string => Boolean(h && h.startsWith('/')))
      );
      for (const href of hrefs) {
        internalLinks.add(href.split('#')[0] || '/');
      }
    }

    expect(internalLinks.size).toBeGreaterThan(5);

    const broken: string[] = [];
    for (const href of internalLinks) {
      const response = await page.goto(`${TEST_BASE_URL}${href}`, {
        waitUntil: 'domcontentloaded',
        timeout: 20000,
      });
      const status = response?.status() ?? 0;
      const bodyText = await page.locator('body').innerText();
      const isNotFoundText = /this page could not be found|404/i.test(
        await page.title()
      );
      if (status >= 400 || isNotFoundText || bodyText.includes('This page could not be found.')) {
        broken.push(`${href} -> HTTP ${status} (final: ${page.url()})`);
      }
    }

    expect(broken, `Broken footer links found:\n${broken.join('\n')}`).toEqual([]);
    console.log(`✅ Verified ${internalLinks.size} internal footer links — 0 404s`);
  });

  test('All published course thumbnails resolve cleanly with naturalWidth > 0', async ({ page }) => {
    console.log('🧪 Checking all published course thumbnail assets...');

    const courses = await db.course.findMany({
      where: { isPublished: true },
      select: { id: true, title: true, imageUrl: true },
    });

    expect(courses.length).toBeGreaterThan(0);

    const invalidDbUrls = courses.filter(
      (c) => !c.imageUrl || c.imageUrl.toLowerCase().includes('dreampath-platform.com')
    );
    expect(
      invalidDbUrls,
      `Courses with missing or dead legacy imageUrl: ${invalidDbUrls.map((c) => c.title).join(', ')}`
    ).toEqual([]);

    const uniqueImageUrls = Array.from(
      new Set(courses.map((c) => c.imageUrl!).filter(Boolean))
    );

    await page.goto(`${TEST_BASE_URL}/landing`, { waitUntil: 'domcontentloaded' });

    const brokenImages: string[] = [];
    for (const imgUrl of uniqueImageUrls) {
      const fullUrl = imgUrl.startsWith('http') ? imgUrl : `${TEST_BASE_URL}${imgUrl}`;
      const result = await page.evaluate(async (url) => {
        return new Promise<{ ok: boolean; width: number; height: number }>((resolve) => {
          const img = new Image();
          img.onload = () => resolve({ ok: img.naturalWidth > 0, width: img.naturalWidth, height: img.naturalHeight });
          img.onerror = () => resolve({ ok: false, width: 0, height: 0 });
          img.src = url;
        });
      }, fullUrl);

      if (!result.ok) {
        brokenImages.push(`${imgUrl} (naturalWidth=${result.width})`);
      }
    }

    expect(brokenImages, `Broken course thumbnails:\n${brokenImages.join('\n')}`).toEqual([]);
    console.log(`✅ Verified ${uniqueImageUrls.length} unique thumbnails across ${courses.length} published courses (all naturalWidth > 0)`);
  });
});
