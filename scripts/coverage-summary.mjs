import { readFile } from "node:fs/promises";
import { relative } from "node:path";

const metrics = ["statements", "branches", "functions", "lines"];
const FILE_ARGUMENT = 2;

function row(label, coverage) {
  const columns = metrics.map((metric) => `${String(coverage[metric].pct)}%`);
  return `| ${label} | ${columns.join(" | ")} |\n`;
}

async function summary(path) {
  const heading = "## Unit and integration coverage\n\n";
  try {
    const { total, ...files } = JSON.parse(await readFile(path, "utf8"));
    return (
      heading +
      "| File | Statements | Branches | Functions | Lines |\n" +
      "| --- | ---: | ---: | ---: | ---: |\n" +
      row("**Total**", total) +
      Object.entries(files)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([file, coverage]) =>
          row(relative("/app", file).replaceAll("|", "\\|"), coverage),
        )
        .join("")
    );
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    return (
      heading +
      "Coverage data was unavailable. See the test step for details.\n"
    );
  }
}

process.stdout.write(await summary(process.argv[FILE_ARGUMENT]));
