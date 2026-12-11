"use client";

import { T } from "@/i18n/client/T";

export function Availability({ stock }: { stock: number }) {
  if (stock === 0) return <T k="stock.out" />;
  if (stock <= 3) return <T k="stock.few" vars={{ count: stock }} />;
  return null;
}
