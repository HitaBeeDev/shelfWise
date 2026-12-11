"use client";

import type { CartItem } from "@shelfwise/shared";

import { useRich } from "@/i18n/client/use-rich";

import { cartLineId } from "./cart-line-id";
import type { CartLayout } from "./CartSummary.types";

interface SoldOutReasonProps {
  id: string;
  soldOutLines: CartItem[];
  layout: CartLayout;
}

/** Why checkout is blocked, with a link that takes the reader to the first sold-out line. */
export function SoldOutReason({ id, soldOutLines, layout }: SoldOutReasonProps) {
  const rich = useRich();
  const showSoldOut = () => {
    const first = soldOutLines[0];
    const line = first && document.getElementById(cartLineId(layout, first.id));
    line?.scrollIntoView({ block: "center", behavior: "smooth" });
    line?.focus({ preventScroll: true });
  };
  return (
    <p id={id} className="text-sm text-danger">
      {rich(
        soldOutLines.length === 1 ? "summary.removeSoldOut.one" : "summary.removeSoldOut.other",
        {
          link: (
            <button
              type="button"
              onClick={showSoldOut}
              className="rounded-xs font-medium underline underline-offset-2 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
          ),
        },
      )}
    </p>
  );
}
