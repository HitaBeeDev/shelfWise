import { renderBackInStock } from "./back-in-stock.js";

const plain = (s: string) =>
  s.replaceAll("<!-- -->", "").replaceAll(String.fromCharCode(0xa0), " ");

/** ★ The back-in-stock notice (CHECKLIST 15). */
describe("back-in-stock email", () => {
  it("names the book and price, links to it, and says it's the only one", async () => {
    const bookUrl = "https://shelfwise.example/book/kafka-am-strand";
    const { subject, html, text } = await renderBackInStock({
      name: "Ada",
      book: { title: "Kafka am Strand", authorNames: "Haruki Murakami", priceCents: 1299 },
      bookUrl,
    });
    expect(subject).toBe("Back in stock: Kafka am Strand");
    expect(html).toContain(`href="${bookUrl}"`);
    expect(plain(text)).toContain("Kafka am Strand by Haruki Murakami");
    expect(plain(text)).toContain("12,99 €");
    expect(plain(text)).toContain("This is the only email about it");
  });
});
