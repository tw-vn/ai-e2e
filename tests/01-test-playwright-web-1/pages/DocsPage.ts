import { Page, Locator } from '@playwright/test';

export class DocsPage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  navigationBar(): Locator {
    return this.page.getByRole('navigation', { name: 'Main' });
  }

  installationHeading(): Locator {
    return this.page.getByRole('heading', { name: 'Installation', level: 1 });
  }
}
