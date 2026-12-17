// Automatic accessibility check with axe-core, the engine inside Lighthouse.
// Runs as an E2E test, so it checks every push in the pipeline.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const wcagTags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

for (const path of ["/login", "/"]) {
  test(`${path} has no detectable accessibility violations`, async ({ page }) => {
    await page.goto(path);
    // Wait until the live sections have left the loading state.
    await page.waitForLoadState("networkidle");
    const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze();
    expect(results.violations).toEqual([]);
  });
}
