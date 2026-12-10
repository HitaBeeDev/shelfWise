import { giftCardCodeSchema, normalizeGiftCardCode } from "@shelfwise/shared";

import { generateGiftCardCode, hashGiftCardCode } from "./gift-card-codes.js";
import { berlinMorning } from "./gift-card-delivery.service.js";
import { giftCardStatus } from "./gift-card-status.js";

const date = (d: string) => new Date(`${d}T00:00:00Z`);

describe("gift card codes", () => {
  it("are random, well-formed and stored only as a hash of the normalised code", () => {
    const codes = new Set(Array.from({ length: 200 }, generateGiftCardCode));
    expect(codes.size).toBe(200);
    for (const code of codes) expect(giftCardCodeSchema.safeParse(code).success, code).toBe(true);
    const code = [...codes][0]!;
    expect(hashGiftCardCode(code)).toMatch(/^[0-9a-f]{64}$/);
    // Typed loosely, it is the same card.
    expect(hashGiftCardCode(code.toLowerCase().replaceAll("-", " "))).toBe(hashGiftCardCode(code));
    expect(normalizeGiftCardCode("swgc 7k4m pq2x 9hta")).toBe("SWGC-7K4M-PQ2X-9HTA");
  });
});

describe("giftCardStatus", () => {
  const card = { balanceCents: 500, deliverOn: date("2026-12-24"), expiresOn: date("2029-12-31") };
  it("is SCHEDULED before its delivery day, then ACTIVE, USED_UP or EXPIRED", () => {
    expect(giftCardStatus(card, "2026-12-23")).toBe("SCHEDULED");
    expect(giftCardStatus(card, "2026-12-24")).toBe("ACTIVE");
    expect(giftCardStatus({ ...card, balanceCents: 0 }, "2027-01-01")).toBe("USED_UP");
    expect(giftCardStatus(card, "2029-12-31")).toBe("ACTIVE");
    expect(giftCardStatus(card, "2030-01-01")).toBe("EXPIRED");
  });
});

describe("berlinMorning", () => {
  it("is 09:00 in Berlin, winter and summer", () => {
    expect(berlinMorning("2026-12-24").toISOString()).toBe("2026-12-24T08:00:00.000Z");
    expect(berlinMorning("2027-07-01").toISOString()).toBe("2027-07-01T07:00:00.000Z");
  });
});
