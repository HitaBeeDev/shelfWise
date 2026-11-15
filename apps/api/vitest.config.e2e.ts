import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    // A valid env for tests that boot AppModule (src/config/env.ts refuses to start
    // without one). Local values only; nothing here connects anywhere yet.
    env: {
      NODE_ENV: "test",
      DATABASE_URL: "postgresql://shelfwise:shelfwise@localhost:5433/shelfwise",
      REDIS_URL: "redis://localhost:6379",
      SMTP_HOST: "localhost",
      SMTP_PORT: "1025",
    },
    root: "./",
    include: ["**/*.e2e-spec.ts"],
    // Every admin feed event published by real code must match its shared schema.
    setupFiles: ["./test/setup/admin-event-contract.ts"],
    // Past the 5 s default: the queue tests wait up to 15 s for a worker or Mailpit, and
    // a parallel file loading the embedding model can slow everything for a moment.
    testTimeout: 30_000,
  },
});
