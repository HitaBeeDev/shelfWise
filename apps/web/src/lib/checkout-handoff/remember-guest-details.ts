import { key } from "./checkout-handoff.constants";
import { GuestDetails } from "./checkout-handoff.types";

export function rememberGuestDetails(orderNumber: string, details: GuestDetails) {
  try {
    sessionStorage.setItem(key(orderNumber), JSON.stringify(details));
  } catch {
    // Storage blocked (private mode): the offer just starts empty.
  }
}
