/**
 * `pnpm db:reset`: drop + migrate + seed, for the LOCAL database only (CHECKLIST 8.2).
 *
 *   1. prisma migrate reset --force   drops every table and reapplies all migrations
 *   2. prisma db seed                 Prisma 7's reset no longer seeds by itself
 *
 * Refuses to run unless the database Prisma would use is the local Docker Postgres, and
 * never with NODE_ENV=production. Neon only ever gets `prisma migrate deploy` (see
 * docs/DATABASE.md).
 */
import { spawnSync } from "node:child_process";
import { join } from "node:path";

import { cliDatabaseUrl, isLocalDatabaseUrl } from "./local-database.ts";

const apiDir = join(import.meta.dirname, "..");
try {
  process.loadEnvFile(join(apiDir, ".env"));
} catch {
  // No .env: the environment must provide DATABASE_URL.
}

const url = cliDatabaseUrl(process.env);
if (process.env.NODE_ENV === "production" || !isLocalDatabaseUrl(url)) {
  const host = (() => {
    try {
      return new URL(url ?? "").host || "(none)";
    } catch {
      return "(invalid URL)";
    }
  })();
  console.error(
    `db:reset deletes all data, so it only runs against the local Docker database.\n` +
      `  Database host: ${host}${process.env.NODE_ENV === "production" ? ", NODE_ENV=production" : ""}\n` +
      `  Point DATABASE_URL at localhost (apps/api/.env) to reset your local database.`,
  );
  process.exit(1);
}

const prisma = join(apiDir, "node_modules", ".bin", "prisma");
for (const args of [
  ["migrate", "reset", "--force"],
  ["db", "seed"],
]) {
  console.log(`\n$ prisma ${args.join(" ")}`);
  const { status } = spawnSync(prisma, args, { cwd: apiDir, stdio: "inherit" });
  if (status !== 0) process.exit(status ?? 1);
}
console.log("\nLocal database reset: dropped, migrated and seeded.");
