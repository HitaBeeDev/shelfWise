import { renderSpecialOrderAnswer } from "./special-order.js";

const plain = (s: string) =>
  s.replaceAll("<!-- -->", "").replaceAll(String.fromCharCode(0xa0), " ");

/** ★ The answer to a special order (CHECKLIST 25.1). */
describe("special-order answer email", () => {
  const base = {
    name: "Ada",
    request: { title: "Der Vorleser", author: "Bernhard Schlink" },
    requestsUrl: "https://shelfwise.example/account/special-orders",
  };

  it("found: names the book and price and links to it", async () => {
    const url = "https://shelfwise.example/book/der-vorleser";
    const { subject, html, text } = await renderSpecialOrderAnswer({
      ...base,
      staffNote: "The paperback, arriving Thursday.",
      book: { title: "Der Vorleser", authorNames: "Bernhard Schlink", priceCents: 1200, url },
    });
    expect(subject).toBe("Ready to order: Der Vorleser");
    expect(html).toContain(`href="${url}"`);
    expect(plain(text)).toContain("Der Vorleser by Bernhard Schlink");
    expect(plain(text)).toContain("12,00 €");
    expect(plain(text)).toContain("From the shop: The paperback, arriving Thursday.");
  });

  it("not found: says so with the reason and links to the requests page", async () => {
    const { subject, html, text } = await renderSpecialOrderAnswer({
      ...base,
      request: { title: "Out of Print Novel", author: null },
      staffNote: "The publisher stopped printing it.",
      book: null,
    });
    expect(subject).toBe("Your special order: Out of Print Novel");
    expect(html).toContain(`href="${base.requestsUrl}"`);
    expect(plain(text)).toContain("we couldn't find a way to get it");
    expect(plain(text)).toContain("The publisher stopped printing it.");
  });
});
