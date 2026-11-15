import { Injectable, Logger } from "@nestjs/common";
import { type AdminSocketEvent, adminSocketEvents } from "@shelfwise/shared";

import { AdminGateway } from "./admin.gateway.js";
import { AdminFeedEmitter } from "./admin-feed-emitter.js";

/**
 * Publishes the admin live feed's events (packages/shared `adminSocketEvents`), always
 * **after** the database commit. Every payload is validated against its shared schema
 * here, so a malformed event fails in the API's tests, not in an admin's browser.
 *
 * Transport (CHECKLIST 17): in the API, the `/admin` Socket.IO namespace (AdminGateway),
 * whose Redis adapter also reaches other API instances; in the worker, which has no
 * socket server, the Redis emitter (AdminFeedEmitter), delivered by the API's adapter.
 */
@Injectable()
export class AdminEvents {
  private readonly log = new Logger("AdminEvents");

  constructor(
    private readonly gateway: AdminGateway,
    private readonly emitter: AdminFeedEmitter,
  ) {}

  // async: a malformed payload rejects the promise instead of throwing at the call site.
  // eslint-disable-next-line @typescript-eslint/require-await
  async publish(event: AdminSocketEvent): Promise<void> {
    const payload = adminSocketEvents[event.name].parse(event.payload);
    const validated = { name: event.name, payload } as AdminSocketEvent;
    if (this.gateway.serving) {
      // This instance's admins at once; the Redis adapter carries it to the other instances.
      this.gateway.emit(validated);
    } else {
      // The worker: through Redis to the API's adapter.
      this.emitter.emit(validated);
    }
    this.log.debug(`${event.name} sent to the admin feed`);
  }
}
