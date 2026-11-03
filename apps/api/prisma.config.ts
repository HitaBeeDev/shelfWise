// Prisma CLI config (migrate, generate, studio). Prisma 7 no longer reads .env on its own,
// so load apps/api/.env here when it exists; in CI/production DATABASE_URL comes from the
// environment instead.
import { defineConfig, env } from "prisma/config";

try {
  process.loadEnvFile(".env");
} catch {
  // No .env file: rely on the real environment.
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
