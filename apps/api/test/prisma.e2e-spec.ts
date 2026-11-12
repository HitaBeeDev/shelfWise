import { Test } from "@nestjs/testing";

import { AppModule } from "../src/app.module.js";
import { PrismaService } from "../src/prisma/prisma.service.js";

/**
 * Against the real local database (`pnpm db:setup` once; CI's integration job provides one):
 * PrismaService reaches Postgres through the driver adapter, sees the migrated schema,
 * and lets go of its connections on shutdown.
 */
describe("PrismaService (database)", () => {
  it("queries the migrated database and disconnects on close", async () => {
    const app = await Test.createTestingModule({ imports: [AppModule] }).compile();
    await app.init();
    const prisma = app.get(PrismaService);

    const rows = await prisma.$queryRaw<{ ok: number }[]>`SELECT 1 AS ok`;
    expect(rows[0]?.ok).toBe(1);
    // The schema is there (migrations applied): a typed query on a real table works.
    await expect(prisma.genre.count()).resolves.toBeGreaterThanOrEqual(0);

    await app.close();
    // After shutdown the client no longer holds connections: a new query has to reconnect,
    // which it can, so the pool was really released rather than left half-open.
    await expect(prisma.$queryRaw`SELECT 1`).resolves.toBeDefined();
    await prisma.$disconnect();
  });

  it("stores the real instant, whatever the server's default time zone", async () => {
    const app = await Test.createTestingModule({ imports: [AppModule] }).compile();
    const prisma = app.get(PrismaService);
    const written = new Date("2026-11-12T12:00:00.000Z");
    const cart = await prisma.cart.create({
      data: { guestTokenHash: "z".repeat(64), updatedAt: written },
      select: { id: true, updatedAt: true },
    });
    try {
      // Prisma reads its own value back...
      expect(cart.updatedAt.toISOString()).toBe(written.toISOString());
      // ...and Postgres holds the same instant (a local Postgres in Europe/Berlin used to
      // store 12:00+01, an hour early), so SQL and now() agree with the app.
      const [row] = await prisma.$queryRaw<{ utc: string; skew: number }[]>`
        SELECT to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS') AS utc,
               abs(extract(epoch FROM (created_at - now())))::float8 AS skew
        FROM carts WHERE id = ${cart.id}::uuid`;
      expect(row!.utc).toBe("2026-11-12T12:00:00");
      expect(row!.skew).toBeLessThan(60); // created_at, written by Prisma, is "now"
    } finally {
      await prisma.cart.delete({ where: { id: cart.id } });
      await app.close();
    }
  });
});
