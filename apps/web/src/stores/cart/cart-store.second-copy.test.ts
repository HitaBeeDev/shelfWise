import { describe, expect, it } from "vitest";

import { cart, line, product } from "./cart-store.fixtures";
import { saveForLater } from "./save-for-later";
import { splitAlreadyInCart } from "./split-already-in-cart";

describe("no silent second copy (CHECKLIST 25.7)", () => {
  it("'add all' leaves out books already in the cart; saved ones count as not in it", () => {
    const [a, b, c] = [product("a", 100), product("b", 100), product("c", 100)];
    const withSaved = saveForLater(cart([line(a, 1), line(c, 1)]), "c");
    expect(splitAlreadyInCart(withSaved, [a, b, c])).toEqual({ toAdd: [b, c], already: [a] });
    expect(splitAlreadyInCart(null, [a])).toEqual({ toAdd: [a], already: [] });
  });
});
