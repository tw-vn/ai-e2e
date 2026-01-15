import { Page, Locator, expect } from '@playwright/test';

export class CheckoutOverviewPage {
  readonly page: Page;
  readonly finishButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.finishButton = page.locator('[data-test="finish"]');
  }

  async verifyProductName(productName: string) {
    await expect(this.page.locator('.inventory_item_name')).toHaveText(productName);
  }

  async verifyPriceDisplayed() {
    await expect(this.page.locator('.inventory_item_price')).toBeVisible();
  }

  async clickFinish() {
    await this.finishButton.click();
  }
}
