import { EmailJobs } from "../src/mail/email.jobs.js";
import { InventoryJobs } from "../src/modules/inventory/inventory.jobs.js";
import { NewBookEmails } from "../src/modules/inventory/new-books/new-book-emails.service.js";
import { InventoryQueue } from "../src/queues/inventory.queue.js";

const MAILPIT = "http://localhost:8025/api/v1";

import { setup } from "./author-follows.fixture.js";

describe("author follows (database, Redis, Mailpit) · notification delivery", () => {
  const fixture = setup();
  const { newBook, other, author, followAll, users, tag, books } = fixture;

  it("composes the email when sent: nothing once unfollowed or sold out again", async () => {
    const id = await newBook(2, [
      { authorId: other.id, role: "AUTHOR" },
      { authorId: author.id, role: "AUTHOR" },
    ]);
    await followAll(author.id, [users[3]!]);
    await followAll(other.id, [users[3]!]);
    try {
      const message = await fixture.app
        .get(NewBookEmails)
        .noticeEmail({ userId: users[3]!, productId: id });
      expect(message?.subject).toBe(
        `New from ${other.name} and ${author.name}: New ${tag} ${books.length}`,
      );
      expect(message?.idempotencyKey).toBe(`new-book/${id}/${users[3]}`);
      await fixture.prisma.authorFollow.deleteMany({ where: { userId: users[3]! } });
      expect(
        await fixture.app.get(NewBookEmails).noticeEmail({ userId: users[3]!, productId: id }),
      ).toBeNull();
      await followAll(author.id, [users[3]!]);
      await fixture.prisma.product.update({ where: { id }, data: { stock: 0 } });
      expect(
        await fixture.app.get(NewBookEmails).noticeEmail({ userId: users[3]!, productId: id }),
      ).toBeNull();
    } finally {
      await fixture.prisma.authorFollow.deleteMany({ where: { userId: users[3]! } });
    }
  });

  it("★ all the way: a new book's stock check reaches the follower's inbox", async () => {
    fixture.app.get(InventoryJobs).start();
    fixture.app.get(EmailJobs).start();
    const reader = users[2]!;
    await followAll(author.id, [reader]);
    try {
      const id = await newBook(4, [{ authorId: author.id, role: "AUTHOR" }]);
      const slug = `follow-${tag}-${books.length}`;
      await fixture.app.get(InventoryQueue).enqueueStockCheck([id]);

      const title = `New ${tag} ${books.length}`;
      const to = `follow-${tag}-2@example.test`;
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
      expect(mail?.Subject).toBe(`New from ${author.name}: ${title}`);
      expect(mail!.HTML).toContain(`http://localhost:3000/book/${slug}`);
      expect(mail!.HTML).toContain("http://localhost:3000/account/following");
    } finally {
      await fixture.prisma.authorFollow.deleteMany({ where: { userId: reader } });
    }
  });
});
