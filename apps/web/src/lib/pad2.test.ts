import { expect, it } from "vitest";

import { pad2 } from "./pad2";

it("pads numerals without changing them", () => {
  expect(pad2(3)).toBe("03");
  expect(pad2(124)).toBe("124");
});
