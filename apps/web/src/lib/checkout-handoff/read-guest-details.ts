import { key } from "./checkout-handoff.constants";
import { GuestDetails } from "./checkout-handoff.types";

export function readGuestDetails(orderNumber: string): GuestDetails | null {
  try {
    const raw = sessionStorage.getItem(key(orderNumber));
    const parsed = raw ? (JSON.parse(raw) as Partial<GuestDetails>) : null;
    return parsed && typeof parsed.email === "string" && typeof parsed.name === "string"
      ? { email: parsed.email, name: parsed.name }
      : null;
  } catch {
    return null;
  }
}
