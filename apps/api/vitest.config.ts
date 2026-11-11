import { defineConfig } from "vitest/config";

export default defineConfig({
  // Resolves the path aliases declared in tsconfig.json, including the ones
  // added by `nest g library`. Requires Vite 8, which ships this option.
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
    include: ["**/*.spec.ts"],
  },
});
