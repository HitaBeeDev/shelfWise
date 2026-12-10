import { Injectable, Logger } from "@nestjs/common";
import { type simulateTracking, type TrackingEventKind } from "@shelfwise/shared";

import { EmailQueue } from "../../../queues/email.queue.js";

/** The rest only show on the order page. */
export const NOTIFY: readonly TrackingEventKind[] = [
  "OUT_FOR_DELIVERY",
  "DELAYED",
  "FAILED_ATTEMPT",
  "DELIVERED",
];

@Injectable()
export class TrackingNotices {
  private readonly log = new Logger("Carrier");

  constructor(private readonly emails: EmailQueue) {}

  /** One email per important event; a failed enqueue is logged, never fatal. */
  async notify(shipmentId: string, events: ReturnType<typeof simulateTracking>) {
    for (const event of events.filter((e) => NOTIFY.includes(e.kind))) {
      await this.emails
        .enqueueNotice({ notice: "tracking", refId: shipmentId, key: `${event.kind}@${event.at}` })
        .catch((error: unknown) => this.log.error(`Tracking notice not queued: ${String(error)}`));
    }
  }
}
