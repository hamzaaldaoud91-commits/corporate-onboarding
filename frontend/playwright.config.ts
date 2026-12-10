import { defineConfig, devices } from '@playwright/test';

const API_PORT = 5299;
const WEB_PORT = 4399;
const external = process.env['E2E_BASE_URL'];

export default defineConfig({
  testDir: './e2e',
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: external ?? `http://localhost:${WEB_PORT}`,
    locale: 'en-GB',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], channel: process.env['PW_CHANNEL'] || undefined },
    },
  ],
  webServer: external
    ? undefined
    : [
        {
          command: 'dotnet run --project ../backend/CorporateOnboarding.Api --no-launch-profile',
          url: `http://localhost:${API_PORT}/api/reference-data`,
          timeout: 240_000,
          reuseExistingServer: false,
          env: {
            ASPNETCORE_ENVIRONMENT: 'Development',
            ASPNETCORE_URLS: `http://localhost:${API_PORT}`,
            ConnectionStrings__DefaultConnection:
              'Server=(localdb)\\MSSQLLocalDB;Database=CorporateOnboarding_E2E;Trusted_Connection=True;TrustServerCertificate=True',
          },
        },
        {
          command: `npx ng serve --port ${WEB_PORT}`,
          url: `http://localhost:${WEB_PORT}`,
          timeout: 240_000,
          reuseExistingServer: false,
          env: { API_URL: `http://localhost:${API_PORT}` },
        },
      ],
});
