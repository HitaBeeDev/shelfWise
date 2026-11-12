import { removePurchased } from "./purchased.js";

const line = (id: string, productId: string, quantity: number) => ({ id, productId, quantity });

describe("removePurchased", () => {
  it("removes a line that was bought in full", () => {
    expect(removePurchased([line("l1", "a", 2)], [{ productId: "a", quantity: 2 }])).toEqual({
      lower: [],
      remove: ["l1"],
    });
  });

  it("keeps books added in another tab while paying, untouched", () => {
    const cart = [line("l1", "a", 1), line("l2", "b", 3)];
    expect(removePurchased(cart, [{ productId: "a", quantity: 1 }])).toEqual({
      lower: [],
      remove: ["l1"],
    });
  });

  it("keeps extra copies added on top of what was ordered", () => {
    expect(removePurchased([line("l1", "a", 3)], [{ productId: "a", quantity: 2 }])).toEqual({
      lower: [{ id: "l1", quantity: 1 }],
      remove: [],
    });
  });

  it("removes a line lowered below the ordered quantity in the meantime", () => {
    expect(removePurchased([line("l1", "a", 1)], [{ productId: "a", quantity: 2 }])).toEqual({
      lower: [],
      remove: ["l1"],
    });
  });

  it("ignores order lines for deleted books or books already gone from the cart", () => {
    expect(
      removePurchased(
        [line("l1", "a", 2)],
        [
          { productId: null, quantity: 1 },
          { productId: "z", quantity: 4 },
        ],
      ),
    ).toEqual({ lower: [], remove: [] });
  });

  it("adds up two order lines for the same book", () => {
    expect(
      removePurchased(
        [line("l1", "a", 5)],
        [
          { productId: "a", quantity: 1 },
          { productId: "a", quantity: 2 },
        ],
      ),
    ).toEqual({ lower: [{ id: "l1", quantity: 2 }], remove: [] });
  });

  it("never clears an empty-handed cart", () => {
    expect(removePurchased([line("l1", "a", 2)], [])).toEqual({ lower: [], remove: [] });
  });
});
