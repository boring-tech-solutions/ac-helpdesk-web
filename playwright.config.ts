import { defineConfig, devices } from "@playwright/test";

const PORT = 5199;
/** The tests' own data file: deleted before each test, then recreated from data/seed.json. */
export const TEST_DATA_FILE = ".e2e/tickets.json";

export default defineConfig({
  testDir: "tests",
  // Every test shares one data file, so tests run one at a time.
  workers: 1,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 1440, height: 1000 },
    trace: "retain-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 1000 } } },
    { name: "firefox", use: { ...devices["Desktop Firefox"], viewport: { width: 1440, height: 1000 } } },
    { name: "webkit", use: { ...devices["Desktop Safari"], viewport: { width: 1440, height: 1000 } } },
  ],
  webServer: {
    // --bypass-lock: run alongside your own `npm run dev`; the tests use their own port and data file.
    command: `npx vite --port ${PORT} --strictPort --bypass-lock`,
    url: `http://localhost:${PORT}`,
    env: { TICKETS_FILE: TEST_DATA_FILE },
    reuseExistingServer: false,
  },
});
