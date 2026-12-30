import "server-only";

import { Pool } from "pg";

let pool: Pool | undefined;

export function database(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString && process.env.PGHOST === "db") {
    pool ??= new Pool({
      host: process.env.PGHOST,
      user: process.env.POSTGRES_USER,
      password: process.env.POSTGRES_PASSWORD,
      database: process.env.POSTGRES_DB,
    });
    return pool;
  }
  if (!connectionString) {
    throw new Error("DATABASE_URL is required");
  }
  pool ??= new Pool({ connectionString, enableChannelBinding: true });
  return pool;
}
