/* eslint-disable max-depth -- Keep lock acquisition and database cleanup in the same lifecycle. */
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { mkdir, rm, writeFile } from "node:fs/promises";
import pg from "pg";

const ARGUMENT_OFFSET = 2;
const [suite, ...command] = process.argv.slice(ARGUMENT_OFFSET);
const baseUrl = process.env.TEST_DATABASE_URL;
if (
  !baseUrl ||
  !["integration", "e2e"].includes(suite) ||
  command.length === 0
) {
  throw new Error("Set TEST_DATABASE_URL and provide a test suite and command");
}
const url = new URL(baseUrl);
if (!["db-test", "127.0.0.1", "localhost", "postgres"].includes(url.hostname)) {
  throw new Error(
    "TEST_DATABASE_URL must point to a dedicated local test server",
  );
}
const name = `test_${suite}_${randomUUID().replaceAll("-", "")}`;
const lock = ".e2e-lock";
let locked = false;
let created = false;
const admin = new pg.Client({ connectionString: baseUrl });
try {
  if (suite === "e2e") {
    try {
      await mkdir(lock);
      locked = true;
      await writeFile(`${lock}/pid`, String(process.pid));
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
      throw new Error(
        `An E2E run already holds ${lock}. If it stopped unexpectedly, remove the lock directory.`,
      );
    }
  }
  await admin.connect();
  await admin.query(`CREATE DATABASE "${name}"`);
  created = true;
  url.pathname = `/${name}`;
  const environment = {
    ...process.env,
    DATABASE_URL: url.toString(),
    DATABASE_URL_UNPOOLED: url.toString(),
  };
  const migration = spawn("bun", ["run", "db:deploy"], {
    stdio: "inherit",
    env: environment,
  });
  await new Promise((resolve, reject) => {
    migration.on("error", reject);
    migration.on("exit", (status) =>
      status === 0 ? resolve() : reject(new Error("Test migration failed")),
    );
  });
  const child = spawn(command[0], command.slice(1), {
    stdio: "inherit",
    env: environment,
  });
  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.on(signal, () => child.kill(signal));
  }
  const code = await new Promise((resolve, reject) => {
    child.on("error", reject);
    child.on("exit", (status) => resolve(status ?? 1));
  });
  process.exitCode = code;
} finally {
  if (created) await admin.query(`DROP DATABASE "${name}" WITH (FORCE)`);
  await admin.end();
  if (locked) await rm(lock, { recursive: true, force: true });
}
