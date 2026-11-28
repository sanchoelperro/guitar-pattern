// Vitest config, adapted from the Next.js guide
// (node_modules/next/dist/docs/01-app/02-guides/testing/vitest.md).
// We only unit-test pure logic in lib/, so the React plugin and jsdom from
// that guide are not needed; tests run in plain Node.
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    tsconfigPaths: true, // lets tests resolve "@/..." imports (built into Vite)
  },
  test: {
    include: ["lib/**/*.test.ts"],
  },
});
