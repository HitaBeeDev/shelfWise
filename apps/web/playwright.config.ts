import { defineConfig, devices } from "@playwright/test";

/**
 * ★ Accessibility checks in a real browser (CHECKLIST §3.1): axe on the key shopping
 * pages, once in light and once in dark (the system colour scheme; the shop follows it
 * when no theme is picked). Runs against a shop that's already up, so it tests the real
 * app with its API and data: start it with `pnpm dev`, then `pnpm --filter @shelfwise/web
 * test:a11y`. `E2E_BASE_URL` points it elsewhere (a preview deploy). Browsers once:
 * `pnpm --filter @shelfwise/web exec playwright install chromium`.
 */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    // Settled pages: nothing mid-transition when axe measures contrast.
    reducedMotion: "reduce",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "light", use: { ...devices["Desktop Chrome"], colorScheme: "light" } },
    { name: "dark", use: { ...devices["Desktop Chrome"], colorScheme: "dark" } },
  ],
});
