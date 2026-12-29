import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.pw.mjs",
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 12_000 },
  reporter: "line",
  use: {
    browserName: "chromium",
    viewport: { width: 1360, height: 900 },
    timezoneId: "America/New_York",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    serviceWorkers: "block",
  },
});
