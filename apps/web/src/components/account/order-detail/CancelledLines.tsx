"use client";

import type { Order } from "@shelfwise/shared";

import { useFormat } from "@/i18n/client/use-format";
import { useT } from "@/i18n/client/use-t";

export function CancelledLines({ lines }: { lines: Order["cancelledLines"] }) {
  const t = useT();
  const format = useFormat();
  if (lines.length === 0) return null;
  return (
    <ul className="grid gap-1 text-sm text-ink-muted" aria-label={t("orderDetail.cancelledBooks")}>
      {lines.map((c, i) => (
        <li key={i}>
          <span className="line-through">
            {c.quantity} × {c.title}
          </span>{" "}
          {t("orderDetail.cancelledOn", { date: format.date(c.at) })}
        </li>
      ))}
    </ul>
  );
}
