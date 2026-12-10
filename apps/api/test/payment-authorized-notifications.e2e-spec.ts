import { AdminEvents } from "../src/modules/events/admin-events.js";
import { setup } from "./payment-authorized.fixture.js";

describe("payment authorised (database) · notifications", () => {
  const fixture = setup();
  const { status, order, books, tag, authorised } = fixture;

  it("★ the admin feed hears every webhook status change, after the commit, once", async () => {
    const published: { name: string; to?: string; dbStatus: string }[] = [];
    const events = fixture.app.get(AdminEvents);
    const real = events.publish.bind(events);
    const publish = vi.spyOn(events, "publish").mockImplementation(async (e) => {
      if (e.name === "order.status_changed") {
        published.push({
          name: e.name,
          to: e.payload.to,
          dbStatus: await status(e.payload.orderId),
        });
      }
      return real(e); // still the real publish (schema check included)
    });
    try {
      const ok = await order([[books.a, 1]]);
      const eventId = `evt_auth_${tag}_feed`;
      await authorised(ok.orderId, ok.total, { eventId }).expect(204);
      await authorised(ok.orderId, ok.total, { eventId }).expect(204); // redelivered

      const short = await order([[books.b, 3]]);
      await fixture.prisma.product.update({ where: { id: books.b }, data: { stock: 2 } });
      await authorised(short.orderId, short.total).expect(204);

      expect(published).toEqual([
        { name: "order.status_changed", to: "AUTHORIZED", dbStatus: "AUTHORIZED" },
        { name: "order.status_changed", to: "CANCELLED", dbStatus: "CANCELLED" },
      ]);
    } finally {
      publish.mockRestore();
    }
  });
});
