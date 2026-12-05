import { defineConfig } from "@playwright/test";

// The app leg (`scripts/e2e-app.mjs`): the release app's own WebView2, reached
// over CDP. One worker, in order: one app, one window, one scratch profile.
export default defineConfig({
  testDir: "./e2e/app",
  outputDir: "./e2e/.output-app",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["json"]],
});
