import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import {
  deliveryEstimate,
  simulateTracking,
  type Tracking,
  type TrackingEventKind,
} from "@shelfwise/shared";

import { PrismaService } from "../../../prisma/prisma.service.js";
import { EmailQueue } from "../../../queues/email.queue.js";
import type { Sweep } from "../../../queues/sweeps.js";
import { OrderTransactions } from "../../events/order-transactions.js";
import { CARRIER_SPEED } from "../order-view.js";
import { transitionOrder } from "../transition-order.js";

/** Events worth an email (the rest show on the order page only). */
export const NOTIFY: readonly TrackingEventKind[] = [
  "OUT_FOR_DELIVERY",
  "DELAYED",
  "FAILED_ATTEMPT",
  "DELIVERED",
];

export interface CarrierSyncRun {
  shipments: number;
  newEvents: number;
  delivered: number;
}

/**
 * ★ The simulated carrier (CHECKLIST 25.9), standing in for a carrier's tracking API and
 * webhooks. Tracking itself is computed (`simulateTracking`, deterministic per tracking
 * number), so the order page and `GET /tracking/:number` are always current.
 *
 * The sweep (worker, every minute) is the "carrier webhook": it records each new event
 * once (`shipment_events`, unique per kind and time), emails the customer about the ones
 * that matter (out for delivery, delayed, missed, delivered; one notice per event), and
 * when every parcel of an order is delivered moves it SHIPPED → DELIVERED through
 * `transitionOrder()`, like the admin's "deliver" button.
 */
@Injectable()
export class CarrierService {
  private readonly log = new Logger("Carrier");

  constructor(
    private readonly prisma: PrismaService,
    private readonly transactions: OrderTransactions,
    private readonly emails: EmailQueue,
  ) {}

  /** Public tracking: the parcel's events, never the recipient. */
  async tracking(trackingNumber: string, now = new Date()): Promise<Tracking> {
    const shipment = await this.prisma.shipment.findUnique({
      where: { trackingNumber },
      select: {
        carrier: true,
        trackingNumber: true,
        shippedAt: true,
        order: { select: { shippingMethod: true } },
      },
    });
    if (!shipment) throw new NotFoundException("No parcel with that tracking number.");
    const events = simulateTracking({
      trackingNumber,
      shippedAt: shipment.shippedAt,
      now,
      speed: CARRIER_SPEED,
    });
    const estimate = deliveryEstimate(shipment.shippedAt, shipment.order.shippingMethod);
    return {
      carrier: shipment.carrier,
      trackingNumber,
      status: events.at(-1)?.kind ?? "LABEL_CREATED",
      estimatedDelivery: { earliest: estimate.earliest, latest: estimate.latest },
      events,
    };
  }

  async sync(now = new Date()): Promise<CarrierSyncRun> {
    const open = await this.prisma.shipment.findMany({
      where: { deliveredAt: null },
      select: {
        id: true,
        orderId: true,
        trackingNumber: true,
        shippedAt: true,
        events: { select: { kind: true, at: true } },
      },
      take: 200,
    });
    const run: CarrierSyncRun = { shipments: open.length, newEvents: 0, delivered: 0 };
    for (const shipment of open) {
      const known = new Set(shipment.events.map((e) => `${e.kind}@${e.at.toISOString()}`));
      const events = simulateTracking({
        trackingNumber: shipment.trackingNumber,
        shippedAt: shipment.shippedAt,
        now,
        speed: CARRIER_SPEED,
      }).filter((e) => !known.has(`${e.kind}@${e.at}`));
      if (events.length === 0) continue;
      const { count } = await this.prisma.shipmentEvent.createMany({
        data: events.map((e) => ({
          shipmentId: shipment.id,
          kind: e.kind,
          at: new Date(e.at),
          location: e.location,
          detail: e.detail,
        })),
        skipDuplicates: true,
      });
      run.newEvents += count;
      for (const event of events.filter((e) => NOTIFY.includes(e.kind))) {
        await this.emails
          .enqueueNotice({
            notice: "tracking",
            refId: shipment.id,
            key: `${event.kind}@${event.at}`,
          })
          .catch((error: unknown) =>
            this.log.error(`Tracking notice not queued: ${String(error)}`),
          );
      }
      const delivered = events.find((e) => e.kind === "DELIVERED");
      if (delivered) {
        await this.prisma.shipment.update({
          where: { id: shipment.id },
          data: { deliveredAt: new Date(delivered.at) },
          select: { id: true },
        });
        if (await this.deliverOrderIfComplete(shipment.orderId)) run.delivered++;
      }
    }
    if (run.newEvents > 0) this.log.log(`Carrier sync: ${JSON.stringify(run)}`);
    return run;
  }

  /** SHIPPED → DELIVERED once no parcel of the order is on its way (row-locked). */
  private deliverOrderIfComplete(orderId: string): Promise<boolean> {
    return this.transactions.run(async (tx) => {
      const [order] = await tx.$queryRaw<{ status: string }[]>`
        SELECT status::text AS status FROM orders WHERE id = ${orderId}::uuid FOR UPDATE`;
      if (order?.status !== "SHIPPED") return false;
      const onTheWay = await tx.shipment.count({ where: { orderId, deliveredAt: null } });
      if (onTheWay > 0) return false;
      await transitionOrder(tx, orderId, "SHIPPED", "DELIVERED");
      return true;
    });
  }

  /** Every minute in the worker (SweepScheduler). */
  sweeps(): Sweep[] {
    return [{ name: "carrier-sync", pattern: "* * * * *", run: () => this.sync() }];
  }
}
