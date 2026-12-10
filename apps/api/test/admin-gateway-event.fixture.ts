import { randomUUID } from "node:crypto";

export function orderPaidEvent() {
  return {
    orderId: randomUUID(),
    number: "SW-2026-000123",
    totalCents: 2598,
    itemCount: 2,
    at: new Date().toISOString(),
  };
}
