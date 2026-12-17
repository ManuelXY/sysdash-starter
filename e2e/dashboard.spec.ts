// End-to-end tests: a real browser uses SysDash like a person would.
// Elements are found by role and label, the way a screen reader finds them.
import { expect, test } from "@playwright/test";

const user = process.env.APP_USER ?? "admin";
const password = process.env.APP_PASSWORD ?? "";

// In SysDash only /protected needs a login; the dashboard itself is public.
test("redirects to /login without a session", async ({ page }) => {
  await page.goto("/protected");
  await expect(page).toHaveURL(/\/login$/);
});

test("happy path: log in, open the protected page and the dashboard", async ({ page }) => {
  expect(password, "APP_PASSWORD is missing (.env.local or environment)").toBeTruthy();

  await page.goto("/login");
  await page.getByLabel("Username").fill(user);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();

  // After the login the browser lands on the protected page.
  await expect(page).toHaveURL(/\/protected$/);
  await expect(page.getByRole("heading", { level: 1, name: "Protected area" })).toBeVisible();
  await expect(page.getByText(`Signed in as ${user}`)).toBeVisible();

  // The dashboard shows its header and a tile from the mock data.
  // CPU Load needs no API key, so it also works in the pipeline container.
  await page.getByRole("link", { name: "Back to dashboard" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "SysDash" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "CPU Load" })).toBeVisible();
});
