import { DEMO_ACCOUNTS } from "@shelfwise/shared";

import type { PrismaClient } from "../../src/generated/prisma/client.ts";

/** The template behind "Try the demo"; visitors get their own copies (src/modules/demo). */
export async function seedGuest(prisma: PrismaClient, today: Date): Promise<void> {
  const { email, name } = DEMO_ACCOUNTS.guest;
  await prisma.user.upsert({
    where: { email },
    create: { email, name, role: "CUSTOMER", emailVerifiedAt: today },
    update: { name, role: "CUSTOMER" },
  });
}
