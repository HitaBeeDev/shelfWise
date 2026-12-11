import {
  cardBrand,
  expiryValid,
  ibanValid,
  luhnValid,
  simulateDemoPayment,
} from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

/* The payment rules shared by the API, the mock and the payment step. */

describe("card and IBAN checks", () => {
  it("checks the Luhn digit and the brand", () => {
    expect(luhnValid("4242 4242 4242 4242")).toBe(true);
    expect(luhnValid("4242 4242 4242 4241")).toBe(false);
    expect(luhnValid("1234")).toBe(false);
    expect(cardBrand("4242")).toBe("visa");
    expect(cardBrand("5555 5555 5555 4444")).toBe("mastercard");
    expect(cardBrand("2221 0000 0000 0009")).toBe("mastercard");
    expect(cardBrand("3782 822463 10005")).toBe("amex");
  });

  it("checks IBAN check digits (mod 97) and expiry dates", () => {
    expect(ibanValid("DE89 3704 0044 0532 0130 00")).toBe(true);
    expect(ibanValid("de89370400440532013000")).toBe(true);
    expect(ibanValid("DE89 3704 0044 0532 0130 01")).toBe(false);
    expect(ibanValid("AT61 1904 3002 3457 3201")).toBe(true);
    const now = new Date("2026-11-24T12:00:00Z");
    expect(expiryValid(11, 26, now)).toBe(true); // valid to the end of its month
    expect(expiryValid(10, 26, now)).toBe(false);
    expect(expiryValid(13, 30, now)).toBe(false);
  });
});

describe("simulateDemoPayment (the demo bank)", () => {
  const card = (number: string, threeDSecure?: "complete" | "fail") => ({
    method: "card" as const,
    card: { number, expMonth: 12, expYear: 2030, cvc: "123", holder: "A" },
    threeDSecure,
  });

  it("answers like Stripe's test cards", () => {
    expect(simulateDemoPayment(card("4242424242424242"), 1000)).toMatchObject({
      status: "succeeded",
      label: "Visa •••• 4242",
      savable: { type: "card", last4: "4242", brand: "Visa" },
    });
    expect(simulateDemoPayment(card("4000000000009995"), 1000)).toMatchObject({
      status: "failed",
      declineCode: "insufficient_funds",
    });
    expect(simulateDemoPayment(card("4000002500003155"), 1000).status).toBe("requires_action");
    expect(simulateDemoPayment(card("4000002500003155", "complete"), 1000).status).toBe(
      "succeeded",
    );
    expect(simulateDemoPayment(card("4000002500003155", "fail"), 1000).status).toBe("failed");
  });

  it("handles redirects, wallets, SEPA and fully gift-card-paid orders", () => {
    expect(simulateDemoPayment({ method: "paypal", approval: "cancel" }, 1000).status).toBe(
      "failed",
    );
    expect(
      simulateDemoPayment({ method: "klarna", approval: "approve", plan: "pay_in_3" }, 1000),
    ).toMatchObject({ status: "succeeded", label: "Klarna · Pay in 3" });
    expect(
      simulateDemoPayment(
        {
          method: "sepa_debit",
          iban: "DE62370400440532013001",
          holder: "A",
          mandateAccepted: true,
        },
        1000,
      ).status,
    ).toBe("failed");
    expect(simulateDemoPayment({ method: "gift_card" }, 0).status).toBe("succeeded");
    expect(simulateDemoPayment({ method: "gift_card" }, 1).status).toBe("failed");
    expect(simulateDemoPayment({ method: "apple_pay", approval: "approve" }, 0).status).toBe(
      "failed",
    );
  });
});
