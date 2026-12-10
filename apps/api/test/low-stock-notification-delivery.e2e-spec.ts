import { EmailJobs } from "../src/mail/email.jobs.js";
import { InventoryJobs } from "../src/modules/inventory/inventory.jobs.js";
import { InventoryQueue } from "../src/queues/inventory.queue.js";

const MAILPIT = "http://localhost:8025/api/v1";
const ADMIN = "admin@shelfwise.test";

import { setup } from "./low-stock.fixture.js";

describe("low-stock alerts (database, Redis, Mailpit) · notification delivery", () => {
  const fixture = setup();
  const { bookWith, alertedAt, tag, books } = fixture;

  it("the hourly sweep catches a book whose check was never queued", async () => {
    const id = await bookWith(1);
    const alerts = await fixture.lowStock.sweep();
    expect(alerts.map((a) => a.id)).toContain(id);
    const restocked = await bookWith(9);
    await fixture.prisma.product.update({
      where: { id: restocked },
      data: { lowStockAlertedAt: new Date() }, // alerted, then restocked without a check
    });
    await fixture.lowStock.sweep();
    expect(await alertedAt(restocked)).toBeNull();
  });

  it("★ all the way: a queued check reaches the admin's inbox", async () => {
    fixture.app.get(InventoryJobs).start();
    fixture.app.get(EmailJobs).start();
    const id = await bookWith(0, 3);
    const title = `Low ${tag} ${books.length}`;
    await fixture.app.get(InventoryQueue).enqueueStockCheck([id]);

    type Mail = { Subject: string; To: { Address: string }[]; Text: string };
    let mail: Mail | null = null;
    for (let waited = 0; waited < 15_000 && !mail; waited += 250) {
      const res = await fetch(
        `${MAILPIT}/search?query=${encodeURIComponent(`subject:"${title}"`)}`,
      );
      const { messages } = (await res.json()) as { messages: { ID: string }[] };
      if (messages[0]) {
        mail = (await (await fetch(`${MAILPIT}/message/${messages[0].ID}`)).json()) as Mail;
      } else await new Promise((r) => setTimeout(r, 250));
    }
    expect(mail).not.toBeNull();
    expect(mail!.Subject).toBe(`Low stock: ${title} (sold out)`);
    expect(mail!.To.map((t) => t.Address)).toEqual([ADMIN]);
    expect(mail!.Text).toContain(`/admin/books/${id}`);
  });
});
