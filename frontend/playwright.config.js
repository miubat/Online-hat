// UI tests (NFR-09): real browser, phone screen, real backend.
// Needs the backend running on port 4000 (not in production mode).
// Run: npm run test:e2e
const { defineConfig, devices } = require("@playwright/test");

const PORT = 3050; // own port: not `npm run dev` (3000) and outside Windows reserved ranges

module.exports = defineConfig({
  testDir: "./tests/e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false, // tests share one backend; keep it simple and steady
  workers: 1,
  retries: 0,
  reporter: [["list"], ["html", { open: "never", outputFolder: "tests/e2e-report" }]],
  globalSetup: "./tests/e2e/global-setup.js",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "phone", use: { ...devices["Pixel 7"] } }],
  // Build and start the app like production (reuses a running one on this port)
  webServer: {
    command: `npm run build && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
    env: { NEXT_PUBLIC_HELPLINE: "01700000000" }, // test number for the Help button
    timeout: 180_000,
  },
});
