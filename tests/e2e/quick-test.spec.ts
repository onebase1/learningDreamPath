import { test, expect } from '@playwright/test';

test('Quick environment test', async ({ page }) => {
  console.log('🧪 Testing if environment configuration is fixed...');
  
  // Try to access the landing page
  await page.goto('http://localhost:3006/landing');
  
  // Wait for the page to load
  await page.waitForLoadState('networkidle', { timeout: 15000 });
  
  // Check if the page loaded successfully (no ngrok error)
  const pageContent = await page.content();
  
  // Should NOT contain ngrok error
  expect(pageContent).not.toContain('ERR_NGROK_3200');
  expect(pageContent).not.toContain('ngrok-free.app');
  
  // Should contain actual page content
  expect(pageContent.length).toBeGreaterThan(1000); // Should have substantial content
  
  console.log('✅ Environment configuration is working!');
});
