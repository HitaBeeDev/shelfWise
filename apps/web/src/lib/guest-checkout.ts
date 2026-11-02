/**
 * Hands a guest's email and name from checkout to the confirmation page, so the
 * "create an account" offer is prefilled. sessionStorage: this tab only, gone when it
 * closes, and removed as soon as the account is created.
 */
const key = (orderNumber: string) => `shelfwise:guest-checkout:${orderNumber}`;

export interface GuestDetails {
  email: string;
  name: string;
}

export function rememberGuestDetails(orderNumber: string, details: GuestDetails) {
  try {
    sessionStorage.setItem(key(orderNumber), JSON.stringify(details));
  } catch {
    // Storage blocked (private mode): the offer just starts empty.
  }
}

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

export function forgetGuestDetails(orderNumber: string) {
  try {
    sessionStorage.removeItem(key(orderNumber));
  } catch {
    // ignore
  }
}
