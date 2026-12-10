import type { INestApplication } from "@nestjs/common";

import { AdminEvents } from "../src/modules/events/admin-events.js";
import { setup } from "./admin-feed-redis.fixture.js";

describe("admin feed through Redis (adapter + emitter) · delivery and isolation", () => {
  const { opened, workerContext, adminSocket, collect, stockLow, apiInstance, key } = setup();

  it("★ the worker's events reach an admin connected to the API (redis-emitter → adapter)", async () => {
    const api = opened[0] as INestApplication;
    const worker = await workerContext();
    const socket = await adminSocket(api);
    const received = collect(socket);

    const event = stockLow();
    await worker.get(AdminEvents).publish(event);

    expect(await received).toEqual([{ name: event.name, payload: event.payload }]);
  });

  it("★ an event published on one API instance reaches admins on another, exactly once", async () => {
    const [a, b] = [opened[0] as INestApplication, await apiInstance()];
    const [onA, onB] = [await adminSocket(a), await adminSocket(b)];
    const [gotA, gotB] = [collect(onA), collect(onB)];

    const event = stockLow();
    await a.get(AdminEvents).publish(event);

    const expected = [{ name: event.name, payload: event.payload }];
    expect(await gotA).toEqual(expected); // its own admins: once, not again via Redis
    expect(await gotB).toEqual(expected);
  });

  it("another deployment's events (a different channel key) never arrive", async () => {
    const socket = await adminSocket(opened[0] as INestApplication);
    const received = collect(socket);
    const other = await apiInstance({ SOCKET_IO_REDIS_KEY: `${key}-other` });
    await other.get(AdminEvents).publish(stockLow());
    expect(await received).toEqual([]);
  });
});
