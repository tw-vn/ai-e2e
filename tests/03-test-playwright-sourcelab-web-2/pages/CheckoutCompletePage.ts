import { Page, Locator, expect } from '@playwright/test';

export class CheckoutCompletePage {
  readonly page: Page;
  readonly confirmationHeader: Locator;

  constructor(page: Page) {
    this.page = page;
    this.confirmationHeader = page.locator('[data-test="complete-header"]');
  }

  async verifyConfirmationMessage(message: string) {
    await expect(this.confirmationHeader).toHaveText(message);
  }

  async takeScreenshot() {
    await this.page.screenshot({
      path: 'tests/03-test-playwright-sourcelab-web-2/Successfully-purchase-Sauce-Labs-Fleece-Jacket.png',
    });
  }
}
