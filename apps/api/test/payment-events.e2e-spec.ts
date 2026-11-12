import { randomUUID } from "node:crypto";

import { Test } from "@nestjs/testing";
import type Stripe from "stripe";

import { AppModule } from "../src/app.module.js";
import {
  type EventWork,
  PaymentEventsService,
} from "../src/modules/payments/payment-events.service.js";
import { PrismaService } from "../src/prisma/prisma.service.js";

/**
 * ★ Webhook idempotency (CHECKLIST 14.2) against Postgres: the event id and the event's
 * work commit together or not at all. The "work" here writes a genre row, so the test can
 * see exactly what committed.
 */
describe("PaymentEventsService.processOnce (database)", () => {
  let events: PaymentEventsService;
  let prisma: PrismaService;
  let close: () => Promise<void>;
  const tag = randomUUID().slice(0, 8);
  const eventIds: string[] = [];

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    const app = await module.init();
    events = app.get(PaymentEventsService);
    prisma = app.get(PrismaService);
    close = () => app.close();
  }, 60_000);

  afterAll(async () => {
    if (prisma) {
      await prisma.stripeEvent.deleteMany({ where: { id: { in: eventIds } } });
      await prisma.genre.deleteMany({ where: { slug: { startsWith: `evt-${tag}` } } });
    }
    await close?.();
  });

  const event = (type = "payment_intent.succeeded") => {
    const id = `evt_test_${tag}_${eventIds.length}`;
    eventIds.push(id);
    return { id, type, object: "event", data: { object: {} } } as unknown as Stripe.Event;
  };
  /** Work that writes one genre row named after the event. */
  const writeRow =
    (suffix = ""): EventWork =>
    async (tx, e) => {
      await tx.genre.create({
        data: { slug: `evt-${tag}-${e.id.split("_").at(-1)}${suffix}`, name: e.type },
        select: { id: true },
      });
    };
  const rows = (e: Stripe.Event) =>
    prisma.genre.count({ where: { slug: { startsWith: `evt-${tag}-${e.id.split("_").at(-1)}` } } });
  const recorded = (e: Stripe.Event) => prisma.stripeEvent.count({ where: { id: e.id } });

  it("records the event and its work together, then runs the after-commit step", async () => {
    const e = event();
    const after = vi.fn().mockResolvedValue(undefined);
    const result = await events.processOnce(e, async (tx, ev) => {
      await writeRow()(tx, ev);
      return after;
    });
    expect(result).toBe("processed");
    expect(await recorded(e)).toBe(1);
    expect(await rows(e)).toBe(1);
    expect(after).toHaveBeenCalledOnce();
  });

  it("does nothing the second time: same id → duplicate, work not run", async () => {
    const e = event();
    await events.processOnce(e, writeRow());
    const work = vi.fn();
    expect(await events.processOnce(e, work)).toBe("duplicate");
    expect(work).not.toHaveBeenCalled();
    expect(await rows(e)).toBe(1);
  });

  it("★ rolls back the event id with a failed work, so Stripe's retry does it again", async () => {
    const e = event();
    // Crash halfway: the row is written, then the work throws.
    await expect(
      events.processOnce(e, async (tx, ev) => {
        await writeRow()(tx, ev);
        throw new Error("crash halfway");
      }),
    ).rejects.toThrow("crash halfway");
    expect(await recorded(e)).toBe(0); // not marked processed
    expect(await rows(e)).toBe(0); // and the half-done work is gone
    // Stripe retries: this time the work succeeds, once.
    expect(await events.processOnce(e, writeRow())).toBe("processed");
    expect(await recorded(e)).toBe(1);
    expect(await rows(e)).toBe(1);
  });

  it("runs the work exactly once when the same event arrives twice at the same moment", async () => {
    const e = event();
    let runs = 0;
    const slowWork: EventWork = async (tx, ev) => {
      runs += 1;
      await tx.$executeRaw`SELECT pg_sleep(0.3)`; // hold the transaction open
      await writeRow(`-${runs}`)(tx, ev);
    };
    const results = await Promise.all([
      events.processOnce(e, slowWork),
      events.processOnce(e, slowWork),
    ]);
    expect(results.sort()).toEqual(["duplicate", "processed"]);
    expect(await rows(e)).toBe(1);
  });

  it("lets the second delivery do the work when the first one rolled back", async () => {
    const e = event();
    const failing: EventWork = async (tx) => {
      await tx.$executeRaw`SELECT pg_sleep(0.3)`;
      throw new Error("first attempt fails");
    };
    const [first, second] = await Promise.allSettled([
      events.processOnce(e, failing),
      (async () => {
        await new Promise((r) => setTimeout(r, 50)); // arrives while the first is running
        return events.processOnce(e, writeRow());
      })(),
    ]);
    expect(first.status).toBe("rejected");
    expect(second).toEqual({ status: "fulfilled", value: "processed" });
    expect(await rows(e)).toBe(1);
  });

  it("keeps the committed work when only the after-commit step fails (logged)", async () => {
    const e = event();
    const result = await events.processOnce(e, async (tx, ev) => {
      await writeRow()(tx, ev);
      return () => Promise.reject(new Error("queue down"));
    });
    expect(result).toBe("processed");
    expect(await recorded(e)).toBe(1);
    expect(await rows(e)).toBe(1);
  });

  it("acknowledges event types it has no handler for, without recording them", async () => {
    const e = event("customer.created");
    expect(await events.handle(e)).toBe("ignored");
    expect(await recorded(e)).toBe(0);
  });
});
