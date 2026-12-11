/** Centimetres as typed ("21", "13,5", "2.4"); empty → null. */
export function parseCentimetres(input: string): number | null | "invalid" {
  const cleaned = input.trim().replace(",", ".");
  if (!cleaned) return null;
  if (!/^\d+(\.\d)?$/.test(cleaned)) return "invalid";
  return Math.round(Number(cleaned) * 10);
}
