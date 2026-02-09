import { Page, Locator, expect } from '@playwright/test';

export class CheckoutCompletePage {
  readonly page: Page;
  readonly confirmationHeader: Locator;

  constructor(page: Page) {
    this.page = page;
    this.confirmationHeader = page.locator('[data-test="complete-header"]');
  }

  async verifyConfirmationMessage(message: string) {
    await expect(this.confirmationHeader).toContainText(message);
  }

  async takeScreenshot() {
    await expect(this.page).toHaveScreenshot();
  }
}
