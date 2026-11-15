import { Injectable, Logger } from "@nestjs/common";
import { type AdminSocketEvent, adminSocketEvents } from "@shelfwise/shared";

import { AdminGateway } from "./admin.gateway.js";

/**
 * Publishes the admin live feed's events (packages/shared `adminSocketEvents`), always
 * **after** the database commit. Every payload is validated against its shared schema
 * here, so a malformed event fails in the API's tests, not in an admin's browser.
 *
 * Transport: the `/admin` Socket.IO namespace (AdminGateway, CHECKLIST 17) in the API
 * process. The worker has no socket server: its events are validated and logged only,
 * until the Redis emitter (a later CHECKLIST 17 item) lets it publish through the API.
 */
@Injectable()
export class AdminEvents {
  private readonly log = new Logger("AdminEvents");

  constructor(private readonly gateway: AdminGateway) {}

  // async: a malformed payload rejects the promise instead of throwing at the call site.
  // eslint-disable-next-line @typescript-eslint/require-await
  async publish(event: AdminSocketEvent): Promise<void> {
    const payload = adminSocketEvents[event.name].parse(event.payload);
    if (this.gateway.serving) {
      this.gateway.emit({ name: event.name, payload } as AdminSocketEvent);
      this.log.debug(`${event.name} sent to the admin feed`);
    } else {
      this.log.log(`${event.name} ${JSON.stringify(payload)} (no socket server in this process)`);
    }
  }
}
