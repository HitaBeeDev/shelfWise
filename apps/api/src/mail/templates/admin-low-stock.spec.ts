import { renderAdminLowStock } from "./admin-low-stock.js";

const book = {
  title: "Kafka am Strand <deluxe>",
  authorNames: "Haruki Murakami",
  isbn: "9780000000002",
  stock: 3,
  threshold: 5,
};
const adminUrl = "https://shelfwise.example/admin/books/0190a000-0000-7000-8000-000000000001";
const plain = (s: string) => s.replaceAll("<!-- -->", "");

/** ★ The admin's low-stock alert (CHECKLIST 15). */
describe("admin low-stock email", () => {
  it("names the book, the copies left, the threshold and where to restock", async () => {
    const { subject, html, text } = await renderAdminLowStock({ book, adminUrl });
    expect(subject).toBe("Low stock: Kafka am Strand <deluxe> (3 left)");
    expect(plain(text)).toContain("Stock is now 3 copies");
    expect(plain(text)).toContain("set at 5 copies");
    expect(plain(text)).toContain("ISBN 9780000000002");
    expect(html).toContain(`href="${adminUrl}"`);
    expect(html).not.toContain("<deluxe>");
  });

  it("says sold out at zero, and copy for one", async () => {
    const out = await renderAdminLowStock({ book: { ...book, stock: 0, threshold: 1 }, adminUrl });
    expect(out.subject).toBe("Low stock: Kafka am Strand <deluxe> (sold out)");
    expect(plain(out.text)).toContain("Stock is now sold out");
    expect(plain(out.text)).toContain("set at 1 copy.");
  });
});
