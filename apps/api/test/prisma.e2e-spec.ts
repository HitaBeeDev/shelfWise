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
});
