import { demoPickupPoints, pickupPointAddress } from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

describe("demo DHL pickup points (CHECKLIST 25.7)", () => {
  it("four per postal code, the same every time, nearest first, numbered 100–999", () => {
    const a = demoPickupPoints("10115", "Berlin", "PACKSTATION");
    expect(a).toEqual(demoPickupPoints("10115", "Berlin", "PACKSTATION"));
    expect(a).toHaveLength(4);
    expect(new Set(a.map((p) => p.number)).size).toBe(4);
    expect(
      a.every((p) => /^[1-9]\d{2}$/.test(p.number) && p.name === `Packstation ${p.number}`),
    ).toBe(true);
    expect(a.map((p) => p.distanceMeters)).toEqual(
      [...a.map((p) => p.distanceMeters)].sort((x, y) => x - y),
    );
    expect(demoPickupPoints("10115", "Berlin", "POSTFILIALE")[0]!.name).toMatch(
      /^Postfiliale \d{3} \(.+\)$/,
    );
  });

  it("only German postal codes", () => {
    expect(demoPickupPoints("1010", "Wien", "PACKSTATION")).toEqual([]);
    expect(demoPickupPoints("", "", "PACKSTATION")).toEqual([]);
  });

  it("builds the address DHL expects", () => {
    expect(
      pickupPointAddress(
        { type: "PACKSTATION", number: "123", postNumber: "12345678" },
        { fullName: "Ada", postalCode: "10115", city: "Berlin" },
      ),
    ).toEqual({
      fullName: "Ada",
      line1: "Packstation 123",
      line2: "Postnummer 12345678",
      postalCode: "10115",
      city: "Berlin",
      country: "DE",
    });
  });
});
