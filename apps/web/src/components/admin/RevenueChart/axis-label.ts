export const euroAxis = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

export const euroAxisCompact = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "EUR",
  notation: "compact",
  maximumFractionDigits: 1,
});

export function axisLabel(cents: number, top: number) {
  return (top >= 10_000_00 ? euroAxisCompact : euroAxis).format(cents / 100);
}
