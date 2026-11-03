// Prisma CLI config (migrate, generate, studio). Prisma 7 no longer reads .env on its own,
// so load apps/api/.env here when it exists; in CI/production DATABASE_URL comes from the
// environment instead.
import { defineConfig } from "prisma/config";

try {
  process.loadEnvFile(".env");
} catch {
  // No .env file: rely on the real environment.
}

// Migrations need a direct connection: Neon's pooled URL (PgBouncer, transaction mode)
// can't hold the session-level advisory lock `migrate deploy` takes. The app keeps using
// the pooled DATABASE_URL. Locally both are the same database.
const url = process.env.DIRECT_DATABASE_URL || process.env.DATABASE_URL;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    // `prisma db seed`: the catalog from data/raw/normalized + demo users and orders.
    seed: "node prisma/seed.ts",
  },
  // Only when a URL is set: `prisma generate` needs no database and must work on a fresh
  // clone and in the Docker build. Commands that do (migrate, seed) fail with Prisma's
  // own "datasource URL missing" error instead.
  ...(url ? { datasource: { url } } : {}),
});
