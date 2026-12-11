/** Euros as typed in Germany or the UK: "12,90", "12.90", "12", "€ 12,90" → cents. */
export function parseEuros(input: string): number | null {
  const cleaned = input.replace(/[€\s]/g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  return Math.round(Number(cleaned) * 100);
}
