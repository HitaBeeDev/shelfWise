import { OrderSnapshot } from "./checkout-handoff.types";

export function parseOrderSnapshot(raw: string | null): OrderSnapshot | null {
  try {
    const parsed = raw ? (JSON.parse(raw) as Partial<OrderSnapshot>) : null;
    return parsed &&
      typeof parsed.email === "string" &&
      Array.isArray(parsed.items) &&
      parsed.totals
      ? (parsed as OrderSnapshot)
      : null;
  } catch {
    return null;
  }
}
