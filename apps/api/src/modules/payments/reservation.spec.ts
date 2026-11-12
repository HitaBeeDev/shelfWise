import { planReservation, reservedQuantities } from "./reservation.js";

const p = (id: string, stock: number, isActive = true) => ({ id, stock, isActive });

describe("planReservation", () => {
  it("takes every line when every book has enough copies, in id order", () => {
    expect(
      planReservation(
        [
          { productId: "b", quantity: 2 },
          { productId: "a", quantity: 1 },
        ],
        [p("a", 1), p("b", 5)],
      ),
    ).toEqual({
      ok: true,
      take: [
        { productId: "a", quantity: 1 },
        { productId: "b", quantity: 2 },
      ],
    });
  });

  it("takes the last copy exactly", () => {
    expect(planReservation([{ productId: "a", quantity: 3 }], [p("a", 3)]).ok).toBe(true);
  });

  it("takes nothing when any one book is short, and names the short ones", () => {
    expect(
      planReservation(
        [
          { productId: "a", quantity: 1 },
          { productId: "b", quantity: 4 },
          { productId: "c", quantity: 1 },
        ],
        [p("a", 9), p("b", 3), p("c", 0)],
      ),
    ).toEqual({ ok: false, short: ["b", "c"] });
  });

  it("adds up two lines for the same book before checking", () => {
    expect(
      planReservation(
        [
          { productId: "a", quantity: 2 },
          { productId: "a", quantity: 2 },
        ],
        [p("a", 3)],
      ),
    ).toEqual({ ok: false, short: ["a"] });
  });

  it("treats a deactivated, missing or deleted book as short", () => {
    expect(planReservation([{ productId: "a", quantity: 1 }], [p("a", 5, false)])).toEqual({
      ok: false,
      short: ["a"],
    });
    expect(planReservation([{ productId: "a", quantity: 1 }], [])).toEqual({
      ok: false,
      short: ["a"],
    });
    expect(planReservation([{ productId: null, quantity: 1 }], [])).toEqual({
      ok: false,
      short: [],
    });
  });
});

describe("reservedQuantities", () => {
  it("gives back every copy per book, in id order, skipping deleted books", () => {
    expect(
      reservedQuantities([
        { productId: "b", quantity: 1 },
        { productId: "a", quantity: 2 },
        { productId: "b", quantity: 3 },
        { productId: null, quantity: 5 },
      ]),
    ).toEqual([
      { productId: "a", quantity: 2 },
      { productId: "b", quantity: 4 },
    ]);
    expect(reservedQuantities([])).toEqual([]);
  });
});
