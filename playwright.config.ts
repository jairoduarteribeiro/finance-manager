import { globSync } from "node:fs";

import { defineConfig, devices } from "@playwright/test";

const SPEC_FILES = "**/*.spec.ts";
const PORT = 3100;
const BASE_URL = `http://127.0.0.1:${String(PORT)}`;
const CI_RETRIES = 2;
const SCENARIO_TIMEOUT = 75_000;
const isCI = Boolean(process.env.CI);

// TODO: once the first spec exists in e2e/, remove `--pass-with-no-tests` from
// the `test:e2e` script, the server guard below, and the CI step's `if`.
const hasSpecs = globSync(`e2e/${SPEC_FILES}`).length > 0;

export default defineConfig({
  testDir: "./e2e",
  testMatch: SPEC_FILES,
  fullyParallel: false,
  workers: 1,
  timeout: SCENARIO_TIMEOUT,
  forbidOnly: isCI,
  retries: isCI ? CI_RETRIES : 0,
  use: { baseURL: BASE_URL, trace: "on-first-retry" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // E2E tests run against the production build, as recommended by Next.js.
  webServer: hasSpecs
    ? {
        command: `bun run build && bun run start --hostname 127.0.0.1 --port ${String(PORT)}`,
        url: BASE_URL,
        env: {
          BETTER_AUTH_URL: BASE_URL,
          BETTER_AUTH_SECRET: "integration-only-finance-manager-session-secret",
        },
      }
    : undefined,
});
