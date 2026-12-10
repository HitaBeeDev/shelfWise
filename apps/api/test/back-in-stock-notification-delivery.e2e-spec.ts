import { randomUUID } from "node:crypto";

import { EmailJobs } from "../src/mail/email.jobs.js";
import { BackInStockEmails } from "../src/modules/inventory/back-in-stock/back-in-stock-emails.service.js";
import { InventoryJobs } from "../src/modules/inventory/inventory.jobs.js";
import { InventoryQueue } from "../src/queues/inventory.queue.js";

const MAILPIT = "http://localhost:8025/api/v1";

import { setup } from "./back-in-stock.fixture.js";

describe("back in stock (database, Redis, Mailpit) · notification delivery", () => {
  const fixture = setup();
  const { bookWith, users, subscribeAll, setStock, tag, books } = fixture;

  it("sold out again before sending: no email, and the customer keeps their place", async () => {
    const { id } = await bookWith(0);
    const message = await fixture.app.get(BackInStockEmails).noticeEmail({
      userId: users[1]!,
      productId: id,
      subscriptionId: randomUUID(),
    });
    expect(message).toBeNull();
    expect(
      await fixture.prisma.backInStockSubscription.count({
        where: { productId: id, userId: users[1]! },
      }),
    ).toBe(1);
  });

  it("★ all the way: a restock check reaches the customer's inbox", async () => {
    fixture.app.get(InventoryJobs).start();
    fixture.app.get(EmailJobs).start();
    const { id, slug } = await bookWith(0);
    const reader = users[3]!;
    await subscribeAll(id, [reader]);
    await setStock(id, 6);
    await fixture.app.get(InventoryQueue).enqueueStockCheck([id]);

    // Earlier tests queued notices to the same readers: look for this book's own email.
    const title = `Back ${tag} ${books.length}`;
    const to = `bis-${tag}-3@example.test`;
    const query = encodeURIComponent(`to:"${to}" subject:"${title}"`);
    let mail: { Subject: string; HTML: string } | null = null;
    for (let i = 0; i < 60 && !mail; i++) {
      const res = await fetch(`${MAILPIT}/search?query=${query}`);
      const { messages } = (await res.json()) as { messages: { ID: string }[] };
      if (messages[0]) {
        mail = (await (await fetch(`${MAILPIT}/message/${messages[0].ID}`)).json()) as {
          Subject: string;
          HTML: string;
        };
      } else await new Promise((r) => setTimeout(r, 250));
    }
    expect(mail?.Subject).toBe(`Back in stock: ${title}`);
    expect(mail!.HTML).toContain(`http://localhost:3000/book/${slug}`);
    await fetch(`${MAILPIT}/search?query=${encodeURIComponent(`to:"${to}"`)}`, {
      method: "DELETE",
    });
  });
});
