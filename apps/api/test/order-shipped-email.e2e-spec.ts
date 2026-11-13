import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { OrderStatus } from "@shelfwise/shared";
import request from "supertest";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { CacheInvalidationService } from "../src/cache/cache-invalidation.service.js";
import { AdminGuard } from "../src/common/admin.guard.js";
import { loadConfig } from "../src/config/config.module.js";
import { EmailJobs } from "../src/mail/email.jobs.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { EMAIL_JOBS } from "../src/queues/email.queue.js";

const MAILPIT = "http://localhost:8025/api/v1";

interface MailpitMessage {
  Subject: string;
  To: { Address: string }[];
  HTML: string;
  Text: string;
}

/**
 * ★ The shipping update, all the way (CHECKLIST 15): the admin ships the order over HTTP
 * (`PATCH /admin/orders/:id/status`), which queues `order-shipped` on the real `email`
 * queue; the worker's processor renders it and sends it to Mailpit, read back through
 * Mailpit's API. The admin guard is a pass until Phase 10. Needs Postgres, Redis, Mailpit.
 */
describe("order shipped email (Redis, Mailpit)", () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const tag = randomUUID().slice(0, 8);
  const userId = randomUUID();
  const addresses: string[] = [];
  let serial = Math.floor(Math.random() * 900_000);

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideGuard(AdminGuard)
      .useValue({ canActivate: () => true })
      .overrideProvider(CacheInvalidationService)
      .useValue({ invalidate: () => Promise.resolve() })
      .compile();
    app = module.createNestApplication();
    configureApp(app, loadConfig().env);
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.user.create({
      data: { id: userId, email: `ship-${tag}@example.test`, name: "U" },
    });
    app.get(EmailJobs).start();
  }, 60_000);

  afterAll(async () => {
    if (prisma) {
      await prisma.order.deleteMany({ where: { email: { in: addresses } } });
      await prisma.user.deleteMany({ where: { id: userId } });
    }
    for (const to of addresses) {
      await fetch(`${MAILPIT}/search?query=${encodeURIComponent(`to:"${to}"`)}`, {
        method: "DELETE",
      });
    }
    await app?.close();
  });

  const orderIn = async (status: OrderStatus, owner: string | null) => {
    const id = randomUUID();
    const email = `shipped-${tag}-${addresses.length}@example.test`;
    addresses.push(email);
    const number = `SW-1996-${String(++serial % 1_000_000).padStart(6, "0")}`;
    await prisma.order.create({
      data: {
        id,
        number,
        userId: owner,
        email,
        status,
        subtotalCents: 1299,
        shippingCents: 395,
        vatCents: 111,
        totalCents: 1694,
        shippingAddress: {
          fullName: "Ada Lovelace",
          line1: "Torstraße 1",
          postalCode: "10119",
          city: "Berlin",
          country: "DE",
        },
        items: {
          create: {
            title: `Shipped ${tag}`,
            authorNames: "A",
            format: "PAPERBACK",
            isbn: "9780000000002",
            unitPriceCents: 1299,
            quantity: 1,
            vatRateBps: 700,
          },
        },
      },
    });
    return { id, email, number };
  };

  const mailTo = async (to: string, waitMs = 15_000): Promise<MailpitMessage | null> => {
    for (let waited = 0; waited <= waitMs; waited += 250) {
      const res = await fetch(`${MAILPIT}/search?query=${encodeURIComponent(`to:"${to}"`)}`);
      const { messages } = (await res.json()) as { messages: { ID: string }[] };
      if (messages.length > 0) {
        return (await (
          await fetch(`${MAILPIT}/message/${messages[0]!.ID}`)
        ).json()) as MailpitMessage;
      }
      await new Promise((r) => setTimeout(r, 250));
    }
    return null;
  };

  it("★ reaches the customer when the admin ships, with the tracking number", async () => {
    const { id, email, number } = await orderIn("FULFILLED", userId);
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/orders/${id}/status`)
      .send({ action: "SHIP", trackingNumber: "00340434161094042557" })
      .expect(200);

    const mail = await mailTo(email);
    expect(mail).not.toBeNull();
    expect(mail!.Subject).toBe(`Your Shelfwise order ${number} is on its way`);
    expect(mail!.To.map((t) => t.Address)).toEqual([email]);
    expect(mail!.Text).toContain("00340434161094042557");
    expect(mail!.Text).toContain(`1 × Shipped ${tag} (Paperback)`);
    expect(mail!.HTML).toContain(`/account/orders/${number}`);
  });

  it("isn't sent when the order was delivered or refunded before the job ran", async () => {
    for (const status of ["DELIVERED", "REFUNDED"] as const) {
      const { id, email } = await orderIn(status, null);
      expect(
        await app.get(EmailJobs).run({ name: EMAIL_JOBS.orderShipped, data: { orderId: id } }),
      ).toBe("skipped: nothing to send");
      expect(await mailTo(email, 500)).toBeNull();
    }
  });
});
