import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

import { architecture } from "./eslint/architecture.mjs";
import { cleanCode } from "./eslint/clean-code.mjs";
import { asErrors } from "./eslint/severity.mjs";

// Apply Next's import plugin and resolvers to CommonJS source files as well.
const nextConfig = nextVitals.map((config) =>
  config.name === "next"
    ? { ...config, files: [...config.files, "src/**/*.cjs"] }
    : config,
);

const eslintConfig = defineConfig(
  asErrors(
    defineConfig([
      ...nextConfig,
      ...nextTs,
      ...cleanCode,
      ...architecture,
      prettier,
    ]),
  ),
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Generated reports and third-party agent skills:
    "coverage/**",
    "src/shared/infrastructure/generated/**",
    "prototype/dist-proto/**",
    "prototype/.proto/**",
    "playwright-report/**",
    "test-results/**",
    "blob-report/**",
    "playwright/.cache/**",
    ".agents/**",
    ".claude/**",
  ]),
);

export default eslintConfig;
