import { randomUUID } from "node:crypto";

import type { AdminGateway } from "./admin.gateway.js";
import { AdminEvents } from "./admin-events.js";
import { AdminSocketAuth } from "./admin-socket-auth.js";

const order = {
  orderId: randomUUID(),
  number: "SW-2026-000123",
  totalCents: 2598,
  itemCount: 2,
  at: new Date().toISOString(),
};

describe("AdminEvents", () => {
  it("sends a validated event through the gateway when this process serves sockets", async () => {
    const gateway = { serving: true, emit: vi.fn() };
    await new AdminEvents(gateway as unknown as AdminGateway).publish({
      name: "order.paid",
      payload: order,
    });
    expect(gateway.emit).toHaveBeenCalledWith({ name: "order.paid", payload: order });
  });

  it("only logs in the worker (no socket server there)", async () => {
    const gateway = { serving: false, emit: vi.fn() };
    await new AdminEvents(gateway as unknown as AdminGateway).publish({
      name: "order.paid",
      payload: order,
    });
    expect(gateway.emit).not.toHaveBeenCalled();
  });

  it("rejects a malformed payload instead of throwing at the call site", () => {
    const gateway = { serving: true, emit: vi.fn() };
    const result = new AdminEvents(gateway as unknown as AdminGateway).publish({
      name: "order.paid",
      payload: { ...order, itemCount: 0 },
    });
    expect(result).toBeInstanceOf(Promise);
    return expect(result).rejects.toThrow();
  });
});

describe("AdminSocketAuth (until Phase 10)", () => {
  it("★ lets no one in: there are no access tokens to verify yet", async () => {
    const auth = new AdminSocketAuth();
    for (const token of [undefined, null, "", "anything", { role: "ADMIN" }]) {
      expect(await auth.authenticate(token)).toBeNull();
    }
  });
});
