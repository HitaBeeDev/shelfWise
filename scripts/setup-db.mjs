// One-time local database setup for `pnpm db:setup` (and safe to rerun): the `shelfwise`
// role and database on the local Postgres 17 (Homebrew, port 5433), with the `vector`
// (pgvector) and `pg_trgm` extensions the migrations need. Runs as your macOS user, the
// superuser Homebrew's Postgres creates; only local servers are touched.
//
//   brew install postgresql@17 pgvector redis mailpit   (see README "Run locally")
//
// Override with PGHOST / PGPORT / PSQL if your setup differs.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

const host = process.env.PGHOST ?? "localhost";
const port = process.env.PGPORT ?? "5433";
const role = "shelfwise";
const password = "shelfwise"; // local only; matches apps/api/.env.example

if (!["localhost", "127.0.0.1", "::1"].includes(host)) {
  console.error(`db:setup only sets up a local Postgres, not ${host}.`);
  process.exit(1);
}

const psql =
  process.env.PSQL ??
  ["/opt/homebrew/opt/postgresql@17/bin/psql", "/usr/local/opt/postgresql@17/bin/psql"].find(
    existsSync,
  ) ??
  "psql";

function run(database, sql) {
  return execFileSync(
    psql,
    ["-h", host, "-p", port, "-d", database, "-v", "ON_ERROR_STOP=1", "-Atqc", sql],
    { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] },
  ).trim();
}

try {
  run("postgres", "SELECT 1");
} catch {
  console.error(
    `Can't reach Postgres on ${host}:${port}. Start it with \`brew services start postgresql@17\`` +
      " (port 5433 is set in its postgresql.conf, see README).",
  );
  process.exit(1);
}

const version = Number(run("postgres", "SHOW server_version_num"));
if (version < 170000) {
  console.error(`Postgres on port ${port} is ${version}; pgvector from Homebrew needs 17+.`);
  process.exit(1);
}

// CREATEDB: `prisma migrate dev` creates a temporary shadow database.
if (run("postgres", `SELECT 1 FROM pg_roles WHERE rolname = '${role}'`) !== "1") {
  run("postgres", `CREATE ROLE ${role} LOGIN CREATEDB PASSWORD '${password}'`);
  console.log(`Created role ${role}.`);
}
if (run("postgres", `SELECT 1 FROM pg_database WHERE datname = '${role}'`) !== "1") {
  run("postgres", `CREATE DATABASE ${role} OWNER ${role}`);
  console.log(`Created database ${role}.`);
}
// pgvector isn't a trusted extension, and `prisma migrate reset` (pnpm db:reset) drops
// the public schema with the extension in it, so the first migration's
// `CREATE EXTENSION vector` then runs as this role. Local only, so it is a superuser.
run("postgres", `ALTER ROLE ${role} SUPERUSER`);
// Created up front as well, so `pnpm dev` works before the first reset.
run(role,"CREATE EXTENSION IF NOT EXISTS vector; CREATE EXTENSION IF NOT EXISTS pg_trgm;");
console.log(`Database ${role} on ${host}:${port} is ready (vector, pg_trgm). Next: pnpm dev`);
