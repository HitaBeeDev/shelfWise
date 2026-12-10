import { EmailQueue } from "../src/queues/email.queue.js";
import { setup } from "./author-follows.fixture.js";

describe("author follows (database, Redis, Mailpit) · announcement claims", () => {
  const fixture = setup();
  const { followAll, author, users, other, newBook, announcedAt } = fixture;

  it("★ tells each follower of its authors once, when a new book is first buyable", async () => {
    await followAll(author.id, [users[0]!, users[1]!]);
    await followAll(other.id, [users[1]!, users[2]!]);
    try {
      // users[2] follows only the translator here: no email for a translation credit.
      const id = await newBook(0, [
        { authorId: author.id, role: "AUTHOR" },
        { authorId: other.id, role: "TRANSLATOR" },
      ]);
      expect(await fixture.notices.announce([id])).toBe(0); // sold out: not new yet
      expect(await announcedAt(id)).toBeNull();

      await fixture.prisma.product.update({ where: { id }, data: { stock: 3 } });
      expect(await fixture.notices.announce([id])).toBe(2);
      expect(await announcedAt(id)).not.toBeNull();
      expect(await fixture.notices.announce([id])).toBe(0); // once

      // A withdrawn book waits until it's back in the shop.
      const hidden = await newBook(2, [{ authorId: author.id, role: "AUTHOR" }], false);
      expect(await fixture.notices.announce([hidden])).toBe(0);
      expect(await announcedAt(hidden)).toBeNull();
    } finally {
      await fixture.prisma.authorFollow.deleteMany({ where: { userId: { in: users } } });
    }
  });

  it("★ concurrent checks announce a book once", async () => {
    await followAll(author.id, users);
    try {
      const id = await newBook(1, [{ authorId: author.id, role: "AUTHOR" }]);
      const counts = await Promise.all(
        Array.from({ length: 6 }, () => fixture.notices.announce([id])),
      );
      expect(counts.reduce((a, b) => a + b, 0)).toBe(users.length);
    } finally {
      await fixture.prisma.authorFollow.deleteMany({ where: { userId: { in: users } } });
    }
  });

  it("leaves the book unannounced when the emails can't be queued", async () => {
    const id = await newBook(1, [{ authorId: author.id, role: "AUTHOR" }]);
    const spy = vi
      .spyOn(fixture.app.get(EmailQueue), "enqueueNewBook")
      .mockRejectedValueOnce(new Error("Redis unreachable"));
    await expect(fixture.notices.announce([id])).rejects.toThrow("Redis unreachable");
    expect(await announcedAt(id)).toBeNull();
    spy.mockRestore();
    // The hourly sweep tries again.
    expect(await fixture.notices.sweep()).toBeGreaterThanOrEqual(0);
    expect(await announcedAt(id)).not.toBeNull();
  });
});
