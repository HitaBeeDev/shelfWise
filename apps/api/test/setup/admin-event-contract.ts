import { type AdminSocketEvent, adminSocketEvents } from "@shelfwise/shared";

import { AdminEvents } from "../../src/modules/events/admin-events.js";

/**
 * ★ Every admin feed event published during the e2e suite matches its shared schema
 * (CHECKLIST 17). Publishers run the real flows here (checkout, webhooks, admin actions,
 * the expiry sweep, low-stock checks); a malformed payload would only be logged by its
 * caller (an event never fails a payment), so without this check a test would pass while
 * the admin feed silently missed the event. Any such payload fails the test it happened in.
 *
 * A test that publishes a malformed payload on purpose calls `allowMalformedAdminEvents()`.
 */
const malformed: string[] = [];
let allowed = false;

export function allowMalformedAdminEvents(): void {
  allowed = true;
}

// Always invoked with `.call(this, …)` below.
// eslint-disable-next-line @typescript-eslint/unbound-method
const original = AdminEvents.prototype.publish;

beforeAll(() => {
  AdminEvents.prototype.publish = function (this: AdminEvents, event: AdminSocketEvent) {
    const result = adminSocketEvents[event.name].safeParse(event.payload);
    if (!result.success && !allowed) {
      malformed.push(
        `${event.name}: ${result.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`,
      );
    }
    return original.call(this, event);
  };
});

afterEach(() => {
  const found = malformed.splice(0);
  allowed = false;
  expect(found, "admin feed events that don't match packages/shared").toEqual([]);
});

afterAll(() => {
  AdminEvents.prototype.publish = original;
});
