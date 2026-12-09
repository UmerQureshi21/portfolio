import { defineConfig } from "@playwright/test";

// End-to-end tests for the site (the map journey at /).
// Run with: npm run test:e2e
export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  expect: { timeout: 8_000 },
  // One browser at a time: launching two copies of installed Chrome at once occasionally
  // hangs on startup. One retry covers any remaining one-off launch hiccup.
  workers: 1,
  retries: 1,
  reporter: "list",
  use: {
    baseURL: "http://localhost:5173",
    // Uses your installed Google Chrome, so no separate browser download is needed.
    channel: "chrome",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm run dev -- --port 5173 --strictPort",
    url: "http://localhost:5173/",
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
  projects: [
    {
      name: "desktop",
      testMatch: /map\.desktop\.spec\.ts/,
      use: { viewport: { width: 1440, height: 900 } },
    },
    {
      name: "mobile",
      testMatch: /map\.mobile\.spec\.ts/,
      use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
    },
  ],
});
