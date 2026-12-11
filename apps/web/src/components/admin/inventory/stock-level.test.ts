import { describe, expect, it } from "vitest";

import { stockLevel } from "./AdminInventory/stock-level";

describe("stockLevel", () => {
  it("is sold out at 0, low at or below the threshold, otherwise in stock", () => {
    expect(stockLevel({ stock: 0, lowStockThreshold: 0 }).label).toBe("Sold out");
    expect(stockLevel({ stock: 3, lowStockThreshold: 3 }).label).toBe("Low");
    expect(stockLevel({ stock: 4, lowStockThreshold: 3 }).label).toBe("In stock");
  });
});
