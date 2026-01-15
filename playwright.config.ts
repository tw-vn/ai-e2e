import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

/**
 * @see https://playwright.dev/docs/test-configuration
 */
const testProjects = [
  { name: 'chromium', device: 'Desktop Chrome' },
  // { name: 'firefox', device: 'Desktop Firefox' },
  // { name: 'webkit', device: 'Desktop Safari' },
].map(({ name, device }) => ({
  name,
  use: {
    ...devices[device],
  },
}));

export default defineConfig({
  testDir: './tests',
  timeout: 45000,
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: process.env.CI ? 'dot' : 'list',
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('/')`. */
    // baseURL: 'http://127.0.0.1:3000',

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',
    video: 'on-first-retry',
    locale: 'en-US',
    viewport: { width: 1280, height: 1500 },
  },
  globalTimeout: 120000,
  /* Configure projects for major browsers */
  projects: [
    // Test projects
    ...(process.env.CI ? testProjects : testProjects.slice(0, 1)),
  ],
  expect: {
    // Maximum time expect() should wait for the condition to be met.
    timeout: 10000,

    toHaveScreenshot: {
      // An acceptable amount of pixels that could be different, unset by default.
      // maxDiffPixels: 200,
      maxDiffPixelRatio: 0.04,
    },

    toMatchSnapshot: {
      // An acceptable ratio of pixels that are different to the
      // total amount of pixels, between 0 and 1.
      maxDiffPixelRatio: 0.04,
    },
  },

  /* Run your local dev server before starting the tests */
  // webServer: {
  //   command: 'npm run start',
  //   url: 'http://127.0.0.1:3000',
  //   reuseExistingServer: !process.env.CI,
  // },
});
