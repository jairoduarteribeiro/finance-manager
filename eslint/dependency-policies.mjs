// Which layers of its own module (and of `shared`) each layer may import.
const ALLOWED_LAYERS = {
  domain: ["domain"],
  application: ["domain", "application"],
  infrastructure: ["domain", "application", "infrastructure"],
  presentation: ["application", "presentation"],
};

const UI_PACKAGES = [
  "react",
  "react-dom",
  "next",
  "radix-ui",
  "lucide-react",
  "clsx",
  "tailwind-merge",
  "class-variance-authority",
  "input-otp",
];

const element = (type, module) => ({
  element: module ? { type, captured: { module } } : { type },
});

const category = (name, module) => ({
  file: module
    ? { categories: name, captured: { module } }
    : { categories: name },
});

const OWN_MODULE = "{{ from.element.captured.module }}";
const OWN_FILE_MODULE = "{{ from.file.captured.module }}";

const sharedLayers = (layers) =>
  layers.map((layer) => element(`shared-${layer}`));

const allow = (from, to) => ({ from, allow: { to } });

const allowPackages = (from) =>
  allow(from, { module: { origin: ["external", "core"] } });

const moduleLayerPolicies = Object.entries(ALLOWED_LAYERS).flatMap(
  ([layer, allowed]) => [
    allow(element(layer), [
      ...allowed.map((target) => element(target, OWN_MODULE)),
      ...sharedLayers(allowed),
    ]),
    allow(element(`shared-${layer}`), sharedLayers(allowed)),
  ],
);

const everyLayer = Object.keys(ALLOWED_LAYERS);

const rootFilePolicies = [
  allow(category("composition"), [
    ...everyLayer.map((layer) => element(layer, OWN_FILE_MODULE)),
    ...sharedLayers(everyLayer),
    category("shared-composition"),
  ]),
  allow(category("shared-composition"), sharedLayers(everyLayer)),
  allow(category("public-api"), [
    element("application", OWN_FILE_MODULE),
    category("composition", OWN_FILE_MODULE),
  ]),
  // Infrastructure reaches other modules only through their public API.
  allow(element("infrastructure"), category("public-api")),
];

const appSelectors = [element("app"), category("next-entry")];

const appPolicies = appSelectors.map((from) =>
  allow(from, [
    ...appSelectors,
    element("presentation"),
    element("shared-presentation"),
    category("composition"),
    category("shared-composition"),
  ]),
);

const packagePolicies = [
  ...[
    element("infrastructure"),
    element("shared-infrastructure"),
    category("composition"),
    category("shared-composition"),
  ].map(allowPackages),
  ...[
    element("presentation"),
    element("shared-presentation"),
    ...appSelectors,
  ].map((from) =>
    allow(from, {
      module: { origin: "external", source: UI_PACKAGES },
    }),
  ),
];

export const dependencyPolicies = ({ anyPackage }) => [
  ...moduleLayerPolicies,
  ...rootFilePolicies,
  ...appPolicies,
  ...packagePolicies,
  ...(anyPackage
    ? [allowPackages({ file: { path: "test/{unit,integration}/**" } })]
    : []),
];
