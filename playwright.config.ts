import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: "tests",
  globalSetup: "./tests/release.ts",
  testMatch: "**/*.spec.ts",
  fullyParallel: true,
  workers: 4,
  timeout: 30_000,
  use: { baseURL: process.env.BASE_URL ?? 'http://localhost:5178' },
  webServer: { command: 'npm run dev -- --port 5178 --strictPort', port: 5178, reuseExistingServer: true },
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    { name: 'webkit', use: devices['Desktop Safari'] },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'iphone-3x', use: devices['iPhone 15'] },
    { name: 'pixel-2.6x', use: devices['Pixel 7'] },
  ],
});
