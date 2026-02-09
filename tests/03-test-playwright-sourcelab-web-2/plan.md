# Test Plan: 03-test-playwright-sourcelab-web-2

**Start Time:** 2026-02-09T13:24:50+0800
**Target Site:** https://www.saucedemo.com

## Parsed Structure (test-parser)

### Feature: Complete checkout flow successfully
- **Background** (beforeEach): Given login page → login with standard_user / secret_sauce
- **Scenario:** Successfully purchase "Sauce Las Fleeece Jacket" → single `test("...")` block

### GIVEN-WHEN-THEN steps
1. Background: user on login page; user logs in (valid username/password)
2. When: user adds product to cart
3. And: navigates to cart page
4. And: clicks checkout button
5. And: enters checkout information (John, Doe, 12345)
6. Then: checkout overview page displayed
7. And: product name should be as specified; product price displayed correctly
8. When: user clicks finish button
9. Then: order confirmation page displayed (screenshot)
10. And: message "Thank you for your order" visible

---

## Execution Plan

### Step 1: Basic structure
- [x] Test file: `tests/03-test-playwright-sourcelab-web-2/03-test-playwright-sourcelab-web-2.spec.ts`
- [x] One describe, beforeEach for background, one test for scenario

### Step 2: Page objects
- [x] LoginPage, InventoryPage, CartPage, CheckoutInfoPage, CheckoutOverviewPage, CheckoutCompletePage in `pages/`

### Step 3: Content (MCP-verified)
- [x] Product on site: **Sauce Labs Fleece Jacket** (spec text "Sauce Las Fleeece Jacket" in title; implementation uses actual product name)
- [x] Confirmation message on site: **Thank you for your order!** (assertion uses toContainText('Thank you for your order'))
- [x] Screenshot: use `expect(page).toHaveScreenshot()` per @playwright-testing (no browser_take_screenshot in MCP)
- [x] MCP flow run: login → inventory → add jacket → cart → checkout → info (John, Doe, 12345) → overview → finish → confirmation. All locators verified.

### Step 4: Run test
- [x] Run: `npm run test -- tests/03-test-playwright-sourcelab-web-2/03-test-playwright-sourcelab-web-2.spec.ts`
- **Result:** Failed – Playwright browser not installed (Executable doesn't exist at chromium_headless_shell).
- **#TODO:** Run `npx playwright install` (or `npx playwright install chromium`) then re-run the test locally.

### Step 5: Finalize
- [x] Execution time recorded below
- [x] `locators.txt` updated (format: locator_name:selector)

---

## Execution Time

- **Start:** 2026-02-09T13:24:50+0800
- **End:** 2026-02-09T13:28:00+0800 (approximate)
- **Total:** ~3 min (parse, plan, MCP verification, plan update, finalize)
