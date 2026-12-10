import { Injectable, Logger } from "@nestjs/common";
import { simulateTracking } from "@shelfwise/shared";

import { PrismaService } from "../../../prisma/prisma.service.js";
import type { Sweep } from "../../../queues/sweeps.js";
import { OrderTransactions } from "../../events/order-transactions.js";
import { CARRIER_SPEED } from "../shipment-view.js";
import { deliverOrderIfComplete } from "./order-delivery.js";
import { TrackingNotices } from "./tracking-notices.js";

export interface CarrierSyncRun {
  shipments: number;
  newEvents: number;
  delivered: number;
}

/**
 * Stands in for a carrier's webhooks: the per-minute sweep records each computed tracking
 * event once, emails the important ones, and delivers the order once every parcel has
 * arrived.
 */
@Injectable()
export class CarrierService {
  private readonly log = new Logger("Carrier");

  constructor(
    private readonly prisma: PrismaService,
    private readonly transactions: OrderTransactions,
    private readonly notices: TrackingNotices,
  ) {}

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
      await this.notices.notify(shipment.id, events);
      const delivered = events.find((e) => e.kind === "DELIVERED");
      if (delivered) {
        await this.prisma.shipment.update({
          where: { id: shipment.id },
          data: { deliveredAt: new Date(delivered.at) },
          select: { id: true },
        });
        if (await deliverOrderIfComplete(this.transactions, shipment.orderId)) run.delivered++;
      }
    }
    if (run.newEvents > 0) this.log.log(`Carrier sync: ${JSON.stringify(run)}`);
    return run;
  }

  sweeps(): Sweep[] {
    return [{ name: "carrier-sync", pattern: "* * * * *", run: () => this.sync() }];
  }
}
