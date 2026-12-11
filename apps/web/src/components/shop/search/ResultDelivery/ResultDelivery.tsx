"use client";

import { useLang } from "@/i18n/client/use-lang";
import { useCurrentMinute } from "@/lib/use-current-minute/use-current-minute";

import { resultDeliveryLine } from "./result-delivery-line";

/**
 * Worked out in the browser because the results page is cached and "now" moves.
 */
export function ResultDelivery({ stock }: { stock: number }) {
  const minute = useCurrentMinute();
  const lang = useLang();
  if (stock <= 0) return null;
  // A line's height before hydration too, so the cards don't jump.
  if (minute === null) return <p aria-hidden className="h-4" />;
  return <p className="text-xs text-ink-muted">{resultDeliveryLine(new Date(minute), lang)}</p>;
}
