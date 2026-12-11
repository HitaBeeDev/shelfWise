import { digitsOnly } from "@shelfwise/shared";

/* Kept out of the components so they can be tested without a browser. */

/** "1230", "12/30", "12 / 2030" → "12 / 30" as the shopper types. */
export function formatExpiryInput(raw: string): string {
  const digits = digitsOnly(raw).slice(0, 4);
  if (digits.length <= 2)
    return digits.length === 2 && !raw.includes("/") ? `${digits} / ` : digits;
  return `${digits.slice(0, 2)} / ${digits.slice(2)}`;
}
