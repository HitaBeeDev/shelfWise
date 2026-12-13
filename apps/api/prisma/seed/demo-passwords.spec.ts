import { DEMO_ACCOUNTS } from "@shelfwise/shared";

import type { PrismaClient } from "../../src/generated/prisma/client.ts";
import { setDemoPasswords } from "./demo-passwords.ts";

describe("setDemoPasswords", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("leaves the admin alone when only the guest is turned on", async () => {
    vi.stubEnv("SEED_DEMO_ACCOUNTS", "true");
    const findUnique = vi.fn().mockResolvedValue({ id: "guest", passwordHash: null });
    const update = vi.fn();
    const prisma = { user: { findUnique, update } } as unknown as PrismaClient;

    expect(await setDemoPasswords(prisma, [DEMO_ACCOUNTS.guest])).toBe("enabled");
    expect(findUnique.mock.calls).toEqual([[{ where: { email: DEMO_ACCOUNTS.guest.email } }]]);
    expect(update).toHaveBeenCalledOnce();
  });
});
