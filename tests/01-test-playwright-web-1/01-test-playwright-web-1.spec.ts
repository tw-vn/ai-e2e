import { test, expect } from '@playwright/test';
import { PlaywrightHomePage } from './pages/PlaywrightHomePage';
import { DocsPage } from './pages/DocsPage';

test('view docs in playwright web', { tag: ['@AU', '@sit'] }, async ({ page }) => {
  const homePage = new PlaywrightHomePage(page);
  await homePage.open();
  await expect(homePage.getStartedLink()).toBeVisible();
  await expect(page).toHaveScreenshot();
});

test('Navigate to docs page', { tag: ['@AU', '@sit'] }, async ({ page }) => {
  const homePage = new PlaywrightHomePage(page);
  const docsPage = new DocsPage(page);
  await homePage.open();
  await homePage.clickGetStarted();
  await expect(docsPage.navigationBar()).toBeVisible();
  await expect(docsPage.installationHeading()).toBeVisible();
  await expect(page).toHaveScreenshot();
});
