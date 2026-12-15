import { defineConfig, devices } from '@playwright/test';
const target = new URL(process.env.DATABASE_TEST_URL ?? 'http://invalid');
if (target.hostname !== '127.0.0.1' || target.pathname !== '/bunkerpop_test')
  throw new Error('Use a disposable local bunkerpop_test database.');
export default defineConfig({
  testDir: './tests/admin',
  use: { baseURL: 'http://localhost:3002', trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: devices['Desktop Chrome'] },
    {
      name: 'mobile',
      use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium' },
    },
  ],
  webServer: {
    command: 'npm run start -- -p 3002',
    url: 'http://localhost:3002',
    reuseExistingServer: false,
    timeout: 120000,
    env: {
      CATALOG_MODE: 'demo',
      SITE_INDEXABLE: 'false',
      SITE_URL: 'http://localhost:3002',
      DATABASE_URL: target.href,
      ADMIN_PASSWORD: 'browser-test-only-admin-password',
      SESSION_SECRET: 'browser-test-only-session-secret-32-characters',
      CRON_SECRET: 'browser-test-only-cron-secret-32-characters',
    },
  },
});
