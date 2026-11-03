import { demoAccountsEnabled } from "./demo-accounts.ts";

const local = "postgresql://shelfwise:shelfwise@localhost:5432/shelfwise";
const neon = "postgresql://u:p@ep-x-pooler.eu-central-1.aws.neon.tech/neondb";

describe("demoAccountsEnabled", () => {
  it("is on for the local database", () => {
    expect(demoAccountsEnabled({ DATABASE_URL: local })).toBe(true);
  });

  it("is off for any other database unless the demo deployment asks for it", () => {
    expect(demoAccountsEnabled({ DATABASE_URL: neon })).toBe(false);
    expect(demoAccountsEnabled({ DATABASE_URL: neon, SEED_DEMO_ACCOUNTS: "true" })).toBe(true);
  });

  it("can be switched off locally too", () => {
    expect(demoAccountsEnabled({ DATABASE_URL: local, SEED_DEMO_ACCOUNTS: "false" })).toBe(false);
  });

  it("checks the URL Prisma uses (the direct one when set)", () => {
    expect(demoAccountsEnabled({ DATABASE_URL: local, DIRECT_DATABASE_URL: neon })).toBe(false);
  });
});
