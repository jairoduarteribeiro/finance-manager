import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "./generated/prisma/client";

let client: PrismaClient | undefined;

function connectionString() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  if (process.env.PGHOST !== "db") throw new Error("DATABASE_URL is required");
  const url = new URL("postgresql://db:5432");
  url.username = process.env.POSTGRES_USER ?? "";
  url.password = process.env.POSTGRES_PASSWORD ?? "";
  url.pathname = `/${process.env.POSTGRES_DB ?? ""}`;
  return url.href;
}

export function database() {
  client ??= new PrismaClient({
    adapter: new PrismaPg({
      connectionString: connectionString(),
      enableChannelBinding: true,
    }),
  });
  return client;
}
