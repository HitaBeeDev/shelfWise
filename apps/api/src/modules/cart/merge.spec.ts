import { mergedQuantity } from "./merge.js";

describe("mergedQuantity", () => {
  it.each([
    // user, guest, stock, active → result
    [null, 2, 10, true, 2], // new book for the user: added
    [1, 2, 10, true, 3], // both had it: summed
    [3, 4, 5, true, 5], // summed, capped by stock
    [null, 7, 5, true, 5], // added, capped by stock
    [90, 20, 500, true, 99], // capped by the per-line maximum
    [5, 1, 5, true, null], // already at the stock limit: nothing to write
    [null, 2, 0, true, null], // sold out: never added
    [2, 2, 0, true, null], // sold out: the user's line stays as it was
    [null, 2, 10, false, null], // deactivated: never added
    [2, 2, 10, false, null],
  ])("user %s + guest %s, stock %s, active %s → %s", (user, guest, stock, active, expected) => {
    expect(mergedQuantity(user, guest, stock, active)).toBe(expected);
  });
});
