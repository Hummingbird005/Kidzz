import { defineConfig } from "@playwright/test";

// Expects the API and the website to be running against a disposable database. See docs/TESTING.md.
export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  reporter: "list",
  use: { baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000", trace: "off", screenshot: "only-on-failure", contextOptions: { reducedMotion: "reduce" } },
});
