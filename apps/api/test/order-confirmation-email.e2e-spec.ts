import { randomUUID } from "node:crypto";

import type { INestApplicationContext } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { OrderStatus } from "@shelfwise/shared";

import { AppModule } from "../src/app.module.js";
import { EmailJobs } from "../src/mail/email.jobs.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { EMAIL_JOBS, EmailQueue } from "../src/queues/email.queue.js";

/** Mailpit's API (the local SMTP catcher, `brew services start mailpit`). */
const MAILPIT = "http://localhost:8025/api/v1";

interface MailpitMessage {
  ID: string;
  Subject: string;
  From: { Address: string; Name: string };
  To: { Address: string }[];
  HTML: string;
  Text: string;
}

/**
 * ★ The order confirmation, all the way (CHECKLIST 15): a job on the real `email` queue,
 * the worker's processor, the React Email template, SMTP into Mailpit; read back through
 * Mailpit's API. Needs Postgres, Redis and Mailpit (local services).
 */
describe("order confirmation email (Redis, Mailpit)", () => {
  let app: INestApplicationContext;
  let prisma: PrismaService;
  const tag = randomUUID().slice(0, 8);
  const userId = randomUUID();
  const addresses: string[] = [];
  let serial = Math.floor(Math.random() * 900_000);

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = await module.init();
    prisma = app.get(PrismaService);
    await prisma.user.create({
      data: { id: userId, email: `mail-${tag}@example.test`, name: "U" },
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
    const email = `confirm-${tag}-${addresses.length}@example.test`;
    addresses.push(email);
    const number = `SW-1997-${String(++serial % 1_000_000).padStart(6, "0")}`;
    await prisma.order.create({
      data: {
        id,
        number,
        userId: owner,
        email,
        status,
        subtotalCents: 2598,
        shippingCents: 395,
        vatCents: 196,
        totalCents: 2993,
        shippingAddress: {
          fullName: "Ada Lovelace",
          line1: "Torstraße 1",
          postalCode: "10119",
          city: "Berlin",
          country: "DE",
        },
        items: {
          create: {
            title: `Kafka am Strand ${tag}`,
            authorNames: "Haruki Murakami",
            format: "PAPERBACK",
            isbn: "9780000000002",
            unitPriceCents: 1299,
            quantity: 2,
            vatRateBps: 700,
          },
        },
      },
    });
    return { id, email, number };
  };

  /** The message sent to `to`, once Mailpit has it (up to 15 s), or null. */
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

  it("★ arrives for a paid order, with the order, the VAT line and a link to the order page", async () => {
    const { id, email, number } = await orderIn("PAID", userId);
    await app.get(EmailQueue).enqueue(EMAIL_JOBS.orderConfirmation, id);

    const mail = await mailTo(email);
    expect(mail).not.toBeNull();
    expect(mail!.Subject).toBe(`Your Shelfwise order ${number} is confirmed`);
    expect(mail!.From).toEqual({ Address: "orders@shelfwise.test", Name: "Shelfwise" });
    expect(mail!.To.map((t) => t.Address)).toEqual([email]);
    expect(mail!.Text).toContain(`Kafka am Strand ${tag}`);
    expect(mail!.Text).toMatch(/darin enthalten 7% MwSt\.\s+1,96\s€/);
    expect(mail!.HTML).toContain(`href="http://localhost:3000/account/orders/${number}"`);
  });

  it("gives a guest the email without a link to an account page they don't have", async () => {
    const { id, email } = await orderIn("PAID", null);
    await app.get(EmailQueue).enqueue(EMAIL_JOBS.orderConfirmation, id);
    const mail = await mailTo(email);
    expect(mail).not.toBeNull();
    expect(mail!.HTML).not.toContain("/account/orders");
  });

  it("is sent once, however often the job is queued", async () => {
    const { id, email } = await orderIn("PAID", null);
    const queue = app.get(EmailQueue);
    await queue.enqueue(EMAIL_JOBS.orderConfirmation, id);
    await queue.enqueue(EMAIL_JOBS.orderConfirmation, id); // same job id: ignored
    expect(await mailTo(email)).not.toBeNull();
    await new Promise((r) => setTimeout(r, 1_000));
    const res = await fetch(`${MAILPIT}/search?query=${encodeURIComponent(`to:"${email}"`)}`);
    expect(((await res.json()) as { messages: unknown[] }).messages).toHaveLength(1);
  });

  it("isn't sent when the order was refunded before the job ran", async () => {
    const { id, email } = await orderIn("REFUNDED", null);
    expect(
      await app.get(EmailJobs).run({ name: EMAIL_JOBS.orderConfirmation, data: { orderId: id } }),
    ).toBe("skipped: nothing to send");
    expect(await mailTo(email, 1_000)).toBeNull();
  });
});
