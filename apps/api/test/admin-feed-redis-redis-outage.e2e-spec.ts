import { AdminEvents } from "../src/modules/events/admin-events.js";
import { setup } from "./admin-feed-redis.fixture.js";

describe("admin feed through Redis (adapter + emitter) · redis outage", () => {
  const { apiInstance, adminSocket, collect, stockLow } = setup();

  it("★ Redis down: the API still delivers to its own admins, and nothing crashes", async () => {
    const offline = await apiInstance({ REDIS_URL: "redis://localhost:6399" });
    const socket = await adminSocket(offline);
    const received = collect(socket);
    const event = stockLow();
    await offline.get(AdminEvents).publish(event);
    expect(await received).toEqual([{ name: event.name, payload: event.payload }]);
  });
});
