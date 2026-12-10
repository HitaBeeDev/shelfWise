/** Env the API validates at startup; nothing here is contacted. */
export function setProbeEnv(): void {
  Object.assign(process.env, {
    NODE_ENV: "production",
    LOG_LEVEL: "warn",
    PORT: process.env.MEASURE_PORT ?? "4999",
    WEB_ORIGIN: "https://shelfwise.example",
    REVALIDATE_SECRET: "measure-memory-placeholder-secret-000000",
    DATABASE_URL:
      process.env.DATABASE_URL ?? "postgresql://shelfwise:shelfwise@localhost:5433/shelfwise",
    REDIS_URL: process.env.REDIS_URL ?? "redis://localhost:6379",
    SMTP_HOST: process.env.SMTP_HOST ?? "localhost",
    SMTP_PORT: process.env.SMTP_PORT ?? "1025",
  });
}
