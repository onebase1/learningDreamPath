import { test, expect, Page } from '@playwright/test';
import { clerk, clerkSetup } from '@clerk/testing/playwright';
import { createClerkClient } from '@clerk/backend';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { db } from '../../lib/db';

const TEST_BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3006';

// When running against live production, load .env.production.local so Clerk keys
// (pk_live_/sk_live_) match dreampathlearning.com.
if (TEST_BASE_URL.includes('dreampathlearning.com')) {
  const prodEnvPath = path.join(process.cwd(), '.env.production.local');
  if (fs.existsSync(prodEnvPath)) {
    dotenv.config({ path: prodEnvPath, override: true });
  }
}

const PROVIDED_EMAIL = process.env.PLAYWRIGHT_TEST_EMAIL;
const PROVIDED_PASSWORD = process.env.PLAYWRIGHT_TEST_PASSWORD;
const STORAGE_STATE = process.env.PLAYWRIGHT_STORAGE_STATE;
const CLERK_SECRET = process.env.CLERK_SECRET_KEY;

if (STORAGE_STATE) {
  test.use({ storageState: STORAGE_STATE });
}

let activeTestEmail: string | undefined = PROVIDED_EMAIL;
let ephemeralClerkUserId: string | null = null;
let seededCompletedCourseId: string | null = null;
let freeReadingCourseId: string | null = null;

async function ensureSignedIn(page: Page) {
  if (STORAGE_STATE) {
    return;
  }

  await page.goto(`${TEST_BASE_URL}/landing`, { waitUntil: 'networkidle' });

  if (PROVIDED_EMAIL && PROVIDED_PASSWORD) {
    await clerk.signIn({
      page,
      signInParams: {
        strategy: 'password',
        identifier: PROVIDED_EMAIL,
        password: PROVIDED_PASSWORD,
      },
    });
    return;
  }

  if (activeTestEmail) {
    await clerk.signIn({
      page,
      emailAddress: activeTestEmail,
    });
  }
}

test.describe.serial('Authenticated Student Verification', () => {
  test.skip(
    !PROVIDED_EMAIL && !STORAGE_STATE && !CLERK_SECRET,
    'Set PLAYWRIGHT_TEST_EMAIL, PLAYWRIGHT_STORAGE_STATE, or CLERK_SECRET_KEY to run signed-in student tests.'
  );

  test.beforeAll(async () => {
    if (!STORAGE_STATE) {
      await clerkSetup();
    }

    // Find a published FREE Reading course that has a chapter with a pdfUrl for the PDF viewer test
    const readingWithPdf = await db.course.findFirst({
      where: {
        isPublished: true,
        planTier: 'FREE',
        targetProfession: { in: ['nursing', 'all'] },
        chapters: {
          some: {
            isPublished: true,
            pdfUrl: { not: null },
          },
        },
      },
      select: { id: true, title: true },
      orderBy: { createdAt: 'asc' },
    });
    freeReadingCourseId = readingWithPdf?.id ?? null;

    // If no explicit test account was supplied, provision an ephemeral Nursing student
    // in Clerk + DB (cleaned up in afterAll) so we never touch real user accounts.
    if (!PROVIDED_EMAIL && !STORAGE_STATE && CLERK_SECRET) {
      const clerkClient = createClerkClient({ secretKey: CLERK_SECRET });
      const uniqueEmail = `e2e-nursing-${Date.now()}@dreampathlearning.com`;
      const created = await clerkClient.users.createUser({
        emailAddress: [uniqueEmail],
        firstName: 'E2E',
        lastName: 'Nurse',
        skipPasswordRequirement: true,
      });

      ephemeralClerkUserId = created.id;
      activeTestEmail = uniqueEmail;

      await db.user.upsert({
        where: { id: created.id },
        update: {
          email: uniqueEmail,
          profession: 'nursing',
          onboardingCompleted: true,
        },
        create: {
          id: created.id,
          email: uniqueEmail,
          name: 'E2E Nurse',
          profession: 'nursing',
          onboardingCompleted: true,
        },
      });

      // Seed 100% completion on one FREE Nursing course to verify the "Review" button live
      const sampleFreeCourse = await db.course.findFirst({
        where: {
          isPublished: true,
          planTier: 'FREE',
          targetProfession: { in: ['nursing', 'all'] },
          chapters: { some: { isPublished: true } },
        },
        select: {
          id: true,
          chapters: {
            where: { isPublished: true },
            select: { id: true },
          },
        },
        orderBy: { createdAt: 'asc' },
      });

      if (sampleFreeCourse && sampleFreeCourse.chapters.length > 0) {
        seededCompletedCourseId = sampleFreeCourse.id;
        await db.userProgress.createMany({
          data: sampleFreeCourse.chapters.map((ch) => ({
            userId: created.id,
            chapterId: ch.id,
            isCompleted: true,
          })),
          skipDuplicates: true,
        });
      }
    }
  });

  test.afterAll(async () => {
    if (ephemeralClerkUserId) {
      try {
        await db.userProgress.deleteMany({ where: { userId: ephemeralClerkUserId } });
        await db.courseProgress.deleteMany({ where: { userId: ephemeralClerkUserId } });
        await db.userAnswer.deleteMany({ where: { userId: ephemeralClerkUserId } });
        await db.subscription.deleteMany({ where: { userId: ephemeralClerkUserId } });
        await db.stripeCustomer.deleteMany({ where: { userId: ephemeralClerkUserId } });
        await db.analytics.deleteMany({ where: { userId: ephemeralClerkUserId } });
        await db.user.deleteMany({ where: { id: ephemeralClerkUserId } });
      } finally {
        if (CLERK_SECRET) {
          const clerkClient = createClerkClient({ secretKey: CLERK_SECRET });
          await clerkClient.users.deleteUser(ephemeralClerkUserId).catch(() => {});
        }
      }
    }
  });

  test('/search has 0 broken images, single unclipped search bar, clickable cards, and Review button', async ({ page }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await ensureSignedIn(page);
    await page.goto(`${TEST_BASE_URL}/search`, { waitUntil: 'networkidle' });

    // Confirm we actually landed on /search (not redirected to /sign-in or /onboarding)
    await expect(page).toHaveURL(/\/search/);

    // Scroll through the page so lazy Next.js <Image> thumbnails load eagerly
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 80));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(800);

    // 1. Assert every rendered course card image loaded (naturalWidth > 0)
    const imageStates = await page.locator('[data-testid="course-card"] img').evaluateAll((imgs) =>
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

    // 2. Assert only 1 visible search input exists and is NOT clipped behind the 320px sidebar
    const visibleSearchInputs = page.locator('input[placeholder*="Search for a course"]:visible');
    await expect(visibleSearchInputs).toHaveCount(1);
    const searchBox = await visibleSearchInputs.first().boundingBox();
    expect(searchBox).not.toBeNull();
    if (searchBox) {
      expect(searchBox.x).toBeGreaterThanOrEqual(320);
      expect(searchBox.width).toBeGreaterThan(150);
    }

    // 3. Assert course cards are wrapped in links and completed courses show enabled "Review"
    const disabledCompleted = page.locator('[data-testid="start-course"]:has-text("Completed")');
    await expect(disabledCompleted).toHaveCount(0);

    if (seededCompletedCourseId) {
      const completedCard = page.locator(`a[data-testid="course-card"][href="/courses/${seededCompletedCourseId}"]`);
      await expect(completedCard).toBeVisible();
      await expect(completedCard.locator('[data-testid="start-course"]')).toHaveText('Review');
    }

    const courseLinks = page.locator('a[data-testid="course-card"][href^="/courses/"]');
    expect(await courseLinks.count()).toBeGreaterThan(0);

    console.log(
      `✅ /search verified signed-in: ${imageStates.length} course thumbnails (0 broken), 1 unclipped search box (x=${searchBox?.x}), clickable cards + Review button, 0 console errors`
    );
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('Open one free Reading course and verify its PDF viewer renders', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await ensureSignedIn(page);

    if (freeReadingCourseId) {
      await page.goto(`${TEST_BASE_URL}/courses/${freeReadingCourseId}`, {
        waitUntil: 'networkidle',
      });
    } else {
      await page.goto(`${TEST_BASE_URL}/search`, { waitUntil: 'networkidle' });
      const readingLink = page
        .locator('a[data-testid="course-card"][href^="/courses/"]')
        .filter({ hasText: /Reading/i })
        .first();
      await expect(readingLink).toBeVisible();
      await readingLink.click();
    }

    await page.waitForURL(/\/courses\/[^/]+\/chapters\/[^/]+/, { timeout: 25000 });
    await page.waitForLoadState('networkidle');

    // Open the PDF viewer via the Reading text booklet / PDF button if not already visible
    const pdfToggle = page
      .locator('button')
      .filter({ hasText: /Reading Part|Text|PDF|View/i })
      .first();
    if (await pdfToggle.isVisible().catch(() => false)) {
      await pdfToggle.click();
    }

    const pdfIframe = page
      .locator('iframe[src*="viewer"], iframe[src*=".pdf"], iframe[title*="PDF"], iframe[src*="docs.google.com"]')
      .first();
    await expect(pdfIframe).toBeVisible({ timeout: 20000 });
    const src = await pdfIframe.getAttribute('src');
    expect(src).toBeTruthy();

    console.log(`✅ Free Reading course & PDF viewer opened cleanly: ${page.url()} (iframe src verified)`);
    expect(consoleErrors).toEqual([]);
  });

  test('/subscription shows the dashboard sidebar consistently when signed in', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await ensureSignedIn(page);
    await page.goto(`${TEST_BASE_URL}/subscription`, { waitUntil: 'networkidle' });

    await expect(page.locator('[data-testid="pricing-section"]')).toBeVisible();
    // Dashboard sidebar items (rendered as buttons) should be visible when signed in
    await expect(page.getByRole('button', { name: 'Search Courses' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Browse by Profession' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Dashboard' })).toBeVisible();
    // Verify canonical GBP pricing ladder + UK digital consent checkbox render
    await expect(page.locator('[data-testid="pricing-section"]')).toContainText('£24');
    await expect(page.locator('[data-testid="pricing-section"]')).toContainText('£59');
    await expect(page.locator('[data-testid="pricing-section"]')).toContainText('£99');
    const consentCheckbox = page.locator('[data-testid="digital-consent-checkbox"]');
    await expect(consentCheckbox).toBeVisible();

    // Tick UK CCR 2013 consent box and click 3-Month Exam Pass -> verifies live Stripe Checkout Session creation
    await consentCheckbox.check();
    await page.locator('[data-testid="upgrade-pass_3m"]').click();
    await page.waitForURL(/checkout\.stripe\.com/, { timeout: 25000 });
    expect(page.url()).toContain('checkout.stripe.com');

    console.log('✅ /subscription renders consistent dashboard sidebar, UK consent & redirects to live Stripe Checkout');
  });

  test('CRITICAL: Listening Part B questions render in exact audio questionNumber order (25-30)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await ensureSignedIn(page);

    // Fetch Listening Mock Test 1 Part B chapter & expected questions sorted by questionNumber
    const partBChapter = await db.chapter.findFirst({
      where: {
        position: 3,
        isPublished: true,
        course: {
          isPublished: true,
          title: { contains: 'Listening Mock Test 1' },
        },
      },
      select: {
        id: true,
        courseId: true,
        questions: {
          orderBy: { questionNumber: 'asc' },
          select: { questionNumber: true, subtopic: true, question: true },
        },
      },
    });

    expect(partBChapter).not.toBeNull();
    expect(partBChapter!.questions.map((q) => q.questionNumber)).toEqual([25, 26, 27, 28, 29, 30]);

    await page.goto(
      `${TEST_BASE_URL}/courses/${partBChapter!.courseId}/chapters/${partBChapter!.id}?position=3`,
      { waitUntil: 'networkidle' }
    );

    const bodyText = await page.locator('body').innerText();
    // Assert each question's subtopic appears in exact ascending order 25 -> 26 -> 27 -> 28 -> 29 -> 30
    let lastIndex = -1;
    for (const q of partBChapter!.questions) {
      const marker = `${q.questionNumber}.`;
      const qSnippet = (q.subtopic || q.question).slice(0, 35);
      const pos = bodyText.indexOf(qSnippet);
      expect(pos, `Expected Q${q.questionNumber} ("${qSnippet}") to appear on page`).toBeGreaterThan(-1);
      expect(
        pos,
        `CRITICAL AUDIO MISMATCH: Q${q.questionNumber} ("${qSnippet}") rendered out of order (pos=${pos} <= prev=${lastIndex})`
      ).toBeGreaterThan(lastIndex);
      expect(bodyText).toContain(marker);
      lastIndex = pos;
    }

    console.log('✅ CRITICAL: Listening Part B questions 25-30 rendered in exact audio order');
  });
});
