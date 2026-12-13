import { hash, verify } from "@node-rs/argon2";
import { DEMO_ACCOUNTS } from "@shelfwise/shared";

import type { PrismaClient } from "../../src/generated/prisma/client.ts";
import { demoAccountsEnabled } from "./demo-accounts.ts";

type DemoAccount = (typeof DEMO_ACCOUNTS)[keyof typeof DEMO_ACCOUNTS];

export async function setDemoPasswords(
  prisma: PrismaClient,
  accounts: readonly DemoAccount[] = Object.values(DEMO_ACCOUNTS),
): Promise<"enabled" | "disabled"> {
  const enabled = demoAccountsEnabled(process.env);
  for (const account of accounts) {
    const user = await prisma.user.findUnique({ where: { email: account.email } });
    if (!user) continue;
    if (!enabled) {
      if (user.passwordHash) {
        await prisma.user.update({ where: { id: user.id }, data: { passwordHash: null } });
      }
      continue;
    }
    // The demo reader shows off the personal shelves, so it has consented:
    // set once, so the record of when stays put on reruns.
    if (account.email === DEMO_ACCOUNTS.customer.email && !user.personalizedAt) {
      await prisma.user.update({ where: { id: user.id }, data: { personalizedAt: new Date() } });
    }
    // argon2id with a random salt: only rehash when the stored hash doesn't match, so a
    // rerun leaves the row unchanged.
    if (user.passwordHash && (await verify(user.passwordHash, account.password))) continue;
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: await hash(account.password),
        emailVerifiedAt: user.emailVerifiedAt ?? new Date(),
      },
    });
  }
  return enabled ? "enabled" : "disabled";
}
