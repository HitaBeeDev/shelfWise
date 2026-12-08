import { Injectable, Logger } from "@nestjs/common";
import { type AdminSocketEvent, adminSocketEvents } from "@shelfwise/shared";

import { AdminGateway } from "./admin.gateway.js";
import { AdminFeedEmitter } from "./admin-feed-emitter.js";

/**
 * Always after the commit. Payloads are validated here, so a malformed event fails in the
 * API's tests, not in an admin's browser. The worker has no socket server and publishes
 * through the Redis emitter instead.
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
      // The Redis adapter carries it to the other instances.
      this.gateway.emit(validated);
    } else {
      this.emitter.emit(validated);
    }
    this.log.debug(`${event.name} sent to the admin feed`);
  }
}
