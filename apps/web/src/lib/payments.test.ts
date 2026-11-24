import {
  applyGiftCards,
  cardBrand,
  evaluatePromoCode,
  expiryValid,
  giftCardExpiresOn,
  ibanValid,
  luhnValid,
  normalizeGiftCardCode,
  orderTotals,
  simulateDemoPayment,
  vatFromGross,
} from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

import {
  cardPayment,
  formatExpiryInput,
  parseExpiry,
  sepaPayment,
  succeededUrl,
} from "@/components/shop/checkout/demo/demo-payment";

/* ★ The payment rules shared by the API, the mock and the payment step (CHECKLIST 25.8). */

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

describe("★ promo codes (Buchpreisbindung: shipping only)", () => {
  const order: Parameters<typeof evaluatePromoCode>[1] = {
    subtotalCents: 1600,
    shippingCents: 395,
    method: "STANDARD",
    today: "2026-11-24",
  };

  it("takes off at most the shipping, never the books", () => {
    expect(evaluatePromoCode(" versandfrei ", order)).toMatchObject({
      ok: true,
      shippingDiscountCents: 395,
    });
    const totals = orderTotals(1600, "STANDARD", { shippingDiscountCents: 99_999 });
    expect(totals).toMatchObject({
      subtotalCents: 1600,
      shippingDiscountCents: 395,
      totalCents: 1600,
    });
    expect(totals.vatCents).toBe(vatFromGross(1600));
    expect(
      evaluatePromoCode("EXPRESS50", { ...order, method: "EXPRESS", shippingCents: 795 }),
    ).toMatchObject({ ok: true, shippingDiscountCents: 398 });
  });

  it("explains every way a code can fail", () => {
    const problem = (code: string, o = order) => {
      const r = evaluatePromoCode(code, o);
      return r.ok ? null : r.problem;
    };
    expect(problem("NOPE")).toBe("UNKNOWN");
    expect(problem("SOMMER2026")).toBe("EXPIRED");
    expect(problem("WINTER2027", { ...order, method: "EXPRESS" })).toBe("NOT_YET_VALID");
    expect(problem("EXPRESS50")).toBe("WRONG_METHOD");
    expect(problem("VERSANDFREI", { ...order, subtotalCents: 1000 })).toBe("MIN_SPEND");
    expect(problem("VERSANDFREI", { ...order, shippingCents: 0 })).toBe("NOTHING_TO_DISCOUNT");
  });
});

describe("gift cards", () => {
  it("pay in order, never more than their balance or the total", () => {
    const cards = [{ balanceCents: 500 }, { balanceCents: 3000 }, { balanceCents: 100 }];
    const result = applyGiftCards(cards, 1995);
    expect(result.applied.map((a) => a.amountCents)).toEqual([500, 1495]);
    expect(result).toMatchObject({ giftCardCents: 1995, amountDueCents: 0 });
    expect(applyGiftCards([{ balanceCents: 500 }], 1995)).toMatchObject({
      giftCardCents: 500,
      amountDueCents: 1495,
    });
  });

  it("normalise typed codes and expire 3 years after the end of the year", () => {
    expect(normalizeGiftCardCode("swgc 7k4m-pq2x 9hta")).toBe("SWGC-7K4M-PQ2X-9HTA");
    expect(normalizeGiftCardCode("7K4MPQ2X9HTA")).toBe("SWGC-7K4M-PQ2X-9HTA");
    expect(giftCardExpiresOn("2026-01-05")).toBe("2029-12-31");
  });
});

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
