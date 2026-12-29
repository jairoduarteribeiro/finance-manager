const WARNINGS = ["warn", 1];

const raise = (setting) => {
  const [severity, ...options] = [setting].flat();

  return WARNINGS.includes(severity) ? ["error", ...options] : setting;
};

// Every enabled rule fails the check, including the presets' warnings.
export const asErrors = (configs) =>
  configs.map((config) =>
    config.rules
      ? {
          ...config,
          rules: Object.fromEntries(
            Object.entries(config.rules).map(([name, setting]) => [
              name,
              raise(setting),
            ]),
          ),
        }
      : config,
  );
