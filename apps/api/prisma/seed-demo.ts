import { join } from "node:path";

import { DEMO_ACCOUNTS } from "@shelfwise/shared";

import { PrismaClient } from "../src/generated/prisma/client.ts";
import { postgresAdapter } from "../src/prisma/adapter.ts";
import { setDemoPasswords } from "./seed/demo-passwords.ts";
import { seedGuest } from "./seed/seed-guest.ts";

try {
  process.loadEnvFile(join(import.meta.dirname, "..", ".env"));
} catch {
  // No .env: DATABASE_URL comes from the environment.
}

// Turns on "Try the demo" in an existing database without reseeding the catalog. Guest
// only: the other demo accounts include an admin with a published password.
const prisma = new PrismaClient({ adapter: postgresAdapter(process.env.DATABASE_URL) });
try {
  await seedGuest(prisma, new Date());
  console.log(`Demo account: ${await setDemoPasswords(prisma, [DEMO_ACCOUNTS.guest])}`);
} finally {
  await prisma.$disconnect();
}
