import type { SavedPaymentMethod } from "@shelfwise/shared";

export function paymentMark({ type, brand }: Pick<SavedPaymentMethod, "type" | "brand">) {
  if (type === "sepa_debit") return "SEPA";
  const name = (brand ?? "Card").toLowerCase();
  if (name.startsWith("master")) return "MC";
  if (name.startsWith("american") || name === "amex") return "AMEX";
  return name.slice(0, 4).toUpperCase();
}
