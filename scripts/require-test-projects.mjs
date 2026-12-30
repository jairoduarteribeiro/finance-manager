import { execFileSync } from "node:child_process";

for (const project of ["unit", "integration"]) {
  const output = execFileSync(
    "bun",
    ["--bun", "vitest", "list", "--filesOnly", "--json", "--project", project],
    { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] },
  );
  const files = JSON.parse(output);
  if (!Array.isArray(files) || files.length === 0) {
    throw new Error(`The Vitest ${project} project must contain tests.`);
  }
}
