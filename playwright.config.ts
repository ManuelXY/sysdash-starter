// Playwright configuration (end-to-end tests in e2e/). Lives next to package.json.
import { defineConfig, devices } from "@playwright/test";

// Locally: read the login credentials from .env.local.
// The pipeline has no .env.local; there they come as environment variables.
try {
  process.loadEnvFile(".env.local");
} catch {
  // No .env.local: fine.
}

// BASE_URL set (pipeline): test against a running app, e.g. the Docker container.
// Not set (locally): Playwright builds and starts the app itself.
const baseURL = process.env.BASE_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: "./e2e",
  forbidOnly: !!process.env.CI, // a forgotten test.only turns the pipeline red
  retries: 0, // fix flaky tests instead of repeating them
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: { baseURL, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: "npm run build && npm run start",
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
      },
});
