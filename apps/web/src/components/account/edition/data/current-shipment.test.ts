import type { Shipment } from "@shelfwise/shared";
import { describe, expect, it } from "vitest";

import { currentShipment } from "./current-shipment";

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
