import { describe, expect, it } from "vitest";

import { SPECIAL_ORDER_STATUS, specialOrderDetails } from "./special-order";

describe("special order labels", () => {
  it("lists the ISBN and format, or says any format", () => {
    expect(specialOrderDetails({ isbn: "9783257229530", format: "PAPERBACK" })).toBe(
      "ISBN 9783257229530 · Paperback",
    );
    expect(specialOrderDetails({ isbn: null, format: null })).toBe("Any format");
  });

  it("has a customer and a staff word for every status", () => {
    expect(Object.keys(SPECIAL_ORDER_STATUS).sort()).toEqual(["AVAILABLE", "OPEN", "UNAVAILABLE"]);
  });
});
