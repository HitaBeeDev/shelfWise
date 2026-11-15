import { randomUUID } from "node:crypto";

import type { PrismaService } from "../../prisma/prisma.service.js";
import type { AccessTokens } from "../auth/access-tokens.js";
import type { AdminGateway } from "./admin.gateway.js";
import { AdminEvents } from "./admin-events.js";
import type { AdminFeedEmitter } from "./admin-feed-emitter.js";
import { AdminSocketAuth } from "./admin-socket-auth.js";

const order = {
  orderId: randomUUID(),
  number: "SW-2026-000123",
  totalCents: 2598,
  itemCount: 2,
  at: new Date().toISOString(),
};

describe("AdminEvents", () => {
  const make = (serving: boolean) => {
    const gateway = { serving, emit: vi.fn() };
    const emitter = { emit: vi.fn() };
    const events = new AdminEvents(
      gateway as unknown as AdminGateway,
      emitter as unknown as AdminFeedEmitter,
    );
    return { gateway, emitter, events };
  };

  it("sends a validated event through the gateway when this process serves sockets", async () => {
    const { gateway, emitter, events } = make(true);
    await events.publish({ name: "order.paid", payload: order });
    expect(gateway.emit).toHaveBeenCalledWith({ name: "order.paid", payload: order });
    expect(emitter.emit).not.toHaveBeenCalled();
  });

  it("★ goes through the Redis emitter in the worker (no socket server there)", async () => {
    const { gateway, emitter, events } = make(false);
    await events.publish({ name: "order.paid", payload: order });
    expect(emitter.emit).toHaveBeenCalledWith({ name: "order.paid", payload: order });
    expect(gateway.emit).not.toHaveBeenCalled();
  });

  it("rejects a malformed payload instead of throwing at the call site", () => {
    const { events } = make(true);
    const result = events.publish({
      name: "order.paid",
      payload: { ...order, itemCount: 0 },
    });
    expect(result).toBeInstanceOf(Promise);
    return expect(result).rejects.toThrow();
  });
});

describe("AdminSocketAuth", () => {
  const userId = randomUUID();
  const make = (claims: unknown, dbRole: string | null) => {
    const tokens = { verify: vi.fn().mockResolvedValue(claims) };
    const prisma = {
      user: { findUnique: vi.fn().mockResolvedValue(dbRole ? { role: dbRole } : null) },
    };
    return {
      auth: new AdminSocketAuth(
        tokens as unknown as AccessTokens,
        prisma as unknown as PrismaService,
      ),
      prisma,
    };
  };
  const admin = { userId, role: "ADMIN", expiresAt: Date.now() + 60_000 };

  it("lets in a valid admin token whose user is an admin in the database", async () => {
    const { auth } = make(admin, "ADMIN");
    expect(await auth.authenticate("t")).toEqual({ userId, expiresAt: admin.expiresAt });
  });

  it("★ refuses an invalid token, a customer token, and a token whose user is no longer an admin", async () => {
    expect(await make(null, "ADMIN").auth.authenticate("t")).toBeNull();
    const customer = make({ ...admin, role: "CUSTOMER" }, "CUSTOMER");
    expect(await customer.auth.authenticate("t")).toBeNull();
    expect(customer.prisma.user.findUnique).not.toHaveBeenCalled(); // no query for a customer
    expect(await make(admin, "CUSTOMER").auth.authenticate("t")).toBeNull(); // demoted
    expect(await make(admin, null).auth.authenticate("t")).toBeNull(); // deleted
  });
});
