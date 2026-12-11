/** Millimetres → the centimetres field ("135" → "13,5"). */
export const cmInput = (mm: number) =>
  (mm / 10).toLocaleString("de-DE", { maximumFractionDigits: 1 });
