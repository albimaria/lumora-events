import { defineConfig, devices } from '@playwright/test';

/**
 * Browser integration test of the full admin → public flow.
 * Expects the stack running locally (docker compose up -d, then `pnpm dev`);
 * if nothing is listening, Playwright starts both apps itself.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3000',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    { command: 'pnpm --filter backend start:dev', url: 'http://localhost:4000/api/v1/settings', reuseExistingServer: true, timeout: 120_000 },
    { command: 'pnpm --filter frontend dev', url: 'http://localhost:3000', reuseExistingServer: true, timeout: 180_000 },
  ],
});
