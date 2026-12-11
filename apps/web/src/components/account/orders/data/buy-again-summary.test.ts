import { expect, it } from "vitest";

import { buyAgainSummary } from "./buy-again-summary";

const localize = (message: string) => `<${message}>`;

it("lists added items, then skipped items with their localized reason", () => {
  const summary = buyAgainSummary(
    {
      added: [
        { quantity: 2, title: "Middlemarch" },
        { quantity: 1, title: "Persuasion" },
      ],
      skipped: [
        { title: "Emma", reason: "out of stock" },
        { title: "Ulysses", reason: "unavailable" },
      ],
    },
    localize,
  );

  expect(summary).toBe(
    "2 × Middlemarch, 1 × Persuasion · Emma: <out of stock> Ulysses: <unavailable>",
  );
});

it("leaves out an empty section", () => {
  expect(
    buyAgainSummary({ added: [], skipped: [{ title: "Emma", reason: "gone" }] }, localize),
  ).toBe("Emma: <gone>");
  expect(buyAgainSummary({ added: [], skipped: [] }, localize)).toBe("");
});
