import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

import { architecture } from "./eslint/architecture.mjs";
import { cleanCode } from "./eslint/clean-code.mjs";
import { asErrors } from "./eslint/severity.mjs";

const eslintConfig = defineConfig(
  asErrors(
    defineConfig([
      ...nextVitals,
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
    "playwright-report/**",
    "test-results/**",
    "blob-report/**",
    "playwright/.cache/**",
    ".agents/**",
    ".claude/**",
  ]),
);

export default eslintConfig;
