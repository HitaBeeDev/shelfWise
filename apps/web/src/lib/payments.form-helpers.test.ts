import { describe, expect, it } from "vitest";

import { cardPayment } from "@/components/shop/checkout/demo/demo-payment/card-payment";
import { formatExpiryInput } from "@/components/shop/checkout/demo/demo-payment/format-expiry-input";
import { parseExpiry } from "@/components/shop/checkout/demo/demo-payment/parse-expiry";
import { sepaPayment } from "@/components/shop/checkout/demo/demo-payment/sepa-payment";
import { succeededUrl } from "@/components/shop/checkout/demo/demo-payment/succeeded-url";

describe("demo payment form helpers", () => {
  it("formats and parses the expiry", () => {
    expect(formatExpiryInput("12")).toBe("12 / ");
    expect(formatExpiryInput("1230")).toBe("12 / 30");
    expect(parseExpiry("12 / 30")).toEqual({ month: 12, year: 2030 });
    expect(parseExpiry("12")).toBeNull();
  });

  it("turns the forms into payment attempts, with errors on the right fields", () => {
    const ok = cardPayment(
      { number: "4242 4242 4242 4242", expiry: "12 / 30", cvc: "123", holder: "A" },
      true,
    );
    expect(ok).toMatchObject({ payment: { method: "card", save: true } });
    const bad = cardPayment(
      { number: "4242 4242 4242 4241", expiry: "12 / 30", cvc: "1", holder: "" },
      false,
    );
    expect("errors" in bad && Object.keys(bad.errors).sort()).toEqual(["cvc", "holder", "number"]);
    const sepa = sepaPayment(
      { iban: "DE89 3704 0044 0532 0130 00", holder: "A", mandateAccepted: false },
      false,
    );
    expect("errors" in sepa && sepa.errors.mandateAccepted).toBeTruthy();
    expect(succeededUrl("/checkout/confirmation?order=SW-1")).toBe(
      "/checkout/confirmation?order=SW-1&redirect_status=succeeded",
    );
  });
});
