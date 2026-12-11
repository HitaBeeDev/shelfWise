import type { Shipment } from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

import { currentShipment, pad2, readerStage } from "./edition-data";

describe("readerStage", () => {
  it("is new until the account has something of its own", () => {
    expect(readerStage({ saved: 0, shelved: 0, orders: 0, following: 0 })).toBe("new");
    expect(readerStage({ saved: 0, shelved: 0, orders: 0, following: 1 })).toBe("returning");
    expect(readerStage({ saved: 1, shelved: 0, orders: 0, following: 0 })).toBe("returning");
  });
});

describe("currentShipment", () => {
  const parcel = (id: string, shippedAt: string, status: Shipment["status"]) =>
    ({ id, shippedAt, status }) as Shipment;

  it("shows the parcel still on its way before a delivered one, else the latest", () => {
    expect(
      currentShipment([
        parcel("first", "2026-11-20T10:00:00Z", "IN_TRANSIT"),
        parcel("second", "2026-11-25T10:00:00Z", "DELIVERED"),
      ])?.id,
    ).toBe("first");
    expect(
      currentShipment([
        parcel("first", "2026-11-20T10:00:00Z", "DELIVERED"),
        parcel("second", "2026-11-25T10:00:00Z", "DELIVERED"),
      ])?.id,
    ).toBe("second");
    expect(currentShipment([])).toBeUndefined();
  });
});

it("pads numerals without changing them", () => {
  expect(pad2(3)).toBe("03");
  expect(pad2(124)).toBe("124");
});
