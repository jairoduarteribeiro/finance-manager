import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const COVERED_SOURCES =
  "src/{modules,shared}/**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}";
const MIN_COVERAGE = 90;

const thresholds = {
  lines: MIN_COVERAGE,
  branches: MIN_COVERAGE,
  functions: MIN_COVERAGE,
  statements: MIN_COVERAGE,
};

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    projects: [
      {
        test: {
          name: "unit",
          environment: "jsdom",
          include: ["test/unit/**/*.test.{ts,tsx}"],
          setupFiles: ["./test/unit/setup.ts"],
        },
      },
      {
        test: {
          name: "integration",
          fileParallelism: false,
          maxConcurrency: 1,
          environment: "node",
          include: ["test/integration/**/*.test.{ts,tsx}"],
          alias: {
            "server-only": fileURLToPath(
              new URL(
                "./test/integration/stubs/server-only.ts",
                import.meta.url,
              ),
            ),
          },
        },
      },
    ],
    coverage: {
      provider: "istanbul",
      include: [COVERED_SOURCES],
      // Composition roots only wire dependencies: the e2e tests exercise them.
      exclude: ["**/*.d.{ts,mts,cts}", "**/composition.ts", "**/generated/**"],
      thresholds,
      reporter: ["text", "html", "json-summary"],
      reportOnFailure: true,
    },
  },
});
