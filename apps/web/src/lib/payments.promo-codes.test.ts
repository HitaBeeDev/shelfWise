import {
  applyGiftCards,
  evaluatePromoCode,
  giftCardExpiresOn,
  normalizeGiftCardCode,
  orderTotals,
  vatFromGross,
} from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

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
