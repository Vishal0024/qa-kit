import { defineConfig, devices } from '@playwright/test';
import { env } from './src/config/env.js';

const isCI = Boolean(process.env['CI']);

export default defineConfig({
  testDir: './tests',
  metadata: { testEnv: env.testEnv, baseURL: env.baseURL },
  outputDir: './test-results',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  ...(isCI ? { workers: '50%' } : {}),
  timeout: 30_000,
  expect: {
    timeout: 5_000,
  },
  reporter: isCI
    ? [['list'], ['github'], ['html', { open: 'never', outputFolder: 'playwright-report' }]]
    : [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: env.baseURL,
    // The demo site (and many real apps) tag elements with data-test, so getByTestId() reads that attribute.
    testIdAttribute: 'data-test',
    actionTimeout: 10_000,
    navigationTimeout: 15_000,
    // CI retries a failure, so the retry records the trace. Local runs do not retry, so with
    // 'on-first-retry' a local failure would leave no trace at all: record it and keep it on failure.
    trace: isCI ? 'on-first-retry' : 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
