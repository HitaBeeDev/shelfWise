import { Injectable, NotFoundException } from "@nestjs/common";
import { deliveryEstimate, simulateTracking, type Tracking } from "@shelfwise/shared";

import { PrismaService } from "../../../prisma/prisma.service.js";
import { CARRIER_SPEED } from "../shipment-view.js";

/** The public tracking page. Tracking is computed, so it's always current. */
@Injectable()
export class ParcelTrackingService {
  constructor(private readonly prisma: PrismaService) {}

  /** Public, so never the recipient. */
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
}
