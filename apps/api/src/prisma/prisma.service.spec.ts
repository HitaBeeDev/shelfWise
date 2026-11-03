import { Test } from "@nestjs/testing";

import { AppModule } from "../app.module.js";
import { PrismaService } from "./prisma.service.js";

describe("PrismaService", () => {
  it("is one shared instance across the app", async () => {
    const app = await Test.createTestingModule({ imports: [AppModule] }).compile();
    // Plain comparisons: Vitest's matchers recurse forever describing a Prisma client. And
    // no `instanceof`: Prisma's constructor returns a proxy that hides the subclass from
    // the prototype chain, though its methods (the shutdown hook) are all there.
    const prisma = app.get(PrismaService);
    expect(prisma === app.get(PrismaService)).toBe(true);
    expect(typeof prisma.onModuleDestroy).toBe("function");
    expect(typeof prisma.product.findMany).toBe("function");
    await app.close();
  });

  it("disconnects when the app shuts down", async () => {
    const app = await Test.createTestingModule({ imports: [AppModule] }).compile();
    const prisma = app.get(PrismaService);
    const disconnect = vi.spyOn(prisma, "$disconnect").mockResolvedValue(undefined);
    await app.close();
    expect(disconnect).toHaveBeenCalledOnce();
  });
});
