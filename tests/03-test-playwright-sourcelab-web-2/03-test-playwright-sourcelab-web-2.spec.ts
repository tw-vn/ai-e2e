import { test } from '@playwright/test';
import { LoginPage } from './pages/LoginPage';
import { InventoryPage } from './pages/InventoryPage';
import { CartPage } from './pages/CartPage';
import { CheckoutInfoPage } from './pages/CheckoutInfoPage';
import { CheckoutOverviewPage } from './pages/CheckoutOverviewPage';
import { CheckoutCompletePage } from './pages/CheckoutCompletePage';

test.describe('Complete checkout flow successfully', () => {
  let loginPage: LoginPage;
  let inventoryPage: InventoryPage;
  let cartPage: CartPage;
  let checkoutInfoPage: CheckoutInfoPage;
  let checkoutOverviewPage: CheckoutOverviewPage;
  let checkoutCompletePage: CheckoutCompletePage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    inventoryPage = new InventoryPage(page);
    cartPage = new CartPage(page);
    checkoutInfoPage = new CheckoutInfoPage(page);
    checkoutOverviewPage = new CheckoutOverviewPage(page);
    checkoutCompletePage = new CheckoutCompletePage(page);

    await loginPage.goto();
    await loginPage.login('standard_user', 'secret_sauce');
  });

  test('Successfully purchase "Sauce Labs Fleece Jacket"', async ({ page }) => {
    await inventoryPage.addToCart('Sauce Labs Fleece Jacket');
    await inventoryPage.goToCart();

    await cartPage.clickCheckout();

    await checkoutInfoPage.fillInfo('John', 'Doe', '12345');
    await checkoutInfoPage.continue();

    await checkoutOverviewPage.verifyProductName('Sauce Labs Fleece Jacket');
    await checkoutOverviewPage.verifyPriceDisplayed();
    await checkoutOverviewPage.clickFinish();

    await checkoutCompletePage.verifyConfirmationMessage('Thank you for your order!');
    await checkoutCompletePage.takeScreenshot();
  });
});
