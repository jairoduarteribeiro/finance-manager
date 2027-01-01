function clampTimestamp(value: string | number | undefined) {
  if (typeof value !== "number") return value;
  return !Number.isFinite(value) || value < 0 ? 0 : value;
}

function clampMeasureOptions(options: PerformanceMeasureOptions) {
  return {
    ...options,
    start: clampTimestamp(options.start),
    end: clampTimestamp(options.end),
  };
}

// Work around a Next.js 16.5.3 / React 19.3.1 dev-only bug in
// flushComponentPerformance where rejected Server Components (for example,
// NEXT_REDIRECT inside <Suspense>) pass a negative or -Infinity end time to
// performance.measure(). Remove this guard once upstream clamps end times.
if (
  process.env.NODE_ENV === "development" &&
  typeof performance !== "undefined"
) {
  const originalMeasure = performance.measure.bind(performance);
  performance.measure = (name, startOrMeasureOptions, endMark) => {
    const options =
      typeof startOrMeasureOptions === "object"
        ? clampMeasureOptions(startOrMeasureOptions)
        : startOrMeasureOptions;
    return originalMeasure(name, options, endMark);
  };
}
