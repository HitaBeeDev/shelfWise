import { expect, it } from "vitest";

import { paymentMark } from "./payment-mark";

it("marks bank accounts as SEPA whatever the brand", () => {
  expect(paymentMark({ type: "sepa_debit", brand: null })).toBe("SEPA");
});

it("shortens the long card brands", () => {
  expect(paymentMark({ type: "card", brand: "Mastercard" })).toBe("MC");
  expect(paymentMark({ type: "card", brand: "American Express" })).toBe("AMEX");
  expect(paymentMark({ type: "card", brand: "amex" })).toBe("AMEX");
});

it("uses the first four letters of other brands, or of Card when unknown", () => {
  expect(paymentMark({ type: "card", brand: "visa" })).toBe("VISA");
  expect(paymentMark({ type: "card", brand: "discover" })).toBe("DISC");
  expect(paymentMark({ type: "card", brand: null })).toBe("CARD");
});
