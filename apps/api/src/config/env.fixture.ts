import { InvalidEnvError, parseEnv } from "./env.js";

export const valid = {
  DATABASE_URL: "postgresql://shelfwise:shelfwise@localhost:5432/shelfwise",
  REDIS_URL: "redis://localhost:6379",
  SMTP_HOST: "localhost",
  SMTP_PORT: "1025",
};

export const mail = {
  RESEND_API_KEY: "re_test_123",
  EMAIL_FROM: "Shelfwise <orders@shelfwise.example>",
  ADMIN_EMAIL: "shop@shelfwise.example",
};

export const problems = (env: Record<string, string | undefined>) => {
  try {
    parseEnv(env);
    return [];
  } catch (error) {
    if (error instanceof InvalidEnvError) return error.problems;
    throw error;
  }
};
