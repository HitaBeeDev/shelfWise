import { DEMO_ACCOUNTS } from "@shelfwise/shared";

import type { PrismaClient } from "../../src/generated/prisma/client.ts";
import type { DemoCustomer } from "./demo-history.ts";
import { seedGuest } from "./seed-guest.ts";

/** Emails earlier seed versions used (2026-11-03: the admin moved to DEMO_ACCOUNTS). */
const RETIRED_SEED_EMAILS = ["admin@shelfwise.dev"];
export async function seedUsers(
  prisma: PrismaClient,
  customers: readonly DemoCustomer[],
  today: Date,
) {
  // Accounts earlier versions of this seed created, now replaced by DEMO_ACCOUNTS.
  await prisma.user.deleteMany({
    where: { email: { in: RETIRED_SEED_EMAILS }, orders: { none: {} } },
  });
  const admin = DEMO_ACCOUNTS.admin;
  await prisma.user.upsert({
    where: { email: admin.email },
    create: { email: admin.email, name: admin.name, role: "ADMIN", emailVerifiedAt: today },
    update: { name: admin.name, role: "ADMIN" },
  });
  await seedGuest(prisma, today);
  // Demo people this run no longer generates (e.g. after a seed change). Only seeded
  // customers use example.com, a reserved domain no real customer can have. Their
  // reviews go with them (cascade); their orders are rewritten below.
  const staleCustomers = await prisma.user.deleteMany({
    where: {
      email: { endsWith: "@example.com", notIn: customers.map((c) => c.email) },
      role: "CUSTOMER",
    },
  });
  const userIds: string[] = [];
  for (const customer of customers) {
    const row = await prisma.user.upsert({
      where: { email: customer.email },
      create: {
        email: customer.email,
        name: customer.name,
        role: "CUSTOMER",
        emailVerifiedAt: customer.createdAt,
        createdAt: customer.createdAt,
      },
      update: { name: customer.name },
    });
    userIds.push(row.id);
  }
  return { userIds, staleCustomers };
}
