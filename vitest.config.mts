// Vitest configuration (unit tests). Lives next to package.json.
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  // Understands the import alias "@/..." from tsconfig.json.
  resolve: { tsconfigPaths: true },
  test: {
    // Pure logic needs no browser.
    environment: "node",
    // Unit tests are called *.test.ts; the Playwright tests in e2e/ are *.spec.ts.
    include: ["**/*.test.{ts,tsx}"],
    exclude: [...configDefaults.exclude, "e2e/**", ".next/**"],
  },
});
