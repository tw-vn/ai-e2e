import { Page, Locator } from '@playwright/test';

export class PlaywrightHomePage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async open() {
    await this.page.goto('https://playwright.dev/');
  }

  getStartedLink(): Locator {
    return this.page.getByRole('link', { name: 'Get started' });
  }

  async clickGetStarted() {
    await this.getStartedLink().click();
  }
}
