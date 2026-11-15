import type { Logger } from "@nestjs/common";

import { makePublishSafe, makeSubscribeSafe } from "./redis-publisher.js";

describe("makePublishSafe", () => {
  const log = () => {
    const warn = vi.fn();
    return { warn, logger: { warn } as unknown as Logger };
  };

  it("passes a working publish through", async () => {
    const client = makePublishSafe({ publish: vi.fn().mockResolvedValue(2) }, log().logger);
    expect(await client.publish("c", "m")).toBe(2);
  });

  it("★ never rejects: a failed publish resolves to 0 receivers, warned once per outage", async () => {
    const { warn, logger } = log();
    const raw = vi
      .fn()
      .mockRejectedValue(Object.assign(new Error("down"), { code: "ECONNREFUSED" }));
    const client = makePublishSafe({ publish: raw }, logger);
    // Called and dropped, the way the Socket.IO adapter and emitter call it.
    await expect(client.publish("c", "m")).resolves.toBe(0);
    await expect(client.publish("c", "m")).resolves.toBe(0);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]![0])).toContain("ECONNREFUSED");

    raw.mockResolvedValueOnce(1); // back
    await client.publish("c", "m");
    raw.mockRejectedValueOnce(new Error("down again"));
    await client.publish("c", "m");
    expect(warn).toHaveBeenCalledTimes(2); // a new outage is reported again
  });
});

describe("makeSubscribeSafe", () => {
  it("★ catches (un)subscribe calls that fail because the connection closed", async () => {
    const closed = (..._args: unknown[]) => Promise.reject(new Error("Connection is closed."));
    const client = makeSubscribeSafe({
      subscribe: vi.fn(closed),
      psubscribe: vi.fn(closed),
      unsubscribe: vi.fn(closed),
      punsubscribe: vi.fn(closed),
    });
    for (const call of [
      client.subscribe("a"),
      client.psubscribe("b*"),
      client.unsubscribe("a"),
      client.punsubscribe("b*"),
    ]) {
      await expect(call).resolves.toBeUndefined();
    }
  });
});
