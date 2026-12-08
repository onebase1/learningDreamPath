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

    // Free users should see FREE badge + Try Free on free sample courses and Upgrade to View on locked PRO courses
    expect(await page.locator('[data-testid="course-free-badge"]').count()).toBeGreaterThan(0);
    expect(await page.locator('[data-testid="start-course"]:has-text("Try Free")').count()).toBeGreaterThan(0);
    expect(await page.locator('a[data-testid="course-card"][href="/subscription"]').count()).toBeGreaterThan(0);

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
    // Verify canonical GBP pricing ladder, honest 6M copy & UK digital consent checkbox render
    const pricingSection = page.locator('[data-testid="pricing-section"]');
    await expect(pricingSection).toContainText('£24');
    await expect(pricingSection).toContainText('£59');
    await expect(pricingSection).toContainText('£99');
    await expect(pricingSection).not.toContainText('Priority email support');
    await expect(pricingSection).not.toContainText('early access to Speaking');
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

  test('Paid PASS_3M user: course cards hide FREE/Try Free, show Start/Review, and /subscription enforces plan overlap rules', async ({ page }) => {
    expect(ephemeralClerkUserId).toBeTruthy();
    const userId = ephemeralClerkUserId!;
    const passEnd = new Date('2027-03-08T12:00:00.000Z');

    await page.setViewportSize({ width: 1440, height: 900 });
    await ensureSignedIn(page);

    try {
      // Seed active PASS_3M on the ephemeral test user only (never touches real accounts)
      await db.subscription.upsert({
        where: { userId },
        update: {
          planId: 'PASS_3M',
          status: 'active',
          stripeSubscriptionId: `pass:e2e_${Date.now()}`,
          currentPeriodStart: new Date(),
          currentPeriodEnd: passEnd,
          cancelAtPeriodEnd: true,
        },
        create: {
          userId,
          planId: 'PASS_3M',
          status: 'active',
          stripeSubscriptionId: `pass:e2e_${Date.now()}`,
          currentPeriodStart: new Date(),
          currentPeriodEnd: passEnd,
          cancelAtPeriodEnd: true,
        },
      });

      // 1. /search for paid user: ZERO green FREE badges, ZERO Try Free buttons, ZERO locked cards, Start + Review visible
      await page.goto(`${TEST_BASE_URL}/search`, { waitUntil: 'networkidle' });
      await expect(page.locator('[data-testid="course-free-badge"]')).toHaveCount(0);
      await expect(page.locator('[data-testid="start-course"]:has-text("Try Free")')).toHaveCount(0);
      await expect(page.locator('a[data-testid="course-card"][href="/subscription"]')).toHaveCount(0);
      expect(await page.locator('[data-testid="start-course"]:has-text("Start")').count()).toBeGreaterThan(0);

      if (seededCompletedCourseId) {
        const completedCard = page.locator(`a[data-testid="course-card"][href="/courses/${seededCompletedCourseId}"]`);
        await expect(completedCard.locator('[data-testid="start-course"]')).toHaveText('Review');
      }

      // 2. /browse for paid user: shows Full Access Active badge, not stale Free Trial text
      await page.goto(`${TEST_BASE_URL}/browse`, { waitUntil: 'networkidle' });
      await expect(page.locator('body')).toContainText('Full Access Active');
      await expect(page.locator('body')).not.toContainText('Free Trial: 2 courses per category');
      await expect(page.locator('[data-testid="course-free-badge"]')).toHaveCount(0);

      // 3. /subscription for PASS_3M user: overlap UI + server-side enforcement
      await page.goto(`${TEST_BASE_URL}/subscription`, { waitUntil: 'networkidle' });
      await expect(page.locator('[data-testid="current-plan-badge-pass_3m"]')).toBeVisible();
      await expect(page.locator('[data-testid="upgrade-pass_3m"]')).toHaveText('Extend with 3-Month Pass');
      await expect(page.locator('[data-testid="upgrade-pass_6m"]')).toHaveText('Extend with 6-Month Pass');
      await expect(page.locator('[data-testid="transition-note-pass_6m"]')).toContainText('Adds 180 days after 8 Mar 2027');

      const monthlyBtn = page.locator('[data-testid="upgrade-monthly"]');
      await expect(monthlyBtn).toBeDisabled();
      await expect(monthlyBtn).toContainText('Access Active Until 8 Mar 2027');

      // Server-side enforcement: PASS_3M -> MONTHLY must return 409; PASS_3M -> FREE must return 400
      const monthlyBlockRes = await page.request.post(`${TEST_BASE_URL}/api/subscription`, {
        data: { planId: 'MONTHLY', digitalConsentAccepted: true, consentVersion: '2026-12-08-v1' },
      });
      expect(monthlyBlockRes.status()).toBe(409);
      const monthlyBlockBody = await monthlyBlockRes.json();
      expect(monthlyBlockBody.code).toBe('blocked_pass_to_monthly');

      const freeBlockRes = await page.request.post(`${TEST_BASE_URL}/api/subscription`, {
        data: { planId: 'FREE' },
      });
      expect(freeBlockRes.status()).toBe(400);
      const freeBlockBody = await freeBlockRes.json();
      expect(freeBlockBody.code).toBe('blocked_pass_to_free');

      // Verify PASS_3M -> Extend with 6-Month Pass launches live Stripe Checkout
      await page.locator('[data-testid="digital-consent-checkbox"]').check();
      await page.locator('[data-testid="upgrade-pass_6m"]').click();
      await page.waitForURL(/checkout\.stripe\.com/, { timeout: 25000 });
      expect(page.url()).toContain('checkout.stripe.com');

      // 4. Seed active recurring MONTHLY Flex on ephemeral user and verify Switch-to-Pass UI + 409 on duplicate MONTHLY
      await db.subscription.update({
        where: { userId },
        data: {
          planId: 'MONTHLY',
          status: 'active',
          stripeSubscriptionId: `sub_e2e_${Date.now()}`,
          currentPeriodEnd: new Date('2027-01-07T12:00:00.000Z'),
          cancelAtPeriodEnd: false,
        },
      });

      await page.goto(`${TEST_BASE_URL}/subscription`, { waitUntil: 'networkidle' });
      await expect(page.locator('[data-testid="current-plan-badge-monthly"]')).toBeVisible();
      await expect(page.locator('[data-testid="upgrade-monthly"]')).toBeDisabled();
      await expect(page.locator('[data-testid="upgrade-pass_3m"]')).toHaveText('Switch to 3-Month Pass');
      await expect(page.locator('[data-testid="upgrade-pass_6m"]')).toHaveText('Switch to 6-Month Pass');
      await expect(page.locator('[data-testid="transition-note-pass_3m"]')).toContainText('Stops Monthly Flex renewal on 7 Jan 2027');

      const dupMonthlyRes = await page.request.post(`${TEST_BASE_URL}/api/subscription`, {
        data: { planId: 'MONTHLY', digitalConsentAccepted: true, consentVersion: '2026-12-08-v1' },
      });
      expect(dupMonthlyRes.status()).toBe(409);
      const dupMonthlyBody = await dupMonthlyRes.json();
      expect(dupMonthlyBody.code).toBe('blocked_already_monthly');

      console.log('✅ Paid PASS_3M & MONTHLY UX, course card labels, and server-side plan overlap rules verified live');
    } finally {
      await db.subscription.deleteMany({ where: { userId } });
    }
  });
});
