import { renderWishlistAlert } from "./wishlist-alert.js";

const plain = (s: string) =>
  s.replaceAll("<!-- -->", "").replaceAll(String.fromCharCode(0xa0), " ");
const base = {
  name: "Ada",
  listName: "Gifts",
  book: { title: "Kafka am Strand", authorNames: "Haruki Murakami", priceCents: 1299 },
  bookUrl: "https://shelfwise.example/book/kafka-am-strand",
  wishlistUrl: "https://shelfwise.example/account/wishlist",
};

/** ★ Wishlist alerts (CHECKLIST 25.6). */
describe("wishlist alert email", () => {
  it("says a book is back, from which list, and how to stop", async () => {
    const { subject, html, text } = await renderWishlistAlert({ ...base, kind: "restock" });
    expect(subject).toBe("Back in stock: Kafka am Strand");
    expect(plain(text)).toContain("from your list “Gifts” is available again, for 12,99 €");
    expect(html).toContain(`href="${base.wishlistUrl}"`);
  });

  it("gives the old and new price", async () => {
    const { subject, text } = await renderWishlistAlert({
      ...base,
      kind: "price",
      fromCents: 1299,
      toCents: 1400,
    });
    expect(subject).toBe("New price: Kafka am Strand");
    expect(plain(text)).toContain("it was 12,99 €, it is now 14,00 €");
  });
});
