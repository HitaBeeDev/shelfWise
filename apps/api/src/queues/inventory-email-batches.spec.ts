import { backInStockEmails, newBookEmails, wishlistEmails } from "./inventory-email-batches.js";

describe("inventory email batch job IDs", () => {
  it("deduplicates restock subscriptions by subscription ID", () => {
    const notices = [{ userId: "u", productId: "p", subscriptionId: "s" }];
    expect(backInStockEmails(notices).map(({ opts }) => opts.jobId)).toEqual([
      "email-back-in-stock-s",
    ]);
  });

  it("deduplicates author announcements by edition and follower", () => {
    const notices = [{ userId: "u", productId: "p" }];
    expect(newBookEmails(notices).map(({ opts }) => opts.jobId)).toEqual(["email-new-book-p-u"]);
  });

  it("separates wishlist alerts by occurrence and alert type", () => {
    const ids = wishlistEmails(
      [{ userId: "u", wishlistId: "w", productId: "p", wishlistAlert: "restock" }],
      17,
    ).map(({ opts }) => opts.jobId);
    expect(ids).toEqual(["email-wishlist-alert-w-p-restock-17"]);
  });
});
