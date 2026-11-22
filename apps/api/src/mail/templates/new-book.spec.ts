import { renderNewBook } from "./new-book.js";

const plain = (s: string) =>
  s.replaceAll("<!-- -->", "").replaceAll(String.fromCharCode(0xa0), " ");

/** ★ The new-book notice to followers (CHECKLIST 25.5). */
describe("new-book email", () => {
  it("names the followed author, the book and price, links to it and to unfollowing", async () => {
    const bookUrl = "https://shelfwise.example/book/intermezzo-hardcover";
    const followingUrl = "https://shelfwise.example/account/following";
    const { subject, html, text } = await renderNewBook({
      name: "Ada",
      book: { title: "Intermezzo", authorNames: "Sally Rooney", priceCents: 2600 },
      followed: "Sally Rooney",
      bookUrl,
      followingUrl,
    });
    expect(subject).toBe("New from Sally Rooney: Intermezzo");
    expect(html).toContain(`href="${bookUrl}"`);
    expect(html).toContain(`href="${followingUrl}"`);
    expect(plain(text)).toContain("Intermezzo by Sally Rooney is now in the shop, for 26,00 €");
    expect(plain(text)).toContain("You get this because you follow Sally Rooney.");
  });
});
