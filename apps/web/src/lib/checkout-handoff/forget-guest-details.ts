import { key } from "./checkout-handoff.constants";

export function forgetGuestDetails(orderNumber: string) {
  try {
    sessionStorage.removeItem(key(orderNumber));
  } catch {
    // ignore
  }
}
