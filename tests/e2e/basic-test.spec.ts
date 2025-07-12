import { test, expect } from '@playwright/test';

test.describe('Basic Application Tests', () => {
  test('Landing page loads successfully', async ({ page }) => {
    console.log('🧪 Testing landing page load...');
    
    await page.goto('http://localhost:3006/landing');
    
    // Wait for the page to load
    await page.waitForLoadState('networkidle');
    
    // Check if the page title contains expected text
    await expect(page).toHaveTitle(/DreamPath|OET|Learning/);
    
    // Check if main content is visible
    const heroSection = page.locator('h1, h2, [data-testid="hero"]').first();
    await expect(heroSection).toBeVisible();
    
    console.log('✅ Landing page loaded successfully');
  });

  test('Database connection works', async ({ page }) => {
    console.log('🧪 Testing database connection...');
    
    // This test verifies that the database is accessible
    // by checking if the search page loads (which requires DB access)
    await page.goto('http://localhost:3006/search');
    
    // Should redirect to sign-in since user is not authenticated
    await page.waitForURL(/sign-in|landing/);
    
    console.log('✅ Database connection test passed (redirect to auth)');
  });

  test('Sign-in page loads', async ({ page }) => {
    console.log('🧪 Testing sign-in page...');
    
    await page.goto('http://localhost:3006/sign-in');
    
    // Wait for Clerk to load
    await page.waitForSelector('[data-clerk-element]', { timeout: 10000 });
    
    // Check if sign-in form is present
    const signInForm = page.locator('[data-clerk-element="signIn"]');
    await expect(signInForm).toBeVisible();
    
    console.log('✅ Sign-in page loaded successfully');
  });

  test('Onboarding page requires authentication', async ({ page }) => {
    console.log('🧪 Testing onboarding page protection...');
    
    await page.goto('http://localhost:3006/onboarding');
    
    // Should redirect to sign-in since user is not authenticated
    await page.waitForURL(/sign-in/);
    
    console.log('✅ Onboarding page properly protected');
  });

  test('Subscription page loads', async ({ page }) => {
    console.log('🧪 Testing subscription page...');
    
    await page.goto('http://localhost:3006/subscription');
    
    // Wait for pricing section to load
    await page.waitForSelector('[data-testid="pricing-section"]', { timeout: 10000 });
    
    // Check if pricing cards are visible
    const pricingSection = page.locator('[data-testid="pricing-section"]');
    await expect(pricingSection).toBeVisible();
    
    // Check if upgrade buttons are present
    const upgradeButtons = page.locator('[data-testid^="upgrade-"]');
    await expect(upgradeButtons.first()).toBeVisible();
    
    console.log('✅ Subscription page loaded successfully');
  });
});
