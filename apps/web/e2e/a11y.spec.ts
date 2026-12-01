import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

/**
 * ★ No axe violations (CHECKLIST §3.1) on home, a book, the catalog, search, the cart and
 * checkout, in light and dark (the two Playwright projects). WCAG 2.2 A and AA rules,
 * the bar the shop is built to.
 */
const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** axe on the page as it is now; a failure lists each rule, how often, and where. */
async function expectNoViolations(page: Page) {
  // Streamed sections and fonts in: what a reader sees, not a skeleton.
  await page.waitForLoadState("networkidle");
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  const report = violations.map(
    (v) =>
      `${v.id} (${v.impact ?? "?"}) × ${v.nodes.length}: ${v.help}\n` +
      v.nodes
        .slice(0, 5)
        .map((n) => `    ${n.target.join(" ")}`)
        .join("\n"),
  );
  expect(report, `axe found problems on ${page.url()}`).toEqual([]);
}

/** The first book in the catalog that can be bought: its page. */
async function openABook(page: Page) {
  await page.goto("/books?inStock=true");
  await page.locator('main a[href*="/book/"]').first().click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

test("home", async ({ page }) => {
  await page.goto("/");
  await expectNoViolations(page);
});

test("catalog", async ({ page }) => {
  await page.goto("/books");
  await expectNoViolations(page);
});

test("search", async ({ page }) => {
  await page.goto("/search?q=mystery");
  await expectNoViolations(page);
});

test("book", async ({ page }) => {
  await openABook(page);
  await expectNoViolations(page);
});

test("cart and checkout, with a book in the cart", async ({ page }) => {
  await openABook(page);
  await page.getByRole("button", { name: "Add to cart", exact: true }).click();
  // The cart drawer opens; the cart page and checkout are what's checked here.
  await page.goto("/cart");
  await expect(page.locator('main a[href*="/book/"]').first()).toBeVisible();
  await expectNoViolations(page);

  await page.goto("/checkout");
  await expect(page.getByRole("form", { name: "Checkout" })).toBeVisible();
  await expectNoViolations(page);
});
