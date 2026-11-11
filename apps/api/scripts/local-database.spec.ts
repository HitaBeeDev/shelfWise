import { cliDatabaseUrl, isLocalDatabaseUrl } from "./local-database.js";

describe("isLocalDatabaseUrl", () => {
  it.each([
    "postgresql://shelfwise:shelfwise@localhost:5433/shelfwise",
    "postgres://shelfwise:shelfwise@127.0.0.1:5433/shelfwise",
    "postgresql://u:p@[::1]:5432/db",
  ])("allows the local database %s", (url) => {
    expect(isLocalDatabaseUrl(url)).toBe(true);
  });

  it.each([
    "postgresql://u:p@ep-cool-name-123456.eu-central-1.aws.neon.tech/neondb?sslmode=require",
    "postgresql://u:p@ep-cool-name-123456-pooler.eu-central-1.aws.neon.tech/neondb",
    "postgresql://u:p@db.example.com:5432/shop",
    // The old Docker Compose service name: no longer a local host.
    "postgresql://shelfwise:shelfwise@postgres:5432/shelfwise",
    "postgresql://u:p@localhost.evil.com/db",
    "mysql://u:p@localhost/db",
    "not a url",
    "",
    undefined,
  ])("refuses %s", (url) => {
    expect(isLocalDatabaseUrl(url)).toBe(false);
  });
});

describe("cliDatabaseUrl", () => {
  it("prefers the direct URL, like prisma.config.ts", () => {
    expect(cliDatabaseUrl({ DATABASE_URL: "a", DIRECT_DATABASE_URL: "b" })).toBe("b");
    expect(cliDatabaseUrl({ DATABASE_URL: "a" })).toBe("a");
  });
});
