import boundaries from "eslint-plugin-boundaries";

import { dependencyPolicies } from "./dependency-policies.mjs";

const LAYERS = ["domain", "application", "infrastructure", "presentation"];
const MODULE_ROOTS = [
  "src/modules",
  "test/unit/modules",
  "test/integration/modules",
];
const SOURCE_EXTENSIONS = "{js,jsx,mjs,cjs,ts,tsx,mts,cts}";
const SOURCE_FILES = [`src/**/*.${SOURCE_EXTENSIONS}`];
const TEST_FILES = ["test/{unit,integration}/**/*.test.{ts,tsx}"];
const PURE_LAYER_FILES = [
  `src/{modules/*,shared}/{domain,application}/**/*.${SOURCE_EXTENSIONS}`,
];

const elements = [
  ...LAYERS.flatMap((layer) => [
    ...MODULE_ROOTS.map((root) => ({
      type: layer,
      pattern: `${root}/*/${layer}`,
      capture: ["module"],
      partialMatch: false,
    })),
    {
      type: `shared-${layer}`,
      pattern: `src/shared/${layer}`,
      partialMatch: false,
    },
  ]),
  { type: "app", pattern: "src/app", partialMatch: false },
];

// Files that are allowed to live outside a layer folder.
const files = [
  {
    pattern: "src/modules/*/composition.ts",
    category: "composition",
    capture: ["module"],
  },
  { pattern: "src/shared/composition.ts", category: "shared-composition" },
  {
    pattern: "src/modules/*/index.ts",
    category: "public-api",
    capture: ["module"],
  },
  {
    pattern: "src/{proxy,instrumentation,instrumentation-client}.ts",
    category: "next-entry",
  },
];

const dependencies = (options) => [
  "error",
  {
    default: "disallow",
    checkAllOrigins: true,
    checkUnknownLocals: true,
    policies: dependencyPolicies(options),
  },
];

const layers = {
  files: [...SOURCE_FILES, ...TEST_FILES],
  plugins: { boundaries },
  settings: {
    "boundaries/elements": elements,
    "boundaries/files": files,
  },
  rules: {
    "boundaries/no-unknown-files": "error",
    "boundaries/dependencies": dependencies({ anyPackage: false }),
    "import/no-cycle": "error",
  },
};

// Tests follow the same layer rules, but may import testing libraries.
const layerTests = {
  files: TEST_FILES,
  rules: {
    "boundaries/dependencies": dependencies({ anyPackage: true }),
  },
};

// Time, randomness, network and configuration must reach the core through ports.
const pureCore = {
  files: PURE_LAYER_FILES,
  rules: {
    "no-restricted-globals": [
      "error",
      {
        globals: ["fetch", "process", "crypto", "performance"].map((name) => ({
          name,
          message: "Inject it through a port.",
        })),
        checkGlobalObject: true,
      },
    ],
    "no-restricted-properties": [
      "error",
      { object: "Date", property: "now", message: "Inject a clock port." },
      {
        object: "Math",
        property: "random",
        message: "Inject a randomness port.",
      },
    ],
    "no-restricted-syntax": [
      "error",
      {
        selector:
          ":matches(NewExpression, CallExpression)[callee.name='Date'][arguments.length=0]",
        message: "Inject a clock port.",
      },
    ],
  },
};

export const architecture = [layers, layerTests, pureCore];
