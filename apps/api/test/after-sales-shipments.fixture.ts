import { trackingSchema } from "@shelfwise/shared";

import { CarrierService } from "../src/modules/orders/after-sales/carrier.service.js";
import { OrderActionsService } from "../src/modules/orders/order-actions.service.js";
import { PaymentCapture } from "../src/modules/payments/payment-capture.service.js";
import type { AfterSalesFixture } from "./after-sales.fixture.js";

export async function shipAndDeliver(fixture: AfterSalesFixture) {
  const { authorizedOrder, getOrder, books, api, until, tag } = fixture;
  const order = await authorizedOrder();
  await fixture.app.get(PaymentCapture).capture(order.orderId);
  await until(async () => (await getOrder(order.orderNumber)).status === "PAID");
  const actions = fixture.app.get(OrderActionsService);
  await actions.apply(order.orderId, { action: "FULFIL" });
  const lines = (await getOrder(order.orderNumber)).items;
  const lineA = lines.find((i) => i.productId === books.a)!;
  const lineB = lines.find((i) => i.productId === books.b)!;

  await actions.apply(order.orderId, {
    action: "SHIP",
    trackingNumber: `DEMO${tag}A`,
    itemIds: [lineA.id],
  });
  let view = await getOrder(order.orderNumber);
  expect(view.status).toBe("FULFILLED"); // part shipped
  expect(view.shipments).toHaveLength(1);
  await actions.apply(order.orderId, { action: "SHIP", trackingNumber: `DEMO${tag}B` });
  view = await getOrder(order.orderNumber);
  expect(view.status).toBe("SHIPPED");
  expect(view.shipments.map((s) => s.items)).toEqual([
    [{ title: lineA.title, quantity: 1 }],
    [{ title: lineB.title, quantity: 2 }],
  ]);

  // Public tracking, no personal data.
  fixture.signedIn = false;
  const tracking = trackingSchema.parse(
    (await api().get(`/api/v1/tracking/DEMO${tag}A`).expect(200)).body,
  );
  expect(tracking.events[0]?.kind).toBe("LABEL_CREATED");
  expect(JSON.stringify(tracking)).not.toContain("Erika");
  fixture.signedIn = true;

  // Not delivered: no withdrawal yet.
  await api()
    .post(`/api/v1/orders/${order.orderNumber}/returns`)
    .send({
      items: [{ itemId: lineB.id, quantity: 1 }],
      reason: "WITHDRAWAL",
      resolution: "REFUND",
    })
    .expect(409);

  // A week later (carrier time), every parcel is delivered: the order is DELIVERED.
  const run = await fixture.app.get(CarrierService).sync(new Date(Date.now() + 7 * 86_400_000));
  // Other test files' parcels are delivered too.
  expect(run.delivered).toBeGreaterThanOrEqual(1);
  expect((await getOrder(order.orderNumber)).status).toBe("DELIVERED");
  expect(
    await fixture.prisma.shipmentEvent.count({ where: { shipment: { orderId: order.orderId } } }),
  ).toBeGreaterThan(5);
  return { order, lineB };
}
