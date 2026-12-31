import comments from "@eslint-community/eslint-plugin-eslint-comments";
import sonarjs from "eslint-plugin-sonarjs";
import tseslint from "typescript-eslint";

const TYPED_FILES = ["**/*.{ts,tsx,mts,cts}"];
const TEST_FILES = ["**/*.test.{ts,tsx}", "test/e2e/**/*.ts"];

const LIMITS = {
  functionLines: 30,
  componentLines: 80,
  fileLines: 200,
  parameters: 3,
  complexity: 8,
  cognitiveComplexity: 10,
  blockDepth: 3,
  nestedCallbacks: 3,
  classesPerFile: 1,
  identifierLength: 2,
};

const COUNT_CODE_ONLY = { skipBlankLines: true, skipComments: true };

const functionLines = (max) => [
  "error",
  { max, IIFEs: true, ...COUNT_CODE_ONLY },
];

const MAGIC_NUMBERS = { ignore: [-1, 0, 1], enforceConst: true };

const sizeAndComplexity = {
  plugins: { sonarjs },
  rules: {
    "max-lines-per-function": functionLines(LIMITS.functionLines),
    "max-lines": ["error", { max: LIMITS.fileLines, ...COUNT_CODE_ONLY }],
    "max-params": ["error", LIMITS.parameters],
    complexity: ["error", LIMITS.complexity],
    "max-depth": ["error", LIMITS.blockDepth],
    "max-nested-callbacks": ["error", LIMITS.nestedCallbacks],
    "max-classes-per-file": ["error", LIMITS.classesPerFile],
    "sonarjs/cognitive-complexity": ["error", LIMITS.cognitiveComplexity],
    "sonarjs/no-identical-functions": "error",
    "sonarjs/no-duplicated-branches": "error",
  },
};

const readability = {
  rules: {
    "id-length": [
      "error",
      {
        min: LIMITS.identifierLength,
        properties: "never",
        exceptions: ["_"],
      },
    ],
    "no-magic-numbers": ["error", MAGIC_NUMBERS],
    "no-nested-ternary": "error",
    "no-else-return": ["error", { allowElseIf: false }],
    "no-param-reassign": "error",
    eqeqeq: "error",
    "no-console": "error",
  },
};

// Disabling a rule is allowed only for a named rule, with a written reason.
const disableComments = {
  plugins: { "eslint-comments": comments },
  linterOptions: {
    reportUnusedDisableDirectives: "error",
    reportUnusedInlineConfigs: "error",
  },
  rules: {
    "eslint-comments/no-unlimited-disable": "error",
    "eslint-comments/require-description": [
      "error",
      { ignore: ["eslint-enable"] },
    ],
    "eslint-comments/no-use": [
      "error",
      {
        allow: [
          "eslint-disable",
          "eslint-disable-line",
          "eslint-disable-next-line",
          "eslint-enable",
        ],
      },
    ],
  },
};

const typeAware = {
  files: TYPED_FILES,
  extends: [tseslint.configs.strictTypeChecked],
  languageOptions: {
    parserOptions: {
      projectService: true,
      tsconfigRootDir: `${import.meta.dirname}/..`,
    },
  },
  rules: {
    "no-magic-numbers": "off",
    "@typescript-eslint/no-magic-numbers": [
      "error",
      {
        ...MAGIC_NUMBERS,
        ignoreEnums: true,
        ignoreNumericLiteralTypes: true,
        ignoreReadonlyClassProperties: true,
        ignoreTypeIndexes: true,
      },
    ],
    "@typescript-eslint/naming-convention": [
      "error",
      { selector: "typeLike", format: ["PascalCase"] },
      {
        selector: "interface",
        format: ["PascalCase"],
        custom: { regex: "^I[A-Z]", match: false },
      },
    ],
  },
};

// Components are mostly markup, so they get more room than logic.
const components = {
  files: ["**/*.tsx"],
  rules: {
    "max-lines-per-function": functionLines(LIMITS.componentLines),
  },
};

const tests = {
  files: TEST_FILES,
  rules: {
    "max-lines": "off",
    "max-lines-per-function": "off",
    "max-nested-callbacks": "off",
    "no-magic-numbers": "off",
    "@typescript-eslint/no-magic-numbers": "off",
  },
};

export const cleanCode = [
  sizeAndComplexity,
  readability,
  disableComments,
  typeAware,
  components,
  tests,
];
