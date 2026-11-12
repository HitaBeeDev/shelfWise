import { Injectable, Logger } from "@nestjs/common";
import { type AdminSocketEvent, adminSocketEvents } from "@shelfwise/shared";

/**
 * Publishes the admin live feed's events (packages/shared `adminSocketEvents`), always
 * **after** the database commit. Every payload is validated against its shared schema
 * here, so a malformed event fails in the API's tests, not in an admin's browser.
 *
 * Transport: none yet. The Socket.IO gateway, its authenticated handshake and the Redis
 * emitter that lets the worker publish too are CHECKLIST Phase 17; until then an event
 * is validated and logged, and no browser receives it. Callers don't change when the
 * transport arrives.
 */
@Injectable()
export class AdminEvents {
  private readonly log = new Logger("AdminEvents");

  publish(event: AdminSocketEvent): Promise<void> {
    const payload = adminSocketEvents[event.name].parse(event.payload);
    this.log.log(`${event.name} ${JSON.stringify(payload)} (no live feed until Phase 17)`);
    return Promise.resolve();
  }
}
